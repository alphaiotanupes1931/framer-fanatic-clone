import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { orgPath } from "@/lib/org-paths";
import { patronAmountForInterval } from "@/lib/patron";
import { programPriceCents, type EventProgram } from "@/lib/event-programs";

/** Create (or reuse) a Stripe Express connected account for the signed-in artist. */
export const ensureConnectAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;
    const { getStripe, isConnectPlatformProfileError } = await import("./stripe.server");
    const stripe = getStripe();

    const { data: profileRows } = await supabase.rpc("my_profile");
    const profile = (profileRows as unknown as Array<{ stripe_account_id: string | null; email: string | null }> | null)?.[0] ?? null;

    let accountId = profile?.stripe_account_id ?? null;

    if (!accountId) {
      let account;
      try {
        account = await stripe.accounts.create({
          type: "express",
          country: "US",
          email: profile?.email ?? (claims as { email?: string })?.email ?? undefined,
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true },
          },
          business_profile: {
            mcc: "7929", // Bands, orchestras, and miscellaneous entertainers
          },
          settings: {
            // Buyers' bank statements read "PLANETBALTIMORE", never the processor.
            payments: { statement_descriptor: "PLANETBALTIMORE" },
          },
        });
      } catch (error) {
        console.error("Payout account creation failed", error);
        const { logStripeError } = await import("./stripe-log.server");
        await logStripeError("api", "connect.account.create", error, { user_id: userId });
        return {
          ok: false as const,
          reason: isConnectPlatformProfileError(error) ? "platform_activation_required" as const : "temporarily_unavailable" as const,
          message: "Payout setup is temporarily unavailable while Planet Baltimore completes payment activation. Please try again later.",
        };
      }
      accountId = account.id;
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin
        .from("profiles")
        .update({ stripe_account_id: accountId, stripe_account_status: "pending" })
        .eq("id", userId);
    }

    return { ok: true as const, accountId };
  });

/** Generate a fresh onboarding URL for the artist's Stripe Express account. */
export const createConnectOnboardingLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ returnUrl: z.string().url(), refreshUrl: z.string().url() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { userId, claims } = context;
    const { getStripe, getPayoutAccount } = await import("./stripe.server");
    const stripe = getStripe();

    const profile = await getPayoutAccount(userId);

    if (!profile?.stripe_account_id) {
      throw new Error("No Stripe account on file. Click Connect Stripe first.");
    }

    let accountId = profile.stripe_account_id;

    // Already onboarded accounts should land in their Express dashboard to
    // update bank/payout details; onboarding links can be rejected for them.
    try {
      const acct = await stripe.accounts.retrieve(accountId);
      if (acct.charges_enabled && acct.details_submitted) {
        const loginLink = await stripe.accounts.createLoginLink(accountId);
        return { url: loginLink.url };
      }
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      console.error("Payout dashboard link failed", error);
      if (code !== "resource_missing") {
        const { logStripeError } = await import("./stripe-log.server");
        await logStripeError("api", "connect.dashboard_link", error, { user_id: userId, account_id: accountId });
      }
      // Stale account id (e.g. the key/mode changed since it was created):
      // clear it and mint a fresh account so the user is never stuck.
      if (code === "resource_missing") {
        const account = await stripe.accounts.create({
          type: "express",
          country: "US",
          email: (claims as { email?: string })?.email ?? undefined,
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true },
          },
          business_profile: { mcc: "7929" },
          settings: { payments: { statement_descriptor: "PLANETBALTIMORE" } },
        });
        accountId = account.id;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin
          .from("profiles")
          .update({ stripe_account_id: accountId, stripe_account_status: "pending", stripe_charges_enabled: false })
          .eq("id", userId);
      }
    }

    try {
      const link = await stripe.accountLinks.create({
        account: accountId,
        return_url: data.returnUrl,
        refresh_url: data.refreshUrl,
        type: "account_onboarding",
      });
      return { url: link.url };
    } catch (error) {
      console.error("Payout onboarding link failed", error);
      const { logStripeError } = await import("./stripe-log.server");
      await logStripeError("api", "connect.onboarding_link", error, { user_id: userId, account_id: accountId });
      throw new Error("Payout setup could not be opened right now. Please try again in a minute.");
    }
  });

/** Pull the latest Stripe account state and update the profile. */
export const refreshConnectStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { getStripe, getPayoutAccount } = await import("./stripe.server");
    const stripe = getStripe();

    const profile = await getPayoutAccount(userId);

    if (!profile?.stripe_account_id) return { connected: false, chargesEnabled: false };

    const acct = await stripe.accounts.retrieve(profile.stripe_account_id);
    const chargesEnabled = !!acct.charges_enabled;
    const status = chargesEnabled
      ? "active"
      : acct.details_submitted
        ? "pending_review"
        : "incomplete";

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("profiles")
      .update({ stripe_charges_enabled: chargesEnabled, stripe_account_status: status })
      .eq("id", userId);

    return { connected: true, chargesEnabled, status };
  });

/** Create a Stripe Checkout Session for buying a ticket to an event. */
export const createTicketCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      eventId: z.string().uuid(),
      returnOrigin: z.string().url(),
      quantity: z.number().int().min(1).max(100).default(1),
      ticketTypeId: z.string().uuid().optional(),
      activationId: z.string().min(1).max(200).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING, getSellerDetails, sellerBlurb, refreshChargesEnabled } =
      await import("./stripe.server");
    const stripe = getStripe();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: event, error: evErr } = await supabase
      .from("events")
      .select("id, title, user_id, price_cents, image_url, is_published, max_tickets_per_buyer, capacity")
      .eq("id", data.eventId)
      .maybeSingle();

    if (evErr || !event) throw new Error("Event not found");

    let activation: EventProgram | null = null;
    let activationPriceCents = 0;
    if (data.activationId) {
      if (data.ticketTypeId) throw new Error("Choose either event admission or an activation ticket.");
      if (data.quantity !== 1) throw new Error("Activation RSVPs are issued one ticket per person.");
      const { data: rawStatus, error: statusError } = await supabase.rpc("activation_rsvp_status", {
        _event_id: event.id,
        _activation_id: data.activationId,
      });
      const activationStatus = rawStatus as unknown as { remaining: number | null } | null;
      if (statusError || !activationStatus) throw new Error(statusError?.message || "This activation is not available.");
      if (activationStatus.remaining === 0) throw new Error("This activation is at capacity.");
      const { data: rawDefinition, error: definitionError } = await supabaseAdmin.rpc("event_activation_definition", {
        _event_id: event.id,
        _activation_id: data.activationId,
      });
      activation = rawDefinition as unknown as EventProgram | null;
      if (definitionError || !activation) throw new Error("Activation not found.");
      const parsedPrice = programPriceCents(activation.price);
      if (parsedPrice === null) throw new Error("This activation's ticket price is invalid. Please contact the organizer.");
      activationPriceCents = parsedPrice;
      if (activationPriceCents === 0) throw new Error("This is a free activation - no purchase needed.");
    } else if (event.is_published === false) {
      throw new Error("Event is not on sale");
    }

    // Activation capacities are independent of the event's general admission.
    if (!activation && event.capacity && event.capacity > 0) {
      const { data: cap } = await supabase.rpc("event_capacity_status", { _event_id: event.id });
      const remaining = Array.isArray(cap) ? (cap[0]?.remaining ?? null) : null;
      if (remaining !== null) {
        if (remaining <= 0) throw new Error("This event is sold out.");
        if (remaining < data.quantity) throw new Error(`Only ${remaining} ticket(s) left for this event.`);
      }
    }

    // Events can sell several tiers. When a tier is chosen it defines price and limits.
    let tier: { id: string; name: string; price_cents: number; shipping_cents: number | null; quantity: number | null; max_per_buyer: number | null; sale_starts_at: string | null; sale_ends_at: string | null } | null = null;
    if (data.ticketTypeId) {
      const { data: tt } = await supabase
        .from("ticket_types")
        .select("id, name, price_cents, shipping_cents, quantity, max_per_buyer, sale_starts_at, sale_ends_at, event_id")
        .eq("id", data.ticketTypeId)
        .maybeSingle();
      if (!tt || tt.event_id !== event.id) throw new Error("Ticket type not found for this event.");
      const now = Date.now();
      if (tt.sale_starts_at && new Date(tt.sale_starts_at).getTime() > now) throw new Error("Sales for this ticket type haven't started yet.");
      if (tt.sale_ends_at && new Date(tt.sale_ends_at).getTime() < now) throw new Error("Sales for this ticket type have ended.");
      // Per-person limit: everything this buyer already holds for THIS tier counts.
      if (tt.max_per_buyer) {
        const { count: owned } = await supabase
          .from("tickets")
          .select("id", { count: "exact", head: true })
          .eq("ticket_type_id", tt.id)
          .eq("buyer_id", userId)
          .not("status", "in", "(cancelled,refunded,failed)");
        const held = owned ?? 0;
        if (held >= tt.max_per_buyer) {
          throw new Error(`You already have the maximum of ${tt.max_per_buyer} ticket(s) for this event.`);
        }
        if (held + data.quantity > tt.max_per_buyer) {
          throw new Error(`You can only get ${tt.max_per_buyer - held} more ticket(s) for this event.`);
        }
      }
      if (tt.quantity !== null) {
        const { count } = await supabase
          .from("tickets")
          .select("id", { count: "exact", head: true })
          .eq("ticket_type_id", tt.id)
          .not("status", "in", "(cancelled,refunded,failed)");
        if ((count ?? 0) + data.quantity > tt.quantity) throw new Error("Not enough tickets left in this tier.");
      }
      tier = tt;
    }

    // Event-level per-person limit (used when the event has no tiers): counts
    // every ticket this buyer already holds for this event.
    if (!tier && !activation && event.max_tickets_per_buyer) {
      const { count: owned } = await supabase
        .from("tickets")
        .select("id", { count: "exact", head: true })
        .eq("event_id", event.id)
        .eq("buyer_id", userId)
        .not("status", "in", "(cancelled,refunded,failed)");
      const held = owned ?? 0;
      if (held >= event.max_tickets_per_buyer) {
        throw new Error(`You already have the maximum of ${event.max_tickets_per_buyer} ticket(s) for this event.`);
      }
      if (held + data.quantity > event.max_tickets_per_buyer) {
        throw new Error(`You can only get ${event.max_tickets_per_buyer - held} more ticket(s) for this event.`);
      }
    }


    const unitPriceCents = activation ? activationPriceCents : tier ? tier.price_cents : (event.price_cents ?? 0);
    if (!unitPriceCents || unitPriceCents <= 0) {
      throw new Error("This is a free ticket - no purchase needed.");
    }

    // Get artist's connected account
    const artist = await getPayoutAccount(event.user_id);

    if (!artist?.stripe_account_id) {
      throw new Error("This organizer hasn't set up payments yet, so tickets can't be sold.");
    }
    // The stored flag can be stale; confirm with Stripe before blocking the sale.
    if (!artist.stripe_charges_enabled && !(await refreshChargesEnabled(event.user_id, artist.stripe_account_id))) {
      throw new Error("This organizer hasn't finished setting up payments yet.");
    }

    const qty = data.quantity;
    // Flat platform fee per ORDER (70¢), never multiplied by ticket quantity, so the
    // breakdown is computed on the full order net rather than a single ticket.
    const breakdown = priceBreakdown(unitPriceCents * qty);
    const applicationFee = breakdown.platformFeeCents;

    // Optional flat shipping charge set on the ticket type. Charged once per
    // order on top of the tickets and paid out to the organizer.
    const shippingCents = Math.max(0, tier?.shipping_cents ?? 0);

    // Show the buyer exactly who they are paying, straight from Stripe.
    const seller = await getSellerDetails(artist.stripe_account_id);
    const sellerName = seller?.businessName || artist.display_name || artist.username || "the organizer";
    const sellerLine = sellerBlurb(seller, artist.display_name || artist.username || "the organizer");
    const checkoutImage = [activation?.image, event.image_url].find((value) => value && /^https:\/\//.test(value));

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${data.returnOrigin}/profile?tab=My%20Tickets&purchase=success&event_id=${event.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${data.returnOrigin}/events?purchase=cancelled`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      custom_text: {
        submit: { message: sellerLine },
      },
      line_items: [
        ...checkoutLineItems(breakdown, {
          name: activation ? `${activation.title} - ${event.title}` : `${tier ? `${tier.name} - ${event.title}` : `Ticket: ${event.title}`}${qty > 1 ? ` x${qty}` : ""}`,
          description: `${event.title} · Sold by ${sellerName} via Planet Baltimore`,
          images: checkoutImage ? [checkoutImage] : undefined,
        }),
        ...(shippingCents > 0
          ? [{
              quantity: 1,
              price_data: {
                currency: "usd",
                unit_amount: shippingCents,
                product_data: {
                  name: "Shipping",
                  description: `Shipping for ${event.title}`,
                },
              },
            }]
          : []),
      ],
      payment_intent_data: {
        application_fee_amount: applicationFee,
        on_behalf_of: artist.stripe_account_id,
        transfer_data: { destination: artist.stripe_account_id },
        description: `${event.title} - ${sellerName}`,
        // Payment receipt straight from the processor, in addition to our own
        // ticket email, so the buyer always has proof of purchase.
        receipt_email: (context.claims as { email?: string } | null)?.email,
      },
      metadata: {
        event_id: event.id,
        buyer_id: userId,
        artist_id: event.user_id,
        kind: "ticket",
        quantity: String(qty),
        ticket_type_id: tier?.id ?? "",
        activation_id: activation?.id ?? "",
        ticket_type_name: activation?.title ?? tier?.name ?? "",
        shipping_cents: String(shippingCents),
        artist_net_cents: String(breakdown.artistNetCents),
        platform_tax_cents: String(breakdown.platformTaxCents),
        stripe_fee_cents: String(breakdown.stripeFeeCents),
        buyer_total_cents: String(breakdown.buyerTotalCents),
      },
    });

    // Pre-create one pending ticket row per seat. Buyers have no insert rights
    // on tickets (they may only read their own), so this write must go through
    // the admin client after the caller has been authenticated above.
    // Order-level totals split across seats; any remainder lands on the first row.
    const split = (total: number, i: number) => Math.floor(total / qty) + (i === 0 ? total % qty : 0);
    const rows = Array.from({ length: qty }, (_, i) => ({
      event_id: event.id,
      buyer_id: userId,
      artist_id: event.user_id,
      stripe_checkout_session_id: session.id,
      buyer_total_cents: split(breakdown.buyerTotalCents, i),
      artist_net_cents: unitPriceCents,
      platform_tax_cents: split(breakdown.platformTaxCents, i),
      stripe_fee_cents: split(breakdown.stripeFeeCents, i),
      ticket_type_id: tier?.id ?? null,
      ticket_type_name: activation?.title ?? tier?.name ?? null,
      activation_id: activation?.id ?? null,
      status: "pending",
    }));
    const { error: ticketErr } = await supabaseAdmin.from("tickets").insert(rows);
    if (ticketErr) throw new Error("Could not reserve your ticket. Please try again.");

    return { url: session.url, quantity: qty };
  });

/** Check whether an organization's owner has Stripe Connect ready to accept payments. */
export const getOrgPaymentStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ orgId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: org } = await supabaseAdmin
      .from("organizations")
      .select("id, owner_id, name, slug")
      .eq("id", data.orgId)
      .maybeSingle();
    if (!org) throw new Error("Organization not found");
    const { data: owner } = await supabaseAdmin
      .from("profiles")
      .select("stripe_account_id, stripe_charges_enabled")
      .eq("id", org.owner_id)
      .maybeSingle();
    return {
      ready: !!(owner?.stripe_account_id && owner.stripe_charges_enabled),
      orgName: org.name,
      orgSlug: org.slug,
    };
  });

/** Create a Stripe Checkout Session for a donation or recurring Patron subscription. */
export const createOrgDonationCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      orgId: z.string().uuid(),
      amountCents: z.number().int().min(100).max(5_000_000),
      returnOrigin: z.string().url(),
      note: z.string().max(280).optional(),
      interval: z.enum(["once", "monthly", "yearly"]).default("once"),
      patron: z.boolean().default(false),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING } =
      await import("./stripe.server");
    const stripe = getStripe();

    const { data: org } = await supabase
      .from("organizations")
      .select("id, owner_id, name, slug, type, patron_monthly_cents, patron_yearly_cents")
      .eq("id", data.orgId)
      .maybeSingle();
    if (!org) throw new Error("Organization not found");

    const owner = await getPayoutAccount(org.owner_id);
    if (!owner?.stripe_account_id || !owner.stripe_charges_enabled) {
      throw new Error("This organization has not yet set up a payment method.");
    }

    const amountCents = data.patron
      ? patronAmountForInterval(org, data.interval)
      : data.amountCents;
    const breakdown = priceBreakdown(amountCents);

    const recurring = data.interval !== "once";
    const metadata = {
      kind: data.patron ? "patron" : "donation",
      org_id: org.id,
      donor_id: userId,
      owner_id: org.owner_id,
      amount_cents: String(amountCents),
      interval: data.interval,
    };
    const productName = data.patron
      ? `${data.interval === "yearly" ? "Yearly" : "Monthly"} Patron support for ${org.name}`
      : recurring
        ? `${data.interval === "yearly" ? "Yearly" : "Monthly"} support for ${org.name}`
        : `Donation to ${org.name}`;
    const successPath = data.patron
      ? `${orgPath(org.type, org.slug)}?tab=Patron&patron=success`
      : `/o/${org.slug}?donation=success`;
    // Application fee is a share of the total so it holds on every renewal.
    const feePercent = Math.min(
      50,
      Math.round((breakdown.platformFeeCents / breakdown.buyerTotalCents) * 10000) / 100,
    );

    const session = await stripe.checkout.sessions.create({
      mode: recurring ? "subscription" : "payment",
      success_url: `${data.returnOrigin}${successPath}`,
      cancel_url: data.patron
        ? `${data.returnOrigin}${orgPath(org.type, org.slug)}?tab=Patron`
        : `${data.returnOrigin}/o/${org.slug}/donate?cancelled=1`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      line_items: recurring
        ? [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: breakdown.buyerTotalCents,
            product_data: {
              name: productName,
              description: data.note?.trim() ? data.note.trim().slice(0, 200) : undefined,
            },
            ...(recurring
              ? { recurring: { interval: data.interval === "yearly" ? ("year" as const) : ("month" as const) } }
              : {}),
          },
        },
          ]
        : checkoutLineItems(breakdown, {
            name: productName,
            description: data.note?.trim() ? data.note.trim().slice(0, 200) : undefined,
          }),
      ...(recurring
        ? {
            subscription_data: {
              application_fee_percent: feePercent,
              on_behalf_of: owner.stripe_account_id,
              transfer_data: { destination: owner.stripe_account_id },
              metadata,
            },
          }
        : {
            payment_intent_data: {
              application_fee_amount: breakdown.platformFeeCents,
              on_behalf_of: owner.stripe_account_id,
              transfer_data: { destination: owner.stripe_account_id },
            },
          }),
      metadata,
    });

    return { url: session.url };
  });

/** Create a Stripe Checkout Session for buying a listed artwork (Available Works). */
export const createArtworkCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      workId: z.string().uuid(),
      returnOrigin: z.string().url(),
      shippingNote: z.string().max(500).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING } =
      await import("./stripe.server");
    const stripe = getStripe();

    const { data: work } = await supabase
      .from("profile_sections")
      .select("id, user_id, title, subtitle, year, media_url, link_url, kind")
      .eq("id", data.workId)
      .maybeSingle();
    if (!work || work.kind !== "available_work") throw new Error("Artwork not found");

    // Parse metadata JSON stored in link_url: { price_cents, edition, status }
    let meta: { price_cents?: number; edition?: string; status?: string } = {};
    try { meta = work.link_url ? JSON.parse(work.link_url) : {}; } catch { meta = {}; }
    const priceCents = Number(meta.price_cents ?? 0);
    if (!priceCents || priceCents < 100) throw new Error("This work is not priced for sale.");
    if (meta.status && meta.status !== "available") throw new Error("This work is no longer available.");

    const owner = await getPayoutAccount(work.user_id);
    if (!owner?.stripe_account_id || !owner.stripe_charges_enabled) {
      throw new Error("This artist has not set up a payment method yet.");
    }

    const breakdown = priceBreakdown(priceCents);
    const artistHandle = owner.username || owner.display_name || "artist";
    const details = [work.subtitle, work.year, meta.edition].filter(Boolean).join(" \u00b7 ");

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${data.returnOrigin}/${artistHandle}?purchase=success`,
      cancel_url: `${data.returnOrigin}/${artistHandle}?purchase=cancelled`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      line_items: checkoutLineItems(breakdown, {
        name: work.title || "Original artwork",
        description: details || undefined,
        images: work.media_url ? [work.media_url] : undefined,
      }),
      payment_intent_data: {
        application_fee_amount: breakdown.platformFeeCents,
        on_behalf_of: owner.stripe_account_id,
              transfer_data: { destination: owner.stripe_account_id },
      },
      metadata: {
        kind: "artwork",
        work_id: work.id,
        artist_id: work.user_id,
        buyer_id: userId,
        amount_cents: String(priceCents),
        shipping_note: (data.shippingNote ?? "").slice(0, 400),
      },
    });

    return { url: session.url };
  });

/** Create a Stripe Checkout Session for buying a product from a page's store. */
export const createProductCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      productId: z.string().uuid(),
      quantity: z.number().int().min(1).max(20).default(1),
      returnOrigin: z.string().url(),
      fulfillment: z.enum(["ship", "pickup"]).default("ship"),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING } =
      await import("./stripe.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const stripe = getStripe();

    const { data: product } = await supabaseAdmin
      .from("organization_products")
      .select("id, org_id, name, description, price_cents, image_url, inventory, is_active, requires_shipping, pickup_address, contact_email")
      .eq("id", data.productId)
      .maybeSingle();
    if (!product || !product.is_active) throw new Error("This product is no longer available.");
    if (product.inventory != null && product.inventory < data.quantity) {
      throw new Error("Not enough stock left for this product.");
    }
    if (!product.price_cents || product.price_cents < 100) {
      throw new Error("This product is not priced for sale.");
    }

    const { data: org } = await supabaseAdmin
      .from("organizations")
      .select("id, owner_id, name, slug")
      .eq("id", product.org_id)
      .maybeSingle();
    if (!org) throw new Error("Page not found");

    const owner = await getPayoutAccount(org.owner_id);
    if (!owner?.stripe_account_id || !owner.stripe_charges_enabled) {
      throw new Error("This page has not set up a payment method yet.");
    }

    const net = product.price_cents * data.quantity;
    const breakdown = priceBreakdown(net);

    const pickup = data.fulfillment === "pickup";
    const needsAddress = product.requires_shipping !== false && !pickup;
    let contact = product.contact_email?.trim() || "";
    if (!contact) {
      const { data: ownerUser } = await supabaseAdmin.auth.admin.getUserById(org.owner_id);
      contact = ownerUser?.user?.email ?? "";
    }
    // Shown on the Stripe receipt email (payment description line).
    const receiptLine = [
      pickup ? (product.pickup_address?.trim() ? `PICKUP ADDRESS: ${product.pickup_address.trim()}.` : "LOCAL PICKUP: the seller will contact you to arrange pickup.") : null,
      contact ? `If you have any issues or questions, contact ${contact}.` : null,
    ].filter(Boolean).join(" ").slice(0, 900);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${data.returnOrigin}/o/${org.slug}?purchase=success`,
      cancel_url: `${data.returnOrigin}/o/${org.slug}?purchase=cancelled`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      // Always collect a phone number and full billing name/address so the seller can reach the buyer.
      phone_number_collection: { enabled: true },
      billing_address_collection: "required" as const,
      ...(!needsAddress
        ? {
            ...(pickup && product.pickup_address?.trim()
              ? { custom_text: { submit: { message: `Pickup at: ${product.pickup_address!.trim()}`.slice(0, 1000) } } }
              : {}),
            ...(pickup
              ? {
                  custom_fields: [
                    {
                      key: "pickup_notes",
                      label: { type: "custom" as const, custom: "Preferred pickup day/time (optional)" },
                      type: "text" as const,
                      optional: true,
                    },
                  ],
                }
              : {}),
          }
        : {
            shipping_address_collection: { allowed_countries: ["US", "CA"] as const },
            custom_fields: [
              {
                key: "delivery_notes",
                label: { type: "custom" as const, custom: "Delivery notes, gate code, etc. (optional)" },
                type: "text" as const,
                optional: true,
              },
            ],
          }),
      line_items: checkoutLineItems(breakdown, {
        name: data.quantity > 1 ? `${product.name} x${data.quantity}` : product.name,
        description: product.description ?? undefined,
        images: product.image_url ? [product.image_url] : undefined,
      }),
      payment_intent_data: {
        application_fee_amount: breakdown.platformFeeCents,
        on_behalf_of: owner.stripe_account_id,
        transfer_data: { destination: owner.stripe_account_id },
        ...(receiptLine ? { description: receiptLine } : {}),
      },
      metadata: {
        kind: "product",
        fulfillment: pickup ? "pickup" : "ship",
        product_id: product.id,
        org_id: org.id,
        seller_id: org.owner_id,
        buyer_id: userId,
        quantity: String(data.quantity),
        amount_cents: String(net),
      },
    });

    await supabaseAdmin.from("product_orders").insert({
      product_id: product.id,
      org_id: org.id,
      seller_id: org.owner_id,
      buyer_id: userId,
      quantity: data.quantity,
      buyer_total_cents: breakdown.buyerTotalCents,
      seller_net_cents: breakdown.artistNetCents,
      platform_fee_cents: breakdown.platformFeeCents,
      stripe_fee_cents: breakdown.stripeFeeCents,
      status: "pending",
      stripe_checkout_session_id: session.id,
      fulfillment: pickup ? "pickup" : "ship",
    } as never);

    return { url: session.url };
  });

/** Upgrade the signed-in user to artist. Open to anyone; no location check. */
export const becomeArtist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("profiles")
      .update({ role: "resident" } as never)
      .eq("id", userId);
    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: "artist" });
    if (error && !String(error.message).includes("duplicate")) throw error;
    return { ok: true };
  });

/** RSVP to a free event. Creates a confirmed zero-cost ticket for the signed-in user. */
export const rsvpFreeEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ eventId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { data: event, error: evErr } = await supabase
      .from("events")
      .select("id, user_id, price_cents, is_published")
      .eq("id", data.eventId)
      .maybeSingle();
    if (evErr || !event) throw new Error("Event not found");
    if (event.is_published === false) throw new Error("Event is not available");
    if ((event.price_cents ?? 0) > 0) throw new Error("This event requires a paid ticket.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Idempotent: if the user already RSVPed, just return ok.
    const { data: existing } = await supabaseAdmin
      .from("tickets")
      .select("id")
      .eq("event_id", event.id)
      .eq("buyer_id", userId)
      .maybeSingle();
    if (existing) return { ok: true, alreadyRsvped: true };

    const { error } = await supabaseAdmin.from("tickets").insert({
      event_id: event.id,
      buyer_id: userId,
      artist_id: event.user_id,
      buyer_total_cents: 0,
      artist_net_cents: 0,
      platform_tax_cents: 0,
      stripe_fee_cents: 0,
      status: "paid",
    });
    if (error) throw error;
    return { ok: true };
  });

/** Create a Stripe Checkout Session for a community association dues payment. */
export const createDuesCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      tierId: z.string().uuid(),
      returnOrigin: z.string().url(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING } =
      await import("./stripe.server");
    const stripe = getStripe();

    const { data: tier, error: tErr } = await supabase
      .from("organization_dues_tiers")
      .select("id, org_id, name, amount_cents, interval, is_active")
      .eq("id", data.tierId)
      .maybeSingle();
    if (tErr || !tier) throw new Error("Dues tier not found");
    if (!tier.is_active) throw new Error("This dues tier isn't available.");

    const { data: org } = await supabase
      .from("organizations")
      .select("id, owner_id, name, slug")
      .eq("id", tier.org_id)
      .maybeSingle();
    if (!org) throw new Error("Organization not found");

    const owner = await getPayoutAccount(org.owner_id);
    if (!owner?.stripe_account_id || !owner.stripe_charges_enabled) {
      throw new Error("This association's payout account isn't ready yet. Please try again later.");
    }

    const breakdown = priceBreakdown(tier.amount_cents);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${data.returnOrigin}/o/${org.slug}?dues=success`,
      cancel_url: `${data.returnOrigin}/o/${org.slug}?dues=cancelled`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      line_items: checkoutLineItems(breakdown, {
        name: `${org.name} Dues: ${tier.name}`,
        description: `Dues payment (${tier.interval.replace("_", " ")})`,
      }),
      payment_intent_data: {
        application_fee_amount: breakdown.platformFeeCents,
        on_behalf_of: owner.stripe_account_id,
              transfer_data: { destination: owner.stripe_account_id },
      },
      metadata: {
        kind: "dues",
        dues_tier_id: tier.id,
        org_id: org.id,
        member_id: userId,
        owner_id: org.owner_id,
      },
    });

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("organization_dues_payments").insert({
      org_id: org.id,
      tier_id: tier.id,
      member_id: userId,
      owner_id: org.owner_id,
      amount_cents: tier.amount_cents,
      buyer_total_cents: breakdown.buyerTotalCents,
      owner_net_cents: breakdown.artistNetCents,
      platform_fee_cents: breakdown.platformFeeCents,
      stripe_fee_cents: breakdown.stripeFeeCents,
      interval: tier.interval,
      status: "pending",
      stripe_checkout_session_id: session.id,
    });

    return { url: session.url };
  });
/**
 * Reconciles the signed-in buyer's ticket purchases directly with Stripe.
 *
 * The webhook is the primary path, but if it is delayed or misconfigured the
 * buyer would be left with "pending" tickets and no receipt. This runs on the
 * post-checkout return (and on the tickets tab) to confirm payment, flip the
 * rows to paid, notify, and send the confirmation email. All steps are
 * idempotent, so it is safe to run alongside the webhook.
 */
export const reconcileMyTickets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ sessionId: z.string().optional() }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { getStripe } = await import("./stripe.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const stripe = getStripe();

    // Look back far enough to clean up abandoned checkouts that were never paid.
    const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    let query = supabaseAdmin
      .from("tickets")
      .select("id, event_id, buyer_id, artist_id, stripe_checkout_session_id")
      .eq("buyer_id", userId)
      .eq("status", "pending")
      .gte("created_at", since);
    if (data.sessionId) query = query.eq("stripe_checkout_session_id", data.sessionId);
    const { data: pending } = await query;
    if (!pending?.length) {
      // The webhook may have already flipped the rows to paid but failed to
      // send the receipt. Re-send for this session; the idempotency key makes
      // a duplicate send a no-op.
      if (data.sessionId) {
        const { data: paidRows } = await supabaseAdmin
          .from("tickets")
          .select("id, event_id")
          .eq("buyer_id", userId)
          .eq("status", "paid")
          .eq("stripe_checkout_session_id", data.sessionId);
        if (paidRows?.length) {
          try {
            const { sendTicketConfirmation } = await import("./ticket-email.server");
            await sendTicketConfirmation({
              buyerId: userId,
              eventId: paidRows[0]!.event_id,
              ticketIds: paidRows.map((r) => r.id),
              idempotencyKey: `ticket-confirm-${data.sessionId}`,
            });
          } catch (err) {
            console.error("ticket confirmation email retry failed", err);
          }
          return { confirmed: 0 };
        }

        // No rows at all for a session the buyer just paid: the pre-created
        // reservation never landed (or was wiped). Rebuild the tickets from the
        // Stripe session so a paid order never goes missing from My Tickets.
        let session: import("stripe").Stripe.Checkout.Session | null = null;
        try {
          session = await stripe.checkout.sessions.retrieve(data.sessionId);
        } catch {
          return { confirmed: 0 };
        }
        const meta = session.metadata ?? {};
        if (
          session.payment_status !== "paid" ||
          meta['kind'] !== "ticket" ||
          meta['buyer_id'] !== userId ||
          !meta['event_id']
        ) {
          return { confirmed: 0 };
        }
        const qty = Math.max(1, Number(meta['quantity'] ?? 1) || 1);
        const split = (total: number, i: number) =>
          Math.floor(total / qty) + (i === 0 ? total % qty : 0);
        const buyerTotal = Number(meta['buyer_total_cents'] ?? session.amount_total ?? 0) || 0;
        const artistNet = Number(meta['artist_net_cents'] ?? 0) || 0;
        const platformTax = Number(meta['platform_tax_cents'] ?? 0) || 0;
        const stripeFee = Number(meta['stripe_fee_cents'] ?? 0) || 0;
        const paymentIntentId = typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id ?? null;

        // The organizer is required on a ticket; fall back to the event owner.
        let artistId = meta['artist_id'] || "";
        if (!artistId) {
          const { data: ev } = await supabaseAdmin
            .from("events")
            .select("user_id")
            .eq("id", meta['event_id']!)
            .maybeSingle();
          artistId = ev?.user_id ?? "";
        }
        if (!artistId) return { confirmed: 0 };

        const rebuilt = Array.from({ length: qty }, (_, i) => ({
          event_id: meta['event_id']!,
          buyer_id: userId,
          artist_id: artistId,
          stripe_checkout_session_id: data.sessionId!,
          stripe_payment_intent_id: paymentIntentId,
          buyer_total_cents: split(buyerTotal, i),
          artist_net_cents: Math.floor(artistNet / qty),
          platform_tax_cents: split(platformTax, i),
          stripe_fee_cents: split(stripeFee, i),
          ticket_type_id: meta['ticket_type_id'] || null,
          ticket_type_name: meta['ticket_type_name'] || null,
          activation_id: meta['activation_id'] || null,
          status: "paid",
        }));
        const { data: inserted, error: insertErr } = await supabaseAdmin
          .from("tickets")
          .insert(rebuilt)
          .select("id, event_id");
        if (insertErr || !inserted?.length) {
          console.error("ticket rebuild failed", insertErr);
          return { confirmed: 0 };
        }
        await supabaseAdmin.from("notifications").insert({
          user_id: userId,
          actor_id: null,
          type: "ticket_purchased",
          target_type: "ticket",
          target_id: inserted[0]!.id,
          message: inserted.length > 1
            ? `Your ${inserted.length} tickets are confirmed. Each has its own QR code.`
            : "Your ticket is confirmed. Tap to view your digital ticket.",
          metadata: { event_id: inserted[0]!.event_id, ticket_id: inserted[0]!.id, quantity: inserted.length },
        });
        try {
          const { sendTicketConfirmation } = await import("./ticket-email.server");
          await sendTicketConfirmation({
            buyerId: userId,
            eventId: inserted[0]!.event_id,
            ticketIds: inserted.map((r) => r.id),
            idempotencyKey: `ticket-confirm-${data.sessionId}`,
          });
        } catch (err) {
          console.error("ticket confirmation email failed", err);
        }
        return { confirmed: inserted.length };
      }
      return { confirmed: 0 };
    }


    const bySession = new Map<string, typeof pending>();
    for (const row of pending) {
      const sid = row.stripe_checkout_session_id;
      if (!sid) continue;
      const list = bySession.get(sid) ?? [];
      list.push(row);
      bySession.set(sid, list);
    }

    let confirmed = 0;
    for (const [sessionId, rows] of bySession) {
      let session: import("stripe").Stripe.Checkout.Session;
      try {
        session = await stripe.checkout.sessions.retrieve(sessionId);
      } catch {
        continue;
      }
      if (session.payment_status !== "paid") {
        // Abandoned checkout: the reservation was created when the buyer left
        // for Stripe but no payment ever completed. Expire it so it stops
        // showing as a ticket and its seats go back to inventory.
        const stale = (session.created ?? 0) * 1000 < Date.now() - 2 * 60 * 60 * 1000;
        if (session.status === "expired" || stale) {
          if (session.status === "open") {
            try { await stripe.checkout.sessions.expire(sessionId); } catch { /* already gone */ }
          }
          await supabaseAdmin.from("tickets").update({ status: "failed" }).eq("stripe_checkout_session_id", sessionId).eq("status", "pending");
        }
        continue;
      }
      const paymentIntentId = typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id ?? null;

      const { data: updated } = await supabaseAdmin
        .from("tickets")
        .update({ status: "paid", stripe_payment_intent_id: paymentIntentId })
        .eq("stripe_checkout_session_id", sessionId)
        .eq("status", "pending")
        .select("id, event_id, artist_id, buyer_id");
      const paid = updated ?? [];
      if (!paid.length) continue;
      confirmed += paid.length;

      const first = paid[0]!;
      const seats = paid.length;
      await supabaseAdmin.from("notifications").insert({
        user_id: userId,
        actor_id: null,
        type: "ticket_purchased",
        target_type: "ticket",
        target_id: first.id,
        message: seats > 1
          ? `Your ${seats} tickets are confirmed. Each has its own QR code.`
          : "Your ticket is confirmed. Tap to view your digital ticket.",
        metadata: { event_id: first.event_id, ticket_id: first.id, quantity: seats },
      });
      if (first.artist_id && first.artist_id !== userId) {
        await supabaseAdmin.from("notifications").insert({
          user_id: first.artist_id,
          actor_id: userId,
          type: "ticket_sold",
          target_type: "event",
          target_id: first.event_id,
          message: seats > 1 ? `You sold ${seats} tickets.` : "You sold a ticket.",
          metadata: { event_id: first.event_id, ticket_id: first.id, quantity: seats },
        });
      }
      try {
        const { sendTicketConfirmation } = await import("./ticket-email.server");
        await sendTicketConfirmation({
          buyerId: userId,
          eventId: first.event_id,
          ticketIds: paid.map((r) => r.id),
          // Same key the webhook uses, so a buyer never gets two receipts.
          idempotencyKey: `ticket-confirm-${sessionId}`,
        });
    } catch (err) {
      console.error("ticket confirmation email failed", err);
    }
  }

  return { confirmed };
});



/**
 * Checkout for a tip/donation on an event. Works for free events: the event just
 * needs `donations_enabled` and an organizer with payouts active.
 */
export const createEventDonationCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      eventId: z.string().uuid(),
      amountCents: z.number().int().min(100).max(5_000_000),
      returnOrigin: z.string().url(),
      note: z.string().max(280).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { getStripe, getPayoutAccount, priceBreakdown, checkoutLineItems, CHECKOUT_BRANDING, refreshChargesEnabled } =
      await import("./stripe.server");
    const stripe = getStripe();

    const { data: event } = await supabase
      .from("events")
      .select("id, title, user_id, image_url, donations_enabled")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event) throw new Error("Event not found");
    if (!event.donations_enabled) throw new Error("This event is not taking donations.");

    const organizer = await getPayoutAccount(event.user_id);
    if (!organizer?.stripe_account_id) throw new Error("This organizer hasn't set up payments yet.");
    if (!organizer.stripe_charges_enabled && !(await refreshChargesEnabled(event.user_id, organizer.stripe_account_id))) {
      throw new Error("This organizer hasn't finished setting up payments yet.");
    }

    const breakdown = priceBreakdown(data.amountCents);
    const metadata = {
      kind: "donation",
      event_id: event.id,
      donor_id: userId,
      owner_id: event.user_id,
      amount_cents: String(data.amountCents),
    };

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${data.returnOrigin}/events/${event.id}?donation=success`,
      cancel_url: `${data.returnOrigin}/events/${event.id}?donation=cancelled`,
      customer_email: (context.claims as { email?: string } | null)?.email,
      branding_settings: CHECKOUT_BRANDING,
      line_items: checkoutLineItems(breakdown, {
        name: `Donation to ${event.title}`,
        description: data.note?.trim() ? data.note.trim().slice(0, 200) : undefined,
        images: event.image_url ? [event.image_url] : undefined,
      }),
      payment_intent_data: {
        application_fee_amount: breakdown.platformFeeCents,
        on_behalf_of: organizer.stripe_account_id,
        transfer_data: { destination: organizer.stripe_account_id },
        description: `Donation - ${event.title}`,
      },
      metadata,
    });

    return { url: session.url };
  });

/** Public: can this event currently take donations? Used to show the Donate button. */
export const getEventDonationStatus = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ eventId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: event } = await supabaseAdmin
      .from("events")
      .select("id, user_id, donations_enabled")
      .eq("id", data.eventId)
      .maybeSingle();
    if (!event?.donations_enabled) return { enabled: false };
    const { data: owner } = await supabaseAdmin
      .from("profiles")
      .select("stripe_account_id, stripe_charges_enabled")
      .eq("id", event.user_id)
      .maybeSingle();
    return { enabled: !!owner?.stripe_account_id && !!owner.stripe_charges_enabled };
  });

/** Cancel the signed-in patron's own recurring Patron subscription immediately, so no further charges occur. */
export const cancelMyPatronage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ patronageId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("organization_patrons")
      .select("id, patron_id, stripe_subscription_id, status")
      .eq("id", data.patronageId)
      .maybeSingle();
    if (error) throw new Error("Could not load this patronage.");
    if (!row || row.patron_id !== userId) throw new Error("Patronage not found.");
    if (row.status !== "canceled" && row.stripe_subscription_id) {
      const { getStripe } = await import("./stripe.server");
      const stripe = getStripe();
      try {
        await stripe.subscriptions.cancel(row.stripe_subscription_id);
      } catch (err) {
        const code = (err as { code?: string }).code;
        if (code !== "resource_missing") {
          console.error("Patron cancel failed", err);
          throw new Error("We couldn't cancel right now. Please try again.");
        }
      }
    }
    const now = new Date().toISOString();
    const { error: updateError } = await supabaseAdmin
      .from("organization_patrons")
      .update({ status: "canceled", canceled_at: now, updated_at: now })
      .eq("id", row.id);
    if (updateError) throw new Error("Cancelled with the payment provider, but the record did not update. Please refresh.");
    return { ok: true };
  });

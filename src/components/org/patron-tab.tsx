import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Heart, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createOrgDonationCheckout } from "@/lib/stripe.functions";
import { closeExternalWindow, navigateExternal, openExternalWindow } from "@/lib/external-nav";
import { Img } from "@/components/shared/smart-img";
import { titleCase } from "@/lib/utils";
import type { PatronInterval } from "@/lib/patron";
import { MyPatronages } from "@/components/org/my-patronages";

type PatronOrg = {
  id: string;
  name: string;
  patron_monthly_cents: number | null;
  patron_yearly_cents: number | null;
};

type PatronRow = {
  id: string;
  patron_id: string;
  amount_cents: number;
  interval: PatronInterval;
  status: "active" | "past_due" | "incomplete" | "canceled";
  created_at: string;
};

type PatronProfile = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

function dollars(cents: number | null): string {
  return cents == null ? "" : String(cents / 100);
}

function money(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function PatronTab({ org, canManage, isOwner }: { org: PatronOrg; canManage: boolean; isOwner: boolean }) {
  const navigate = useNavigate();
  const createCheckout = useServerFn(createOrgDonationCheckout);
  const [monthlyCents, setMonthlyCents] = useState(org.patron_monthly_cents);
  const [yearlyCents, setYearlyCents] = useState(org.patron_yearly_cents);
  const [monthlyInput, setMonthlyInput] = useState(dollars(org.patron_monthly_cents));
  const [yearlyInput, setYearlyInput] = useState(dollars(org.patron_yearly_cents));
  const [saving, setSaving] = useState(false);
  const [count, setCount] = useState(0);
  const [patrons, setPatrons] = useState<PatronRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, PatronProfile>>({});
  const [loading, setLoading] = useState(true);
  const [checkoutBusy, setCheckoutBusy] = useState<PatronInterval | null>(null);

  const load = async () => {
    setLoading(true);
    const { data: publicCount, error: countError } = await supabase.rpc("public_patron_count", { _org_id: org.id });
    if (countError) toast.error(countError.message);
    setCount(publicCount ?? 0);
    if (canManage) {
      const { data, error } = await supabase
        .from("organization_patrons")
        .select("id,patron_id,amount_cents,interval,status,created_at")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false });
      if (error) toast.error(error.message);
      const rows = (data ?? []) as PatronRow[];
      setPatrons(rows);
      const ids = rows.map((row) => row.patron_id);
      if (ids.length) {
        const { data: people } = await supabase.rpc("public_profiles_by_ids", { _ids: ids });
        const next: Record<string, PatronProfile> = {};
        for (const person of (people ?? []) as PatronProfile[]) next[person.id] = person;
        setProfiles(next);
      } else {
        setProfiles({});
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, canManage]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("patron") !== "success") return;
    toast.success("Thank you for becoming a Patron. Your support is confirmed after checkout.");
    url.searchParams.delete("patron");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveOptions = async () => {
    const parse = (value: string): number | null => {
      if (!value.trim()) return null;
      const amount = Number(value);
      return Number.isFinite(amount) ? Math.round(amount * 100) : Number.NaN;
    };
    const nextMonthly = parse(monthlyInput);
    const nextYearly = parse(yearlyInput);
    if ((nextMonthly != null && (!Number.isInteger(nextMonthly) || nextMonthly < 100)) ||
        (nextYearly != null && (!Number.isInteger(nextYearly) || nextYearly < 100))) {
      toast.error("Enter an amount of at least $1, or leave an option blank.");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("organizations")
      .update({ patron_monthly_cents: nextMonthly, patron_yearly_cents: nextYearly })
      .eq("id", org.id)
      .select("id")
      .single();
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data?.id) {
      toast.error("The Patron options could not be saved.");
      return;
    }
    setMonthlyCents(nextMonthly);
    setYearlyCents(nextYearly);
    toast.success("Patron options saved");
  };

  const becomePatron = async (interval: PatronInterval) => {
    const amountCents = interval === "monthly" ? monthlyCents : yearlyCents;
    if (!amountCents) return;
    const pre = openExternalWindow();
    setCheckoutBusy(interval);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        closeExternalWindow(pre);
        toast.error("Please sign in to become a Patron.");
        navigate({ to: "/auth" });
        return;
      }
      const { url } = await createCheckout({
        data: {
          orgId: org.id,
          amountCents,
          returnOrigin: window.location.origin,
          interval,
          patron: true,
        },
      });
      if (url) navigateExternal(url, pre);
      else closeExternalWindow(pre);
    } catch (error) {
      closeExternalWindow(pre);
      toast.error(error instanceof Error ? error.message : "Could not start Patron checkout.");
    } finally {
      setCheckoutBusy(null);
    }
  };

  const options = [
    { interval: "monthly" as const, label: "Monthly Patron", amount: monthlyCents, suffix: "per month" },
    { interval: "yearly" as const, label: "Yearly Patron", amount: yearlyCents, suffix: "per year" },
  ];
  const artistName = titleCase(org.name) || org.name;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold"><Heart className="h-5 w-5 text-primary" /> Patrons of {artistName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Recurring support helps this artist keep creating in Baltimore.</p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">
            <Users className="h-4 w-4" /> {count} {count === 1 ? "Patron" : "Patrons"}
          </div>
        </div>
      </section>

      {!isOwner && <MyPatronages orgId={org.id} compact />}

      {canManage && (
        <section className="rounded-2xl border bg-card p-5">
          <h3 className="font-semibold">Patron options</h3>
          <p className="mt-1 text-sm text-muted-foreground">Set the monthly and yearly amounts visitors can choose. Leave an option blank to hide its checkout.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Monthly amount (USD)
              <div className="mt-1 flex items-center rounded-lg border bg-background px-3 py-2">
                <span className="text-muted-foreground">$</span>
                <input
                  value={monthlyInput}
                  onChange={(event) => setMonthlyInput(event.target.value.replace(/[^0-9.]/g, ""))}
                  inputMode="decimal"
                  placeholder="Not set"
                  aria-label="Monthly Patron amount"
                  className="min-w-0 flex-1 bg-transparent pl-2 outline-none"
                />
              </div>
            </label>
            <label className="text-sm font-medium">
              Yearly amount (USD)
              <div className="mt-1 flex items-center rounded-lg border bg-background px-3 py-2">
                <span className="text-muted-foreground">$</span>
                <input
                  value={yearlyInput}
                  onChange={(event) => setYearlyInput(event.target.value.replace(/[^0-9.]/g, ""))}
                  inputMode="decimal"
                  placeholder="Not set"
                  aria-label="Yearly Patron amount"
                  className="min-w-0 flex-1 bg-transparent pl-2 outline-none"
                />
              </div>
            </label>
          </div>
          <button
            type="button"
            onClick={() => void saveOptions()}
            disabled={saving}
            className="mt-4 inline-flex min-h-9 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Patron options
          </button>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        {options.map((option) => (
          <article key={option.interval} className="flex flex-col rounded-2xl border bg-card p-5">
            <h3 className="text-lg font-bold">{option.label}</h3>
            {option.amount ? (
              <>
                <div className="mt-3 text-3xl font-bold text-primary">{money(option.amount)}</div>
                <p className="mt-1 text-sm text-muted-foreground">{option.suffix}</p>
                <button
                  type="button"
                  disabled={isOwner || checkoutBusy !== null}
                  title={isOwner ? "This button is available to your visitors." : undefined}
                  onClick={() => void becomePatron(option.interval)}
                  className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {checkoutBusy === option.interval ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
                  {checkoutBusy === option.interval ? "Opening checkout…" : "Become a Patron"}
                </button>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">This option has not been set up yet.</p>
            )}
          </article>
        ))}
      </section>

      {canManage && (
        <section className="rounded-2xl border bg-card p-5">
          <h3 className="text-lg font-bold">Patron list</h3>
          <p className="mt-1 text-sm text-muted-foreground">Only you and platform admins can see these supporter details.</p>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading Patrons…</p>
          ) : patrons.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No Patrons yet.</p>
          ) : (
            <div className="mt-4 divide-y">
              {patrons.map((patron) => {
                const profile = profiles[patron.patron_id];
                const name = titleCase(profile?.display_name) || profile?.username || "Planet Baltimore member";
                return (
                  <div key={patron.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-sm font-semibold">
                      {profile?.avatar_url
                        ? <Img src={profile.avatar_url} alt="" bucket="avatars" className="h-full w-full object-cover" />
                        : name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{name}</div>
                      <div className="text-xs capitalize text-muted-foreground">{patron.interval} · {patron.status.replace("_", " ")}</div>
                    </div>
                    <div className="text-sm font-semibold">{money(patron.amount_cents)}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

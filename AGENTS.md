> [!IMPORTANT]
> Avoid rewriting published git history by force pushing or rebasing, amending,
> or squashing commits that are already pushed. This can cause project history
> to be lost in the connected editor.
>
> Commits on the connected branch sync to the editor, so keep the branch in a
> working state.

- Canonical organization pages use type-prefixed, dashless slugs through shared page-link helpers; the database allocates collision-safe slugs and aliases old slugs, while `/o/:slug` remains redirect-only for compatibility.
- Page follower counts and lists share a deduplicated audience reader combining approved memberships and explicit follows, because existing Follow controls persist memberships; pending requests remain excluded.
- Group and community About composes the existing details and text-document editors, synchronizing saved mission and rules into page state so tab changes preserve current content without changing storage or permissions.
- Fashion album photo navigation stays scoped to the opened album in both viewers, so arrows never mix separate fashion lines or lookbooks.
- Business product categories reuse the fashion album layout with independent category records and category-linked artwork rows scoped to the products section, so empty categories persist and checkout inventory stays separate.
- Business offer tab selection is centralized in a browser-safe helper, so creation, editing, defaults and visibility agree without inferring an offer from business type.
- Search combines direct page-name matches with public pages owned by matched profiles, deduplicating by page ID so separately named artist and business pages remain discoverable.
- Calendar view and separate per-view organizer filters live in URL search parameters so switching views preserves each selection and browser history.
- Referral recipients use one normalized text source persisted per account in browser storage; deletion confirms returned database IDs before updating the list, preventing stale parsing and silent failed deletes.
- Referral email subjects, previews and body headings share one subject resolver so saved wording cannot diverge between the inbox and email content.
- Page story composers use the shared rich-text editor and readers preserve its HTML formatting; business Stories opt into custom tags stored on organization_posts, keeping tags separate from the story body.
- Existing page stories are edited in the shared page story composer through the authenticated browser client and existing page-management policies; updates preserve authorship and confirm returned IDs so denied saves cannot appear successful.
- Neighborhood Artists combines personal artist profiles with public, visible artist organization pages through a browser-safe selector and canonical page links, because artist pages store their own neighborhood independently of the owner's profile.
- Renaming an organization regenerates its slug in the database trigger (old slug kept as an alias), so links and the URL stay in sync with the name.
- Explicit followers of a private page keep read access through `is_org_follower`; new follows on private pages require approved membership, so following cannot bypass join approval.
- Shared-item previews in messages are cleaned to plain text in `share-preview.ts` on both send and read, so stored formatting never shows as code.
- The home feed saves its scroll position while scrolling (not on leave), because the next page resets scroll before the feed unmounts.
- Public route metadata uses a request-scoped anonymous client with opaque-key handling and bounded fetches; canonical organization metadata resolves in one call, with alias lookup only when needed, to avoid serial navigation stalls.
- Disable automatic router preloading so touch scrolling cannot issue speculative page requests; deduplicate account-scoped profile and unread-count reads across mounted consumers.
- Story readers load the existing HTML sanitizer after hydration and render only its sanitized result; importing its Node DOM emulator into the SSR route graph can stall the preview on every page.
- Artwork and profile file reads require exact bucket-qualified references and verified uploader ownership (including assigned page staff), so linking another user's private file cannot publish it.
- The Videos directory uses account-scoped infinite queries with 24-row pages, lookahead, stable ordering and database-side filters, so all matching videos remain browsable without loading the entire catalog at once.
- Calendar, Events directory and festival featured cards share the controlled calendar event preview, so event opening and navigation stay consistent without importing a route into another route.
- Festival vendor editors share the business autocomplete and persist linked page IDs/slugs in existing vendor JSON; overview lists retain those references for business links while manual names stay plain text, without changing event permissions or requiring new tables. Vendor lists opt into direct Edit controls in EditableList, with editing controls layered above card links so existing vendors can be relinked.
- Vendor autocomplete matches public business-directory names and handles, and retains the original avatar reference for the shared image resolver, because private-bucket files must not be converted to public download URLs.
- Linked festival vendor details resolve by business ID through one account-scoped batch query in both viewing and editing paths, refreshing on visits, focus and each visible minute; business fields override snapshots at read time while manual entries, booths and stored records remain unchanged. Item editors initialize on open only, so refreshes cannot overwrite unsaved edits.
- Festival schedule cards and filters share browser-safe date parsing and labels; date-only values stay on their local calendar day, equivalent typed/ISO dates share one filter, and dates sort chronologically without changing saved records.
- Festival descriptions and shared event previews use ExpandableText with overflow-aware previews and independent expand state; fixed-format program cards open the shared preview instead of growing over their images, and text controls stay separate from navigation links.
- Festival activation JSON retains database-issued registration IDs; synchronized child events (`parent_festival_id IS NOT NULL`) reuse existing tickets, payments and attendee permissions, are excluded from general event/calendar/directory/search/profile listings, roll their paid ticket sales up into parent festival totals in Promoter Dashboard and Organizer Studio overview, and items without a clear standalone admission label fall back to the parent festival admission page.
- Festival participants reuse tagged JSON and public identity links; overview cards omit them, while previews and full pages resolve them by registration ID through existing access policies.
- Festival follows track only the event for now; new organizer events and changes to their public events create deduplicated in-platform alerts, excluding drafts and activation sub-events.
- Invite Friends delegates directly to `ReferralNetworkDialog` with shared `/invite?ref=` URL formatting and optional group context, so invite links, templates, history, and referral points use one system.
- Business Public view resolves effective owner/admin/staff permissions through `src/lib/org-public-view.ts`, restricting the toggle to business owners and admins while stripping all management controls and visitor-hidden tabs during preview without exposing private org data.
- Feed cards coalesce per-item likes, reposts, saves, and profile stacks through `src/lib/feed-batch.ts`, `useUserRole`/`useIsAdmin` and `useSiteContent` share module-level caches, and shared image components default to `loading="lazy"` so lists avoid N+1 query storms and eager offscreen downloads.
- Artist Patron tabs reuse organization donation checkout and webhook-maintained subscription records; public readers get counts only, while owner/admin rosters stay protected.

- Event program architecture: see src/components/AGENTS.md.
- Patron cancellation goes through `cancelMyPatronage`, which verifies the caller owns the patron record and cancels the subscription immediately, so cancelled patrons are never charged again; the shared `MyPatronages` panel appears in Settings and on the artist Patron tab.

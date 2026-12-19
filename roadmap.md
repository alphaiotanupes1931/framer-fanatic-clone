# Roadmap

## In progress
- [x] Kept the original festival cover gradient with no separate tint and visually checked the current festival.
- [x] Routed admin email blasts through the existing dedicated Resend sender with unsubscribe/suppression handling. A single test to the owner's own address was accepted; no site users were contacted.
- [x] Added optional per-activation RSVP prices, paid checkout, paid-ticket RSVP synchronization and My Tickets integration. Eleven focused tests passed; $5 checkout handoff, free-RSVP bypass prevention, paid ticket/RSVP syncing, refund release and $0 free RSVP were verified with a temporary event that was removed. No real payment was completed.
- [x] Apply the supplied festive logo throughout navigation, sign-in, admin, tickets, watermarks and browser icons, and prevent activation artwork and details from overlapping on mobile. Verified the CDN logo and favicon load, original logo colors remain intact, and the exact activation has separated photo, details and description on desktop and mobile with no overflow or page errors. Attendee lists remain restricted to organizers and authorized managers.
- [x] Fix activation RSVP availability for organizers and published festivals, issue profile tickets for activation RSVPs, and restore the original festival cover gradient without the extra tint. Twenty focused tests passed; regular, festival and nested activation RSVPs appeared in My Tickets, ticket details showed the activation name, and My Tickets cancellation released the activation spot. Temporary test events and RSVPs were removed.
- [x] Batch UPDATES (preview only): unified Invite Friends with Referral Network dialog/link/points; verified independent festival activation RSVPs already work without rebuilding; changed Festival Headliners cards to show only the ticket icon; added owner/admin Public view toggle to business pages.
- [x] Add festival activation artist @ selection below Admission label and display linked artists under each event. Thirty-six related tests pass; signed-in desktop/mobile checks confirm progressive suggestions, a temporarily saved matching headliner tag survives reload, its link opens the actual artist page, and removal persists. The temporary tag was removed, with no changes to admission or RSVPs.
- [x] Show festival activation RSVPs and paid tickets in the attendee's My Tickets tab, with working ticket details. Existing past-only tickets now open under Past automatically; a real upcoming activation RSVP appeared under Upcoming, opened its ticket page and was cancelled after testing. Nine rule tests pass.
- [x] Festival back button should go back one step, not to /events
- [x] Redesign Updates tab to match reference screenshot and seed sample content

## Active
- [x] Batch 4 audio covers: existing optional upload/storage/player artwork retained; new covers use the existing media bucket, album rows now show artwork with default-icon fallback, and added tracks inherit release art. Signed-in desktop form checked; no real audio uploaded.
- [x] Batch 4 page QR codes: visitor and owner buttons on personal and business pages generate local QR images for canonical public URLs, with copy-link and mobile-safe modal. Desktop/mobile preview checks passed with no runtime errors.
- [x] Batch 4 artist Patrons: all artist categories include Patron; artists configure monthly/yearly amounts, visitors use existing recurring checkout, webhooks maintain a private ledger, and public readers see active counts only. Twenty-one tests pass; guest/owner desktop/mobile checks passed. No live payment completed.
- [x] Keep tagged vendor and food-vendor details synchronized with current business profiles in both viewing and editing paths. Twenty vendor tests pass; desktop/mobile checks load a real linked vendor and confirm timed description/website refresh using browser-only simulated changes, while a real manual vendor remains unchanged. No business or festival records were edited for testing.
- [x] Collapse long festival text with Read more and Read less across festival views and shared event previews. Real festival About text expands, collapses and resets after reload on desktop/mobile without overflow or runtime errors; the mobile event popup also expands and collapses. Editing and saved content remain unchanged.
- [x] Repair vendor autocomplete by matching business names and handles, reuse business images, and make linked vendor cards open the business page. Five tests pass; live public-business checks confirm progressive suggestions, automatic photo rendering, retained editor values and business-page navigation. Saving a real vendor assignment to an owned festival remains blocked as noted below.
- [x] Give every festival activation independent on-site RSVPs, tickets and attendee lists, reusing existing event registration and payments. Twelve tests pass; a real RSVP persists after reload, stays separate from a sibling activation and cancels successfully. Desktop and mobile dialogs pass without overflow or runtime errors. Paid activation pricing and individual-event links are verified, but a payment was not completed. Existing parent-festival RSVPs remain unchanged.
- [x] Add phone breathing room to the home feed and remove the recommendation row's negative outer margins. Preview builds successfully; signed-in visual verification is unavailable because the requesting user has no matching account and the feed redirects to sign-in.
- [x] Add existing-business @ mentions to both festival vendor editing paths, preserving manual vendors and linking business names on attendee cards. Four rule tests pass; signed-in desktop/mobile checks confirm real business suggestions, name/category/photo/page autofill, keyboard selection, unlinking, manual entry and no-match states. No festival content was published or changed during testing.
- [ ] Verify a linked vendor saves to a festival and opens its business page after reload. Blocked: no real vendor assignment was supplied, and the current account has no owned festival; inventing an affiliation or publishing a sample festival would alter real content.
- [x] Make Events page cards open the shared calendar popup. All five current event cards pass desktop/mobile opening and closing, next/previous and Escape checks; full-event navigation and event photo rendering pass without runtime errors or horizontal overflow.
- [x] Put the festival schedule first and matching Festival headliners last, and make featured cards open the shared calendar preview. Desktop/mobile checks passed for all four existing headliners, both experiences, next/previous, Close/Escape, paid action, full-event navigation and calendar regression, without runtime errors. Screenshots supplied; existing draft photos are restricted for the current account, so photo appearance could not be verified and permissions were left unchanged.
- [x] Load Videos in batches of 24 with automatic scrolling and a retryable Load more button. Four pagination tests verify 24-row batches, browsing 101 rows, stopping and deduplication; signed-in desktop/mobile checks verify existing videos, search, sorting and no overflow or runtime errors. Only seven videos are currently visible, so live multi-batch scrolling cannot be exercised with existing content.
- [x] Reduce route metadata delays, accidental link preloads, repeated profile/notification requests, and avatar signing waterfalls. Shared-request tests pass; preview build is successful. Database health shows spare capacity, no upgrade required.
- [x] Retry actual desktop/mobile page loading and remove the story sanitizer's Node DOM emulator from the server import graph. Signed-in visible content: Businesses 0.69-1.32s, artist 2.39-2.83s, story 2.31-2.37s; business card navigation 1.30-1.35s with zero additional profile/notification requests. Photos render, no runtime errors, four cache tests pass. These are local browser checks, not production mobile-network guarantees.
- [x] Speed up organization directory images by signing avatar and banner paths directly in the avatars bucket. Verified a cold signed-in visit only calls the avatars signing endpoint.
- [x] Add incremental card loading to organization directories and verify business filtering, scrolling and image requests. Verified 24 initial cards at the test viewport, all 44 after scrolling, 12 Arts Orgs after filtering, and no runtime errors.
- [x] Remove tool branding from project documentation, editable source comments and email preview wording, preserving required service identifiers and connections.
- [x] Restore artist pages in their selected neighborhood's Artists tab. Verified Harwood lists Ainsley Burrows Mighty, Laurielle Noel, LN Fashion and Marz.D, and the artist link opens its canonical page. Three tests pass with no runtime errors.
- [x] Add Both to business offers and offer-specific Products/Services tabs, with Lookbook-style product categories and items. Nine rule/caption tests pass, schema confirmed, signed-in category form and unchanged Services verified on desktop and mobile using a temporary Both preview without changing existing data.
- [ ] Verify product category creation, photo upload and saved item viewing with real owner content. Blocked: no real product category or product photos supplied; existing blank offers remain unchanged and no sample content was saved.
- [x] Add existing business story editing for the page owner, preserving tags and rich text. Verified owner composer access, bold, italic and tags with a signed-in session; preview builds successfully.
- [ ] Verify an existing business story saves and reads back through the owner editor. Blocked: the requesting owner's business has no existing stories, and no test content was published.
- [x] Add custom tags to business story creation. Verified bold, italic, tag addition, duplicate prevention and removal on the signed-in owner's business Stories tab; tag storage column confirmed. No test story published.
- [x] Enable bold and italic across story composers and preserve formatting in readers. Verified selecting text and applying both controls in the signed-in story writer; no stories were published during testing.
- [x] Update referral parsing and retained recipient lists, restore own-invite deletion, and pass three recipient rule tests.
- [ ] Verify referral deletion and retained recipients in the signed-in screen and provide screenshot proof. Blocked: preview is signed out and requesting user has no matching account for automatic sign-in.
- [x] Replace calendar organizer tabs with independent Monthly Calendar and Upcoming dropdowns. Verified view switching, retained filters, all four choices, six rule tests and passing page validation.
- [x] Make Calendar open on Monthly Calendar with All by default, from every entry point. Verified bare /calendar, the Events page Calendar chip, and switching to Upcoming.
- [x] Include all public pages owned by people matched in Search and label each profile/page type. Verified Ainsley Burrows and all four public pages, Artists filter, Fashion LN, and five search rule tests.
- [x] Combine Mission and Rules into About on Groups and Community Associations. Verified Harwood content and both tab lists; private group content remains membership-protected.
- [x] Rename page audience to Followers and verify searchable follower list.
- [x] Verify admin "Live now" heartbeat works in browser (last_seen_at updates)
- [x] Verify smaller attending privacy toggle renders
- [x] Remove dashes from all page links, preserve redirects, and verify collisions and page loading
- [x] Replace grey hover fills with the warm brand tint across all buttons and tabs. Verified the Followers chip and page tabs render a warm peach tint in the browser.

- [x] Fashion Line cover images (test)
- [x] Lookbook and Fashion Line keep separate items
- [x] Verify photo arrows in Fashion Line and Lookbook albums
- [x] Remove numeric photo counts from Lookbook cards
- [x] Hide Category, Neighborhood, Tag and audience options when posting to Groups and Community Associations. Verified on Boom Selecta, Founding 100 and Greenmount West; other pages keep every option.


- [x] Remove the Gifts tab from the Referral Network dialog (2026-10-18)

- [x] Rename the referral "Parse emails" button to "Complete upload" (2026-10-18)
- [x] Artist search: all artist pages, owner names, spelling tolerance
- [x] Groups: Documents tab for uploads
- [x] Top search bar: pages incl. Arts Orgs
- [x] Back arrows return to previous page
- [x] Lookbook: required name, optional captions, caption-less items show photo only. Verified required-name toast, optional caption placeholder, photo-only item view and grid, caption added later renders, and the test item was removed.

- [ ] Waiting on user go-ahead: email each business owner asking them to pick Product or Service (Edit Profile > Edit profile details). Wording approved.

- [x] Make Create Business dropdowns and Communities tabs rounded with a light grey hover. Verified pill options with grey hover in the browser (9 types), Communities tab hover, and dark mode readability for both plus sidebar links.
- [x] Remove the Posts & Updates section from the Services tab on business pages. Verified on /b/mike: Services & Pricing remains, no Posts & Updates heading or New post button; posts still show under the Posts tab.



## Current request
- [x] Add program entry forms to regular and festival event creation/editing.
- [x] Show clickable Program details above Participants. Twenty-three tests and desktop/mobile preview checks pass for program forms, saved/reopened entries, festival popup/full-event details, ordering and unpublished-event privacy. Checks used a temporary test account, not the owner.

## Date and time picker request
- [x] Add shared calendar and time dropdown controls with existing value formats preserved.
- [x] Replace all date/time entry controls, including festival schedules and hours, ticket sales, business hours, releases, press kits, opportunities, voting and admin date filters.
- [x] Ten preview checks passed for event dates, festival ranges and hours, nested schedule/program dialogs, ticket sales, business-hour saving, releases, press kits, opportunity deadlines and voting. Thirty related format/registration tests pass, including in a second timezone. Checks used temporary private content and a test account, not the owner. Admin-only screens were not opened because their separate sign-in was unavailable.

- [x] Rename event Program wording to Activation and simplify event/festival photo cropping with selectable visual templates. Desktop/mobile checks passed with simulated uploads and saved festival entries. Crop exports and existing event rules passed; no real events or uploaded files changed.

## Festival follows request
- [x] Add festival following with automatic organizer follows, new-event alerts and organizer-event update alerts. Verified follow/unfollow persistence, organizer follow retention, new-event and update notification navigation, quiet drafts/activation sub-events and two focused tests; all temporary records were removed.

## Activation RSVP, time and tab search request
- [x] Add a separate RSVP and optional capacity to every activation, with its own attendee list.
- [x] Display every time with AM/PM, including legacy festival and activation time labels.
- [x] Add keyword search to every festival tab, searching all text fields on that tab.
- [x] Thirty-three focused tests pass. Signed-in desktop/mobile checks passed for standalone and festival activation RSVP/cancel, capacity validation, immediate organizer attendee refresh, nested keyword search and no overflow. Temporary test events and RSVPs were removed; nothing was published.

## Person profile header request
- [x] Share Resident/Visitor public header with owner Public preview, move the existing Message action beside Follow/Following, preserve privacy and normal own-profile controls, and fix preview banner spacing. Six simulated-data desktop/mobile browser checks and seven existing sharing/cache tests pass; latest typecheck reports build OK. Real-account messaging and real profile content were not exercised.

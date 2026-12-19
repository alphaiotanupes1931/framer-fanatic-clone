# Component rules

- Festival saves keep rejection semantics for item dialogs; update posting, removal and list reordering use runFestivalSave to report failures, retain unsaved drafts and release posting state on either outcome.

- Event activations use the shared editor/viewer with Activation labels while retaining events.programs for standalone storage; festival activations store string-encoded program arrays on their existing parent JSON item and resolve strictly by registration ID, preserving ticket synchronization and existing access policies. Each activation has an independent activation_rsvps list and optional JSON capacity enforced by RPC, separate from event admission.
- Festival activation websites stay on the parent JSON item and resolve through the shared program/details query by registration ID; validate HTTP(S) links before showing them so preview and full-page links agree without extra reads or schema changes.

- All date/time entry uses shared/date-time-picker.tsx, preserving date-only and local datetime strings; legacy festival labels remain untouched until an explicit Apply action, so picker changes cannot silently rewrite schedules. All displayed times use explicit AM/PM formatting, including legacy stored clock labels through formatTimeText.
- ImageCropDialog enables visual crop templates site-wide, including profiles, pages, posts, events and festivals; template selection resets to a centered crop, Banner 3:1 supports headers, and manual adjustment remains optional.
- Create page forms take Neighborhood from shared/neighborhood-select.tsx, useNeighborhoodNames (the neighborhoods table) and lib/neighborhood-required.ts, so the option list and the Visitor exemption live in one place.

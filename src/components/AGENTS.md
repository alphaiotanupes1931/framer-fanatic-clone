# Component rules

- Event activations use the shared editor/viewer with Activation labels while retaining events.programs for standalone storage; festival activations store string-encoded program arrays on their existing parent JSON item and resolve strictly by registration ID, preserving ticket synchronization and existing access policies. Each activation has an independent activation_rsvps list and optional JSON capacity enforced by RPC, separate from event admission.
- Festival activation websites stay on the parent JSON item and resolve through the shared program/details query by registration ID; validate HTTP(S) links before showing them so preview and full-page links agree without extra reads or schema changes.

- All date/time entry uses shared/date-time-picker.tsx, preserving date-only and local datetime strings; legacy festival labels remain untouched until an explicit Apply action, so picker changes cannot silently rewrite schedules. All displayed times use explicit AM/PM formatting, including legacy stored clock labels through formatTimeText.
- Event and festival uploads opt into visual crop templates in ImageCropDialog, resetting to centered crops on selection and retaining manual adjustment as optional; unrelated fixed-aspect uploads keep their existing controls.

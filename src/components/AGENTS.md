# Component rules

- Event programs use the shared editor/viewer and events.programs for standalone events; festival activations store string-encoded program arrays on their existing parent JSON item and resolve strictly by registration ID, preserving ticket synchronization and existing access policies.

- All date/time entry uses shared/date-time-picker.tsx, preserving date-only and local datetime strings; legacy festival labels remain untouched until an explicit Apply action, so picker changes cannot silently rewrite schedules.

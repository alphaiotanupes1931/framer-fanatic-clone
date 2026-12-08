ALTER TABLE public.events ADD COLUMN programs jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.events ADD CONSTRAINT events_programs_array CHECK (jsonb_typeof(programs) = 'array');
COMMENT ON COLUMN public.events.programs IS 'Program entries for standalone events. Festival activations read programs from their registration-ID-linked parent item.';
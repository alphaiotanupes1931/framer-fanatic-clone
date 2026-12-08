CREATE TABLE public.activation_rsvps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  activation_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, activation_id, user_id)
);

GRANT SELECT, DELETE ON public.activation_rsvps TO authenticated;
GRANT ALL ON public.activation_rsvps TO service_role;

ALTER TABLE public.activation_rsvps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Guests can read their own activation RSVPs"
ON public.activation_rsvps FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Organizers can read their activation RSVP lists"
ON public.activation_rsvps FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.events e
  WHERE e.id = event_id AND e.user_id = auth.uid()
));

CREATE POLICY "Guests can cancel their own activation RSVPs"
ON public.activation_rsvps FOR DELETE TO authenticated
USING (auth.uid() = user_id);

CREATE INDEX activation_rsvps_event_activation_idx ON public.activation_rsvps(event_id, activation_id);
CREATE INDEX activation_rsvps_user_idx ON public.activation_rsvps(user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.event_activation_definition(_event_id uuid, _activation_id text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _event public.events%ROWTYPE;
  _details public.festival_details%ROWTYPE;
  _items jsonb;
  _item jsonb;
  _programs jsonb;
  _definition jsonb;
BEGIN
  SELECT * INTO _event FROM public.events WHERE id = _event_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  IF _event.parent_festival_id IS NULL THEN
    _programs := _event.programs;
  ELSE
    SELECT * INTO _details FROM public.festival_details WHERE event_id = _event.parent_festival_id;
    IF NOT FOUND OR _event.festival_activation_section NOT IN ('performers', 'experiences', 'schedule') THEN RETURN NULL; END IF;
    _items := CASE _event.festival_activation_section
      WHEN 'performers' THEN _details.performers
      WHEN 'experiences' THEN _details.experiences
      ELSE _details.schedule
    END;
    SELECT value INTO _item
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(_items) = 'array' THEN _items ELSE '[]'::jsonb END)
    WHERE value->>'registration_id' = _event_id::text
    LIMIT 1;
    IF _item IS NULL OR coalesce(_item->>'programs', '') = '' THEN RETURN NULL; END IF;
    BEGIN
      _programs := (_item->>'programs')::jsonb;
    EXCEPTION WHEN others THEN
      RETURN NULL;
    END;
  END IF;

  SELECT value INTO _definition
  FROM jsonb_array_elements(CASE WHEN jsonb_typeof(_programs) = 'array' THEN _programs ELSE '[]'::jsonb END)
  WHERE value->>'id' = _activation_id AND nullif(trim(value->>'title'), '') IS NOT NULL
  LIMIT 1;
  RETURN _definition;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.event_activation_definition(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_activation_definition(uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.activation_rsvp_status(_event_id uuid, _activation_id text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _event public.events%ROWTYPE;
  _parent public.events%ROWTYPE;
  _definition jsonb;
  _capacity integer;
  _count integer;
  _owner boolean;
BEGIN
  SELECT * INTO _event FROM public.events WHERE id = _event_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
  _owner := auth.uid() IS NOT NULL AND auth.uid() = _event.user_id;
  IF NOT _owner AND (
    NOT coalesce(_event.is_published, false) OR _event.status = 'cancelled' OR _event.deleted_at IS NOT NULL
    OR (_event.organization_id IS NOT NULL AND NOT public.can_view_org(_event.organization_id))
  ) THEN RAISE EXCEPTION 'This activation is not available.'; END IF;
  IF _event.parent_festival_id IS NOT NULL AND NOT _owner THEN
    SELECT * INTO _parent FROM public.events WHERE id = _event.parent_festival_id;
    IF NOT FOUND OR NOT coalesce(_parent.is_published, false) OR _parent.status = 'cancelled' OR _parent.deleted_at IS NOT NULL
      OR (_parent.organization_id IS NOT NULL AND NOT public.can_view_org(_parent.organization_id))
    THEN RAISE EXCEPTION 'This activation is not available.'; END IF;
  END IF;

  _definition := public.event_activation_definition(_event_id, _activation_id);
  IF _definition IS NULL THEN RAISE EXCEPTION 'Activation not found.'; END IF;
  IF coalesce(_definition->>'capacity', '') ~ '^[0-9]+$' THEN
    _capacity := (_definition->>'capacity')::integer;
  END IF;
  SELECT count(*) INTO _count FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id;
  RETURN jsonb_build_object(
    'count', _count,
    'capacity', _capacity,
    'remaining', CASE WHEN _capacity IS NULL THEN NULL ELSE greatest(0, _capacity - _count) END,
    'rsvped', auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id AND user_id = auth.uid()),
    'owner', _owner
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.activation_rsvp_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.activation_rsvp_status(uuid, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rsvp_event_activation(_event_id uuid, _activation_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _event public.events%ROWTYPE;
  _parent public.events%ROWTYPE;
  _definition jsonb;
  _capacity integer;
  _count integer;
  _id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Sign in to RSVP.'; END IF;
  SELECT * INTO _event FROM public.events WHERE id = _event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
  IF NOT coalesce(_event.is_published, false) OR _event.status = 'cancelled' OR _event.deleted_at IS NOT NULL
    OR (_event.organization_id IS NOT NULL AND NOT public.can_view_org(_event.organization_id))
  THEN RAISE EXCEPTION 'RSVPs are not available for this activation.'; END IF;
  IF _event.parent_festival_id IS NOT NULL THEN
    SELECT * INTO _parent FROM public.events WHERE id = _event.parent_festival_id;
    IF NOT FOUND OR NOT coalesce(_parent.is_published, false) OR _parent.status = 'cancelled' OR _parent.deleted_at IS NOT NULL
      OR (_parent.organization_id IS NOT NULL AND NOT public.can_view_org(_parent.organization_id))
    THEN RAISE EXCEPTION 'RSVPs are not available for this activation.'; END IF;
  END IF;

  _definition := public.event_activation_definition(_event_id, _activation_id);
  IF _definition IS NULL THEN RAISE EXCEPTION 'Activation not found.'; END IF;
  IF EXISTS (SELECT 1 FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id AND user_id = _uid) THEN
    RETURN jsonb_build_object('ok', true, 'alreadyRsvped', true);
  END IF;
  IF coalesce(_definition->>'capacity', '') ~ '^[0-9]+$' THEN
    _capacity := (_definition->>'capacity')::integer;
  END IF;
  SELECT count(*) INTO _count FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id;
  IF _capacity IS NOT NULL AND _count >= _capacity THEN RAISE EXCEPTION 'This activation is at capacity.'; END IF;

  INSERT INTO public.activation_rsvps(event_id, activation_id, user_id)
  VALUES (_event_id, _activation_id, _uid)
  ON CONFLICT (event_id, activation_id, user_id) DO NOTHING
  RETURNING id INTO _id;
  RETURN jsonb_build_object('ok', true, 'id', _id, 'alreadyRsvped', _id IS NULL);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rsvp_event_activation(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rsvp_event_activation(uuid, text) TO authenticated, service_role;
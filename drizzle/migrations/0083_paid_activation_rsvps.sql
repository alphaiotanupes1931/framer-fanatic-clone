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
  _ticket_id uuid;
  _owner boolean;
  _price_text text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Sign in to RSVP.'; END IF;
  SELECT * INTO _event FROM public.events WHERE id = _event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Event not found.'; END IF;
  IF _event.parent_festival_id IS NOT NULL THEN
    SELECT * INTO _parent FROM public.events WHERE id = _event.parent_festival_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'RSVPs are not available for this activation.'; END IF;
  END IF;
  _owner := _uid = _event.user_id
    OR (_parent.id IS NOT NULL AND _uid = _parent.user_id)
    OR public.has_role(_uid, 'admin')
    OR (_event.organization_id IS NOT NULL AND (public.organization_owner_id(_event.organization_id) = _uid OR public.is_org_staff(_event.organization_id)));
  IF _event.status = 'cancelled' OR _event.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'RSVPs are not available for this activation.';
  END IF;
  IF NOT _owner THEN
    IF _parent.id IS NOT NULL THEN
      IF NOT coalesce(_parent.is_published, false) OR _parent.status = 'cancelled' OR _parent.deleted_at IS NOT NULL
        OR (_parent.organization_id IS NOT NULL AND NOT public.can_view_org(_parent.organization_id))
      THEN RAISE EXCEPTION 'RSVPs are not available for this activation.'; END IF;
    ELSIF NOT coalesce(_event.is_published, false)
      OR (_event.organization_id IS NOT NULL AND NOT public.can_view_org(_event.organization_id))
    THEN RAISE EXCEPTION 'RSVPs are not available for this activation.'; END IF;
  END IF;

  _definition := public.event_activation_definition(_event_id, _activation_id);
  IF _definition IS NULL THEN RAISE EXCEPTION 'Activation not found.'; END IF;
  _price_text := nullif(trim(coalesce(_definition->>'price', '')), '');
  IF _price_text IS NOT NULL THEN
    IF _price_text !~ '^[0-9]+(\.[0-9]{1,2})?$' THEN
      RAISE EXCEPTION 'This activation ticket price is invalid. Please contact the organizer.';
    END IF;
    IF _price_text::numeric > 0 THEN
      RAISE EXCEPTION 'This activation requires a paid ticket.';
    END IF;
  END IF;

  SELECT id INTO _id FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id AND user_id = _uid;
  IF _id IS NULL THEN
    IF coalesce(_definition->>'capacity', '') ~ '^[0-9]+$' THEN
      _capacity := (_definition->>'capacity')::integer;
    END IF;
    SELECT count(*) INTO _count FROM public.activation_rsvps WHERE event_id = _event_id AND activation_id = _activation_id;
    IF _capacity IS NOT NULL AND _count >= _capacity THEN RAISE EXCEPTION 'This activation is at capacity.'; END IF;
    INSERT INTO public.activation_rsvps(event_id, activation_id, user_id)
    VALUES (_event_id, _activation_id, _uid)
    RETURNING id INTO _id;
  END IF;

  SELECT id INTO _ticket_id FROM public.tickets
  WHERE event_id = _event_id AND buyer_id = _uid AND activation_id = _activation_id
    AND status NOT IN ('cancelled', 'refunded', 'failed')
  ORDER BY created_at DESC LIMIT 1;
  IF _ticket_id IS NULL THEN
    INSERT INTO public.tickets(event_id, buyer_id, artist_id, status, buyer_total_cents, artist_net_cents, platform_tax_cents, stripe_fee_cents, ticket_type_name, activation_id)
    VALUES (_event_id, _uid, _event.user_id, 'paid', 0, 0, 0, 0, _definition->>'title', _activation_id)
    RETURNING id INTO _ticket_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'id', _id, 'ticket_id', _ticket_id, 'alreadyRsvped', false);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rsvp_event_activation(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rsvp_event_activation(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_activation_ticket_rsvp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.activation_id IS NULL OR NEW.buyer_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.status = 'paid' THEN
    INSERT INTO public.activation_rsvps(event_id, activation_id, user_id)
    VALUES (NEW.event_id, NEW.activation_id, NEW.buyer_id)
    ON CONFLICT (event_id, activation_id, user_id) DO NOTHING;
  ELSIF NEW.status IN ('cancelled', 'refunded', 'failed') THEN
    DELETE FROM public.activation_rsvps
    WHERE event_id = NEW.event_id AND activation_id = NEW.activation_id AND user_id = NEW.buyer_id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_activation_ticket_rsvp() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER activation_ticket_sync_rsvp
AFTER INSERT OR UPDATE OF status ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.sync_activation_ticket_rsvp();
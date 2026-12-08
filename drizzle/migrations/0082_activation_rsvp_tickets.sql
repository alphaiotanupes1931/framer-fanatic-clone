ALTER TABLE public.tickets ADD COLUMN activation_id text;
COMMENT ON COLUMN public.tickets.activation_id IS 'Optional activation within the linked event; null for ordinary admission tickets.';
CREATE INDEX tickets_activation_buyer_idx ON public.tickets(event_id, buyer_id, activation_id) WHERE activation_id IS NOT NULL;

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
  IF _event.parent_festival_id IS NOT NULL THEN
    SELECT * INTO _parent FROM public.events WHERE id = _event.parent_festival_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'This activation is not available.'; END IF;
  END IF;
  _owner := auth.uid() IS NOT NULL AND (
    auth.uid() = _event.user_id
    OR (_parent.id IS NOT NULL AND auth.uid() = _parent.user_id)
    OR public.has_role(auth.uid(), 'admin')
    OR (_event.organization_id IS NOT NULL AND (public.organization_owner_id(_event.organization_id) = auth.uid() OR public.is_org_staff(_event.organization_id)))
  );
  IF _event.status = 'cancelled' OR _event.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'This activation is not available.';
  END IF;
  IF NOT _owner THEN
    IF _parent.id IS NOT NULL THEN
      IF NOT coalesce(_parent.is_published, false) OR _parent.status = 'cancelled' OR _parent.deleted_at IS NOT NULL
        OR (_parent.organization_id IS NOT NULL AND NOT public.can_view_org(_parent.organization_id))
      THEN RAISE EXCEPTION 'This activation is not available.'; END IF;
    ELSIF NOT coalesce(_event.is_published, false)
      OR (_event.organization_id IS NOT NULL AND NOT public.can_view_org(_event.organization_id))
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
  _ticket_id uuid;
  _owner boolean;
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

CREATE OR REPLACE FUNCTION public.rsvp_festival_activation(_activation_id uuid, _quantity integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE activation public.events%ROWTYPE; parent public.events%ROWTYPE; organizer boolean;
BEGIN
 IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in to RSVP.'; END IF;
 SELECT * INTO activation FROM public.events WHERE id=_activation_id AND parent_festival_id IS NOT NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Activation not found.'; END IF;
 SELECT * INTO parent FROM public.events WHERE id=activation.parent_festival_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Registration is not available for this activation.'; END IF;
 organizer := auth.uid() = parent.user_id OR public.has_role(auth.uid(), 'admin')
   OR (parent.organization_id IS NOT NULL AND (public.organization_owner_id(parent.organization_id) = auth.uid() OR public.is_org_staff(parent.organization_id)));
 IF activation.status='cancelled' OR activation.deleted_at IS NOT NULL OR parent.status='cancelled' OR parent.deleted_at IS NOT NULL THEN
   RAISE EXCEPTION 'Registration is not available for this activation.';
 END IF;
 IF NOT organizer AND (NOT parent.is_published OR (parent.organization_id IS NOT NULL AND NOT public.can_view_org(parent.organization_id))) THEN
   RAISE EXCEPTION 'Registration is not available for this activation.';
 END IF;
 IF _quantity IS NULL OR _quantity<1 OR _quantity>100 THEN RAISE EXCEPTION 'Choose a valid ticket quantity.'; END IF;
 RETURN public.rsvp_free_event(_activation_id,_quantity);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rsvp_festival_activation(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rsvp_festival_activation(uuid,integer) TO authenticated,service_role;

CREATE OR REPLACE FUNCTION public.cancel_activation_rsvp_ticket()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.tickets SET status='cancelled'
  WHERE event_id=OLD.event_id AND buyer_id=OLD.user_id AND activation_id=OLD.activation_id
    AND status NOT IN ('cancelled','refunded','failed');
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_activation_rsvp_ticket() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER activation_rsvp_cancel_ticket AFTER DELETE ON public.activation_rsvps
FOR EACH ROW EXECUTE FUNCTION public.cancel_activation_rsvp_ticket();

CREATE OR REPLACE FUNCTION public.cancel_my_rsvp(_ticket_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.tickets%ROWTYPE; ev public.events%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO t FROM public.tickets WHERE id=_ticket_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;
  IF t.buyer_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'You can only cancel your own RSVP'; END IF;
  IF coalesce(t.buyer_total_cents,0)>0 THEN RAISE EXCEPTION 'Paid tickets cannot be cancelled here. Contact the event host.'; END IF;
  IF t.checked_in_at IS NOT NULL THEN RAISE EXCEPTION 'This ticket has already been checked in'; END IF;
  IF t.status='cancelled' THEN RETURN jsonb_build_object('ok',true,'already',true); END IF;
  SELECT * INTO ev FROM public.events WHERE id=t.event_id;
  IF FOUND AND ev.starts_at IS NOT NULL AND ev.starts_at<now() THEN RAISE EXCEPTION 'This event has already started'; END IF;
  UPDATE public.tickets SET status='cancelled' WHERE id=_ticket_id;
  IF t.activation_id IS NOT NULL THEN
    DELETE FROM public.activation_rsvps WHERE event_id=t.event_id AND activation_id=t.activation_id AND user_id=t.buyer_id;
  END IF;
  RETURN jsonb_build_object('ok',true);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_my_rsvp(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_rsvp(uuid) TO authenticated,service_role;

INSERT INTO public.tickets(event_id,buyer_id,artist_id,status,buyer_total_cents,artist_net_cents,platform_tax_cents,stripe_fee_cents,ticket_type_name,activation_id)
SELECT r.event_id,r.user_id,e.user_id,'paid',0,0,0,0,public.event_activation_definition(r.event_id,r.activation_id)->>'title',r.activation_id
FROM public.activation_rsvps r
JOIN public.events e ON e.id=r.event_id
WHERE NOT EXISTS (
  SELECT 1 FROM public.tickets t
  WHERE t.event_id=r.event_id AND t.buyer_id=r.user_id AND t.activation_id=r.activation_id
    AND t.status NOT IN ('cancelled','refunded','failed')
);
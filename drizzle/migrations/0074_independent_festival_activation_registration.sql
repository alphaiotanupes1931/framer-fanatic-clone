ALTER TABLE public.events ADD COLUMN parent_festival_id uuid REFERENCES public.events(id), ADD COLUMN festival_activation_section text, ADD COLUMN festival_activation_label text;
CREATE INDEX events_parent_festival_idx ON public.events(parent_festival_id);

CREATE OR REPLACE FUNCTION public.sync_festival_activation_registrations()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 parent public.events%ROWTYPE;
 section text;
 item jsonb;
 previous jsonb;
 items jsonb;
 result jsonb;
 child_id uuid;
 price integer;
 label text;
 known_price boolean;
 active_ids uuid[] := '{}';
 starts timestamptz;
BEGIN
 SELECT * INTO parent FROM public.events WHERE id = NEW.event_id;
 IF NOT FOUND THEN RETURN NEW; END IF;
 FOREACH section IN ARRAY ARRAY['performers','experiences','schedule'] LOOP
   items := CASE section WHEN 'performers' THEN NEW.performers WHEN 'experiences' THEN NEW.experiences ELSE NEW.schedule END;
   result := '[]'::jsonb;
   FOR item IN SELECT value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(items)='array' THEN items ELSE '[]'::jsonb END) LOOP
     IF jsonb_typeof(item) <> 'object' OR nullif(trim(item->>'name'),'') IS NULL THEN
       result := result || jsonb_build_array(item); CONTINUE;
     END IF;
     child_id := NULL;
     IF coalesce(item->>'registration_id','') ~ '^[0-9a-fA-F-]{36}$' THEN
       SELECT id INTO child_id FROM public.events WHERE id=(item->>'registration_id')::uuid AND parent_festival_id=parent.id AND festival_activation_section=section;
     END IF;
     IF child_id IS NULL AND TG_OP='UPDATE' THEN
       previous := CASE section WHEN 'performers' THEN OLD.performers WHEN 'experiences' THEN OLD.experiences ELSE OLD.schedule END;
       SELECT e.id INTO child_id FROM jsonb_array_elements(CASE WHEN jsonb_typeof(previous)='array' THEN previous ELSE '[]'::jsonb END) old_item
         JOIN public.events e ON e.id::text=old_item->>'registration_id' AND e.parent_festival_id=parent.id AND e.festival_activation_section=section
         WHERE old_item->>'name'=item->>'name' AND coalesce(old_item->>'when',old_item->>'date','')=coalesce(item->>'when',item->>'date','') AND NOT(e.id=ANY(active_ids)) LIMIT 1;
     END IF;
     IF child_id IS NULL OR child_id=ANY(active_ids) THEN child_id:=gen_random_uuid(); END IF;
     label:=trim(coalesce(item->>'price',''));
     known_price:=lower(label) IN ('free','rsvp','free rsvp') OR label ~ '^\$[0-9]+(\.[0-9]{1,2})?$';
     price:=CASE WHEN label ~ '^\$[0-9]+(\.[0-9]{1,2})?$' THEN (substring(label from 2)::numeric*100)::integer ELSE 0 END;
     starts:=parent.starts_at;
     IF coalesce(item->>'date','') ~ '^\d{4}-\d{2}-\d{2}$' THEN
       BEGIN starts:=((item->>'date')::date + (parent.starts_at AT TIME ZONE 'America/New_York')::time) AT TIME ZONE 'America/New_York'; EXCEPTION WHEN others THEN starts:=parent.starts_at; END;
     END IF;
     INSERT INTO public.events(id,parent_festival_id,festival_activation_section,festival_activation_label,user_id,organization_id,title,description,image_url,starts_at,venue_name,address,location,neighborhood,price_cents,pricing_mode,is_published,status,is_private_org,also_public)
       VALUES(child_id,parent.id,section,coalesce(nullif(item->>'when',''),concat_ws(' · ',nullif(item->>'date',''),nullif(item->>'time',''))),parent.user_id,parent.organization_id,item->>'name',item->>'description',nullif(item->>'image',''),starts,coalesce(nullif(item->>'venue',''),parent.venue_name),parent.address,parent.location,parent.neighborhood,price,CASE WHEN price>0 THEN 'paid' ELSE 'free' END,parent.is_published AND parent.deleted_at IS NULL AND parent.status<>'cancelled' AND known_price AND (price=0 OR public.payouts_ready(parent.user_id)),parent.status,parent.is_private_org,parent.also_public)
       ON CONFLICT(id) DO UPDATE SET title=excluded.title,description=excluded.description,image_url=excluded.image_url,starts_at=excluded.starts_at,venue_name=excluded.venue_name,address=excluded.address,location=excluded.location,neighborhood=excluded.neighborhood,price_cents=excluded.price_cents,pricing_mode=excluded.pricing_mode,is_published=excluded.is_published,status=excluded.status,festival_activation_label=excluded.festival_activation_label,organization_id=excluded.organization_id,is_private_org=excluded.is_private_org,also_public=excluded.also_public;
     active_ids:=array_append(active_ids,child_id);
     result:=result || jsonb_build_array(item || jsonb_build_object('registration_id',child_id));
   END LOOP;
   CASE section WHEN 'performers' THEN NEW.performers:=result; WHEN 'experiences' THEN NEW.experiences:=result; ELSE NEW.schedule:=result; END CASE;
 END LOOP;
 UPDATE public.events SET is_published=false,status='cancelled' WHERE parent_festival_id=parent.id AND NOT(id=ANY(active_ids));
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sync_festival_activation_registrations() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER festival_activation_registrations BEFORE INSERT OR UPDATE OF performers,experiences,schedule ON public.festival_details FOR EACH ROW EXECUTE FUNCTION public.sync_festival_activation_registrations();

CREATE OR REPLACE FUNCTION public.refresh_festival_activation_visibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.parent_festival_id IS NULL THEN
   UPDATE public.festival_details SET performers=performers WHERE event_id=NEW.id;
 END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.refresh_festival_activation_visibility() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER refresh_festival_activation_visibility AFTER UPDATE OF is_published,status,deleted_at,organization_id,starts_at,venue_name,address,location,neighborhood ON public.events FOR EACH ROW WHEN (NEW.parent_festival_id IS NULL) EXECUTE FUNCTION public.refresh_festival_activation_visibility();

CREATE OR REPLACE FUNCTION public.rsvp_festival_activation(_activation_id uuid,_quantity integer DEFAULT 1)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE activation public.events%ROWTYPE; parent public.events%ROWTYPE;
BEGIN
 IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in to RSVP.'; END IF;
 SELECT * INTO activation FROM public.events WHERE id=_activation_id AND parent_festival_id IS NOT NULL FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Activation not found.'; END IF;
 SELECT * INTO parent FROM public.events WHERE id=activation.parent_festival_id;
 IF NOT activation.is_published OR activation.status='cancelled' OR NOT parent.is_published OR parent.status='cancelled' OR parent.deleted_at IS NOT NULL OR (parent.organization_id IS NOT NULL AND NOT public.can_view_org(parent.organization_id)) THEN RAISE EXCEPTION 'Registration is not available for this activation.'; END IF;
 IF _quantity IS NULL OR _quantity<1 OR _quantity>100 THEN RAISE EXCEPTION 'Choose a valid ticket quantity.'; END IF;
 RETURN public.rsvp_free_event(_activation_id,_quantity);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rsvp_festival_activation(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.rsvp_festival_activation(uuid,integer) TO authenticated,service_role;
UPDATE public.festival_details SET performers=performers;
CREATE OR REPLACE FUNCTION public.preserve_festival_registration_ids()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE section text; items jsonb; old_items jsonb; item jsonb; matched_id text; rebuilt jsonb; used_ids text[];
BEGIN
 FOREACH section IN ARRAY ARRAY['performers','experiences','schedule'] LOOP
   items:=CASE section WHEN 'performers' THEN NEW.performers WHEN 'experiences' THEN NEW.experiences ELSE NEW.schedule END;
   old_items:=CASE section WHEN 'performers' THEN OLD.performers WHEN 'experiences' THEN OLD.experiences ELSE OLD.schedule END;
   rebuilt:='[]'::jsonb; used_ids:='{}';
   FOR item IN SELECT value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(items)='array' THEN items ELSE '[]'::jsonb END) LOOP
     IF nullif(item->>'registration_id','') IS NULL AND jsonb_typeof(item)='object' THEN
       SELECT value->>'registration_id' INTO matched_id FROM jsonb_array_elements(CASE WHEN jsonb_typeof(old_items)='array' THEN old_items ELSE '[]'::jsonb END)
         WHERE value->>'name'=item->>'name' AND value->>'registration_id' IS NOT NULL AND NOT((value->>'registration_id')=ANY(used_ids)) LIMIT 1;
       IF matched_id IS NOT NULL THEN item:=item || jsonb_build_object('registration_id',matched_id); END IF;
     END IF;
     IF item->>'registration_id' IS NOT NULL THEN used_ids:=array_append(used_ids,item->>'registration_id'); END IF;
     rebuilt:=rebuilt || jsonb_build_array(item);
   END LOOP;
   CASE section WHEN 'performers' THEN NEW.performers:=rebuilt; WHEN 'experiences' THEN NEW.experiences:=rebuilt; ELSE NEW.schedule:=rebuilt; END CASE;
 END LOOP;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.preserve_festival_registration_ids() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER a_preserve_festival_registration_ids BEFORE UPDATE OF performers,experiences,schedule ON public.festival_details FOR EACH ROW EXECUTE FUNCTION public.preserve_festival_registration_ids();
DO $$
BEGIN
 IF public.festival_activation_start('2026-12-12 · 12 am','2026-12-10 23:00:00+00') <> '2026-12-12 05:00:00+00'::timestamptz THEN RAISE EXCEPTION 'Activation midnight date regression'; END IF;
 IF public.festival_activation_start('Sunday Oct 12, 7PM','2026-12-10 23:00:00+00') <> '2026-10-12 23:00:00+00'::timestamptz THEN RAISE EXCEPTION 'Activation typed date regression'; END IF;
END;
$$;
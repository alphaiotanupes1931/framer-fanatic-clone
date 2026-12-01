CREATE OR REPLACE FUNCTION public.festival_activation_start(_label text, _fallback timestamptz)
RETURNS timestamptz LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE
 label text := lower(coalesce(_label,''));
 iso text[]; month_parts text[]; year_parts text[]; clock_parts text[];
 local_date date := (_fallback AT TIME ZONE 'America/New_York')::date;
 local_time time := (_fallback AT TIME ZONE 'America/New_York')::time;
 month_number integer; year_number integer; hour_number integer; minute_number integer;
BEGIN
 iso := regexp_match(label,'(20[0-9]{2}-[0-9]{2}-[0-9]{2})');
 IF iso IS NOT NULL THEN local_date := iso[1]::date;
 ELSE
   month_parts := regexp_match(label,'(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+([0-9]{1,2})');
   IF month_parts IS NOT NULL THEN
     month_number := array_position(ARRAY['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],left(month_parts[1],3));
     year_parts := regexp_match(label,'(20[0-9]{2})');
     year_number := coalesce(year_parts[1]::integer,extract(year from local_date)::integer);
     local_date := make_date(year_number,month_number,month_parts[2]::integer);
   END IF;
 END IF;
 clock_parts := regexp_match(label,'([0-9]{1,2})(?::([0-9]{2}))?\s*(am|pm)');
 IF clock_parts IS NOT NULL THEN
   hour_number := clock_parts[1]::integer;
   minute_number := coalesce(clock_parts[2]::integer,0);
   IF hour_number<1 OR hour_number>12 OR minute_number>59 THEN RETURN _fallback; END IF;
   hour_number := hour_number % 12 + CASE WHEN clock_parts[3]='pm' THEN 12 ELSE 0 END;
   local_time := make_time(hour_number,minute_number,0);
 END IF;
 RETURN (local_date+local_time) AT TIME ZONE 'America/New_York';
EXCEPTION WHEN others THEN RETURN _fallback;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.festival_activation_start(text,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.festival_activation_start(text,timestamptz) TO service_role;
CREATE OR REPLACE FUNCTION public.set_festival_activation_start()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE parent_start timestamptz;
BEGIN
 IF NEW.parent_festival_id IS NOT NULL THEN
   SELECT starts_at INTO parent_start FROM public.events WHERE id=NEW.parent_festival_id;
   NEW.starts_at:=public.festival_activation_start(NEW.festival_activation_label,coalesce(parent_start,NEW.starts_at));
 END IF;
 RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_festival_activation_start() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER set_festival_activation_start BEFORE INSERT OR UPDATE OF starts_at,festival_activation_label ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_festival_activation_start();
UPDATE public.events SET starts_at=public.festival_activation_start(festival_activation_label,starts_at) WHERE parent_festival_id IS NOT NULL;
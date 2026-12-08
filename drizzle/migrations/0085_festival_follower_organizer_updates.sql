CREATE OR REPLACE FUNCTION public.festival_follower_event_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  organizer_name TEXT;
  actor_uuid UUID;
  festival_flag BOOLEAN;
BEGIN
  IF NEW.is_published IS NOT TRUE
    OR NEW.parent_festival_id IS NOT NULL
    OR NEW.is_private_org IS TRUE
    OR NEW.deleted_at IS NOT NULL
    OR NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  festival_flag := EXISTS (
    SELECT 1 FROM public.festival_details fd WHERE fd.event_id = NEW.id
  );
  actor_uuid := COALESCE(auth.uid(), NEW.user_id);

  IF TG_OP = 'INSERT' OR OLD.is_published IS NOT TRUE THEN
    IF NEW.organization_id IS NOT NULL THEN
      SELECT name INTO organizer_name FROM public.organizations WHERE id = NEW.organization_id;
    ELSE
      SELECT COALESCE(display_name, username) INTO organizer_name FROM public.profiles WHERE id = NEW.user_id;
    END IF;
    organizer_name := COALESCE(NULLIF(organizer_name, ''), 'An organizer');

    INSERT INTO public.notifications (user_id, actor_id, type, target_type, target_id, message, metadata)
    SELECT DISTINCT
      ff.user_id,
      actor_uuid,
      'event_published',
      'event',
      NEW.id,
      organizer_name || ' published ' || NEW.title,
      jsonb_build_object('event_id', NEW.id, 'is_festival', festival_flag)
    FROM public.festival_follows ff
    JOIN public.events source ON source.id = ff.event_id
    LEFT JOIN public.notification_preferences np ON np.user_id = ff.user_id
    WHERE source.id <> NEW.id
      AND source.is_published = true
      AND source.deleted_at IS NULL
      AND ff.user_id <> actor_uuid
      AND COALESCE(np.event_reminders, true)
      AND (
        (NEW.organization_id IS NOT NULL AND source.organization_id = NEW.organization_id)
        OR (NEW.organization_id IS NULL AND source.organization_id IS NULL AND source.user_id = NEW.user_id)
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.user_id = ff.user_id
          AND n.type = 'event_published'
          AND n.target_type = 'event'
          AND n.target_id = NEW.id
      );
    RETURN NEW;
  END IF;

  IF (to_jsonb(NEW) - 'updated_at' - 'is_published') IS NOT DISTINCT FROM
     (to_jsonb(OLD) - 'updated_at' - 'is_published') THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, actor_id, type, target_type, target_id, message, metadata)
  SELECT DISTINCT
    ff.user_id,
    actor_uuid,
    'event_updated',
    'event',
    NEW.id,
    NEW.title || ' details were updated',
    jsonb_build_object('event_id', NEW.id, 'is_festival', festival_flag)
  FROM public.festival_follows ff
  JOIN public.events source ON source.id = ff.event_id
  LEFT JOIN public.notification_preferences np ON np.user_id = ff.user_id
  WHERE source.is_published = true
    AND source.deleted_at IS NULL
    AND ff.user_id <> actor_uuid
    AND COALESCE(np.event_reminders, true)
    AND (
      (NEW.organization_id IS NOT NULL AND source.organization_id = NEW.organization_id)
      OR (NEW.organization_id IS NULL AND source.organization_id IS NULL AND source.user_id = NEW.user_id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = ff.user_id
        AND n.target_type = 'event'
        AND n.target_id = NEW.id
        AND n.type IN ('event_updated', 'festival_update')
        AND n.created_at > now() - interval '1 minute'
    );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.festival_follower_detail_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  festival_event public.events%ROWTYPE;
  actor_uuid UUID;
  notification_type TEXT;
  notification_message TEXT;
BEGIN
  IF (to_jsonb(NEW) - 'updated_at') IS NOT DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
    RETURN NEW;
  END IF;

  SELECT * INTO festival_event FROM public.events WHERE id = NEW.event_id;
  IF NOT FOUND
    OR festival_event.is_published IS NOT TRUE
    OR festival_event.parent_festival_id IS NOT NULL
    OR festival_event.is_private_org IS TRUE
    OR festival_event.deleted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  actor_uuid := COALESCE(auth.uid(), festival_event.user_id);
  IF NEW.updates IS DISTINCT FROM OLD.updates THEN
    notification_type := 'festival_update';
    notification_message := festival_event.title || ' posted an update';
  ELSE
    notification_type := 'event_updated';
    notification_message := festival_event.title || ' details were updated';
  END IF;

  INSERT INTO public.notifications (user_id, actor_id, type, target_type, target_id, message, metadata)
  SELECT DISTINCT
    ff.user_id,
    actor_uuid,
    notification_type,
    'event',
    NEW.event_id,
    notification_message,
    jsonb_build_object('event_id', NEW.event_id, 'is_festival', true)
  FROM public.festival_follows ff
  JOIN public.events source ON source.id = ff.event_id
  LEFT JOIN public.notification_preferences np ON np.user_id = ff.user_id
  WHERE source.is_published = true
    AND source.deleted_at IS NULL
    AND ff.user_id <> actor_uuid
    AND COALESCE(np.event_reminders, true)
    AND (
      (festival_event.organization_id IS NOT NULL AND source.organization_id = festival_event.organization_id)
      OR (festival_event.organization_id IS NULL AND source.organization_id IS NULL AND source.user_id = festival_event.user_id)
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = ff.user_id
        AND n.target_type = 'event'
        AND n.target_id = NEW.event_id
        AND n.type IN ('event_updated', 'festival_update')
        AND n.created_at > now() - interval '1 minute'
    );
  RETURN NEW;
END;
$$;
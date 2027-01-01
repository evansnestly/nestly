CREATE OR REPLACE FUNCTION public.guard_property_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF NOT public.has_role(auth.uid(),'admin') THEN IF TG_OP='UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN RAISE EXCEPTION 'Listing ownership cannot be changed'; END IF; NEW.moderation_status:='approved'; NEW.is_published:=true; NEW.is_demo:=false; END IF; RETURN NEW; END $function$;

UPDATE public.properties SET moderation_status = 'approved', is_published = true
WHERE moderation_status = 'pending' AND NOT is_demo;
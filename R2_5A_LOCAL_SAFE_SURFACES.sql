-- R2_5A LOCAL ONLY. No production execution.
-- Safe profile and derived presence surfaces for the throwaway harness.
CREATE OR REPLACE FUNCTION public.r25_safe_profile_read(viewer_id uuid, target_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text, age_range text, city text, bio text, interests text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT p.id,p.username,p.display_name,p.avatar_url,p.pronouns,p.age_range,p.city,p.bio,p.interests
  FROM public.profiles p
  WHERE p.id = COALESCE(target_id,p.id)
    AND p.is_active = true AND (p.id = viewer_id OR p.profile_visible = true)
    AND (p.id = viewer_id OR NOT EXISTS (SELECT 1 FROM public.blocks b WHERE (b.blocker_id=viewer_id AND b.blocked_id=p.id) OR (b.blocker_id=p.id AND b.blocked_id=viewer_id)));
$$;
CREATE OR REPLACE FUNCTION public.r25_safe_presence_read(viewer_id uuid)
RETURNS TABLE(user_id uuid, presence_state text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT rp.user_id, CASE WHEN rp.last_seen_at >= now()-interval '5 minutes' THEN 'ACTIVE_NOW' WHEN rp.last_seen_at >= now()-interval '15 minutes' THEN 'ACTIVE_RECENTLY' ELSE 'NO_STATUS' END
  FROM public.room_presence rp JOIN public.profiles p ON p.id=rp.user_id
  WHERE rp.user_id <> viewer_id AND p.is_active=true AND p.profile_visible=true
    AND NOT EXISTS (SELECT 1 FROM public.blocks b WHERE (b.blocker_id=viewer_id AND b.blocked_id=rp.user_id) OR (b.blocker_id=rp.user_id AND b.blocked_id=viewer_id));
$$;


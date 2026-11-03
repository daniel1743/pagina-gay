-- R2_5_STAGE_B2 LOCAL ONLY. Never execute in production.
-- Safe list/search/pagination gateway. Uses auth.uid() as the trusted viewer.
CREATE OR REPLACE FUNCTION public.r25_safe_profile_list(
  viewer_id uuid,
  search_text text DEFAULT NULL,
  city_filter text DEFAULT NULL,
  after_username text DEFAULT NULL,
  after_id uuid DEFAULT NULL,
  page_size integer DEFAULT 25
)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text,
              age_range text, city text, bio text, interests text[])
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT p.id, p.username, p.display_name, p.avatar_url, p.pronouns,
         p.age_range, p.city, p.bio, p.interests
  FROM public.profiles p
  WHERE auth.uid() = viewer_id
    AND p.is_active = true
    AND p.profile_visible = true
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = p.id)
         OR (b.blocker_id = p.id AND b.blocked_id = viewer_id)
    )
    AND (search_text IS NULL OR search_text = '' OR
         p.username ILIKE '%' || left(search_text, 80) || '%' OR
         p.display_name ILIKE '%' || left(search_text, 80) || '%' OR
         p.bio ILIKE '%' || left(search_text, 200) || '%')
    AND (city_filter IS NULL OR city_filter = '' OR p.city ILIKE left(city_filter, 80))
    AND (after_username IS NULL OR (lower(p.username), p.id) > (lower(after_username), after_id))
  ORDER BY lower(p.username), p.id
  LIMIT greatest(1, least(coalesce(page_size, 25), 100));
$function$;

REVOKE ALL ON FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer) TO authenticated, service_role;

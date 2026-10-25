-- CHACTIVO V2 — R2_5 STAGE B4
-- LOCAL / ISOLATED IMPLEMENTATION ONLY. NEVER EXECUTE IN PRODUCTION.
--
-- Server-side replacement for the browser algorithm in
-- `fetchSupabaseTopParticipants` (src/services/topParticipantsService.js).
--
-- Preserved ranking semantics (owner-approved):
--   inclusion : room_presence.is_online = true
--               AND room_presence.last_seen_at >= now() - interval '2 minutes'
--               AND profiles.profile_visible = true
--               AND profiles.is_guest = false
--   count     : non-deleted messages in the room in the last 30 minutes
--   score     : messages_count (activity_score === messages_count)
--   ordering  : activity_score DESC, messages_count DESC, username ASC
--
-- New, owner-approved privacy filters:
--   * viewer_id must be the authenticated viewer (auth.uid())
--   * bilateral block exclusion
--
-- Forbidden browser output (never present in RETURNS TABLE):
--   last_seen_at, raw is_online, raw room_presence columns, in_private_with,
--   comuna, any exact presence timestamp.
--
-- presence_state is derived server-side. Because inclusion itself requires the
-- two-minute active window, every returned row is 'ACTIVE_NOW'; the column is
-- part of the approved output contract and keeps the adapter stable for R7.

CREATE OR REPLACE FUNCTION public.r25_safe_top_participants(
  viewer_id uuid,
  room_id text DEFAULT 'principal',
  result_limit integer DEFAULT 6
)
RETURNS TABLE(
  id uuid,
  username text,
  avatar_url text,
  city text,
  messages_count integer,
  activity_score integer,
  presence_state text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  WITH scoped AS (
    SELECT left(coalesce(room_id, 'principal'), 80) AS room_key,
           greatest(1, least(coalesce(result_limit, 6), 20)) AS row_limit
  ),
  counts AS (
    SELECT m.author_id AS user_id, count(*)::integer AS messages_count
    FROM public.messages m
    CROSS JOIN scoped s
    WHERE m.room_id = s.room_key
      AND m.deleted_at IS NULL
      AND m.created_at >= now() - interval '30 minutes'
    GROUP BY m.author_id
  ),
  active AS (
    SELECT DISTINCT rp.user_id
    FROM public.room_presence rp
    CROSS JOIN scoped s
    WHERE rp.room_id = s.room_key
      AND rp.is_online = true
      AND rp.last_seen_at >= now() - interval '2 minutes'
  )
  SELECT p.id,
         p.username,
         p.avatar_url,
         p.city,
         coalesce(c.messages_count, 0)::integer AS messages_count,
         coalesce(c.messages_count, 0)::integer AS activity_score,
         'ACTIVE_NOW'::text AS presence_state
  FROM active a
  JOIN public.profiles p ON p.id = a.user_id
  LEFT JOIN counts c ON c.user_id = a.user_id
  CROSS JOIN scoped s
  WHERE viewer_id IS NOT NULL
    AND viewer_id = auth.uid()
    AND p.profile_visible = true
    AND p.is_guest = false
    AND NOT EXISTS (
      SELECT 1
      FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = p.id)
         OR (b.blocker_id = p.id AND b.blocked_id = viewer_id)
    )
  ORDER BY coalesce(c.messages_count, 0) DESC,
           lower(p.username) ASC,
           p.id ASC
  LIMIT (SELECT row_limit FROM scoped);
$function$;

REVOKE ALL ON FUNCTION public.r25_safe_top_participants(uuid, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.r25_safe_top_participants(uuid, text, integer) TO authenticated, service_role;

-- DRAFT ONLY — NOT APPLIED. Applying this is a Supabase mutation and is outside the
-- current authorization. Use it only when strict cross-instance rate limiting is approved.
--
-- Server-side rate limiting state for the ai-moderate Edge Function.
-- Access is restricted to service_role (Edge Function runtime); no client policies.

create table if not exists public.ai_moderation_rate_limits (
  user_id uuid not null,
  window_start timestamptz not null,
  window_kind text not null check (window_kind in ('minute', 'day')),
  hits integer not null default 0,
  primary key (user_id, window_kind, window_start)
);

alter table public.ai_moderation_rate_limits enable row level security;
revoke all on public.ai_moderation_rate_limits from public, anon, authenticated;
grant select, insert, update on public.ai_moderation_rate_limits to service_role;

create or replace function public.consume_ai_rate_limit(
  p_user_id uuid,
  p_per_minute integer default 20,
  p_per_day integer default 300
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_minute timestamptz := date_trunc('minute', now());
  v_day timestamptz := date_trunc('day', now());
  v_min_hits integer;
  v_day_hits integer;
begin
  insert into public.ai_moderation_rate_limits (user_id, window_start, window_kind, hits)
  values (p_user_id, v_minute, 'minute', 1)
  on conflict (user_id, window_kind, window_start)
  do update set hits = public.ai_moderation_rate_limits.hits + 1
  returning hits into v_min_hits;

  insert into public.ai_moderation_rate_limits (user_id, window_start, window_kind, hits)
  values (p_user_id, v_day, 'day', 1)
  on conflict (user_id, window_kind, window_start)
  do update set hits = public.ai_moderation_rate_limits.hits + 1
  returning hits into v_day_hits;

  if v_min_hits > p_per_minute then
    return query select false, greatest(1, 60 - extract(second from now())::integer);
    return;
  end if;
  if v_day_hits > p_per_day then
    return query select false, 3600;
    return;
  end if;
  return query select true, 0;
end;
$$;

revoke all on function public.consume_ai_rate_limit(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_rate_limit(uuid, integer, integer) to service_role;

-- Retention: prune old windows (schedule separately, not part of this draft)
-- delete from public.ai_moderation_rate_limits where window_start < now() - interval '2 days';

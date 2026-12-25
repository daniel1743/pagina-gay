-- ============================================================================
-- MIGRACIÓN SQL MÍNIMA CANDIDATA (NO APLICADA) · R34 · SUSCRIPCIONES WEB PUSH
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================
-- Nota de privacidad:
--   - Protege `endpoint`, `p256dh` y `auth` bajo RLS estricta (`user_id = auth.uid()`).
--   - Los payloads push en pantalla bloqueada NUNCA deben exponer contenido
--     íntimo ni texto crudo de mensajes (solo aviso genérico de actividad).
-- ============================================================================

begin;

do $preflight$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'ABORT_PRECHECK: public.profiles does not exist';
  end if;
  if to_regclass('public.push_subscriptions') is not null then
    raise exception 'ABORT_PRECHECK: public.push_subscriptions already exists; inspect drift';
  end if;
end $preflight$;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null check (char_length(endpoint) between 16 and 2048),
  p256dh text not null check (char_length(p256dh) between 16 and 512),
  auth text not null check (char_length(auth) between 8 and 256),
  platform text not null default 'web' check (platform in ('web', 'android_pwa', 'ios_pwa')),
  device_label text check (device_label is null or char_length(device_label) <= 120),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_subscriptions_user_endpoint_uniq unique (user_id, endpoint)
);

create index push_subscriptions_user_active_idx
  on public.push_subscriptions (user_id, revoked_at)
  where revoked_at is null;

alter table public.push_subscriptions enable row level security;

revoke all on table public.push_subscriptions from public, anon;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant all on table public.push_subscriptions to service_role;

create policy "push_subscriptions_select_own"
  on public.push_subscriptions
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "push_subscriptions_insert_own"
  on public.push_subscriptions
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "push_subscriptions_update_own"
  on public.push_subscriptions
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "push_subscriptions_delete_own"
  on public.push_subscriptions
  for delete
  to authenticated
  using (user_id = auth.uid());

commit;

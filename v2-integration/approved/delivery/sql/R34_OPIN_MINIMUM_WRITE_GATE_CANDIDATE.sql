-- ============================================================================
-- MIGRACIÓN SQL DEFINITIVA CANDIDATA (NO APLICADA) · GAP-020 · OPIN MÍNIMO
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- Patrón de referencia: Codex `a3a5ef21` (`moderated_message_insert`)
-- ============================================================================
-- PRERREQUISITOS:
--   1. Ejecutar `R34_OPIN_PREFLIGHT_READONLY.sql` y verificar columnas de `opin_posts`.
--   2. Tener aplicado `R34_MODERATION_WRITE_GATE.sql` (`message_moderation_locks`).
--   3. Contar con autorización explícita de Daniel Falcón.
-- ============================================================================

begin;

-- ── 1. Guardas de preflight (aborta ante drift o ausencia de tablas base) ────
do $preflight$
begin
  if to_regclass('public.opin_posts') is null then
    raise exception 'ABORT_PRECHECK: public.opin_posts does not exist';
  end if;
  if to_regclass('public.blocks') is null then
    raise exception 'ABORT_PRECHECK: public.blocks does not exist';
  end if;
  if to_regclass('public.message_moderation_locks') is null then
    raise exception 'ABORT_PRECHECK: public.message_moderation_locks missing (apply R34_MODERATION_WRITE_GATE.sql first)';
  end if;
  if to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null then
    raise exception 'ABORT_PRECHECK: public.moderated_opin_insert already exists; inspect drift';
  end if;
end $preflight$;

-- ── 2. Función atómica: valida lease vigente + idempotencia + INSERT ─────────
create function public.moderated_opin_insert(
  p_lock_key text,
  p_owner_token uuid,
  p_post_id uuid,
  p_author_id uuid,
  p_content text
) returns setof public.opin_posts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lock public.message_moderation_locks%rowtype;
  v_existing public.opin_posts%rowtype;
  v_row public.opin_posts%rowtype;
begin
  if p_lock_key is null or p_owner_token is null or p_post_id is null
     or p_author_id is null or p_content is null
     or char_length(p_content) not between 1 and 1000 then
    raise exception 'INVALID_OPIN_INPUT' using errcode = '22023';
  end if;

  if p_lock_key <> 'opin:' || p_author_id::text then
    raise exception 'LOCK_KEY_MISMATCH' using errcode = '42501';
  end if;

  -- Bloqueo de fila en la misma transacción: impide inserción con lease vencido o reemplazado
  select * into v_lock
  from public.message_moderation_locks
  where lock_key = p_lock_key
  for update;

  if not found or v_lock.owner_token <> p_owner_token
     or v_lock.expires_at <= clock_timestamp() then
    raise exception 'LOCK_NOT_OWNED_OR_EXPIRED' using errcode = '55P03';
  end if;

  -- Idempotencia por p_post_id: mismo autor + mismo contenido devuelve fila existente
  select * into v_existing from public.opin_posts where id = p_post_id;
  if found then
    if v_existing.author_id = p_author_id and v_existing.content = p_content then
      return next v_existing;
      return;
    end if;
    raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
  end if;

  insert into public.opin_posts (
    id, author_id, content, status, is_active
  ) values (
    p_post_id, p_author_id, p_content, 'active', true
  ) returning * into v_row;

  return next v_row;
end;
$$;

revoke all on function public.moderated_opin_insert(text, uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.moderated_opin_insert(text, uuid, uuid, uuid, text) to service_role;

-- ── 3. Cerrar escrituras directas del navegador sobre public.opin_posts ──────
alter table public.opin_posts enable row level security;

drop policy if exists "opin_posts_insert_own" on public.opin_posts;
drop policy if exists "opin_posts_insert_authenticated" on public.opin_posts;
drop policy if exists "opin_posts_insert_author" on public.opin_posts;
drop policy if exists "opin_posts_update_author" on public.opin_posts;
revoke insert, update on table public.opin_posts from anon, authenticated;

-- ── 4. Lectura RLS para usuarios elegibles respetando bloqueos mutuos ────────
drop policy if exists "opin_posts_select_active_unblocked" on public.opin_posts;
drop policy if exists "opin_posts_select_active" on public.opin_posts;
create policy "opin_posts_select_active_unblocked"
  on public.opin_posts
  for select
  to authenticated
  using (
    public.is_eligible(auth.uid())
    and deleted_at is null
    and (
      is_historical = true
      or (
        is_active = true
        and status in ('active', 'buscando', 'hablando', 'quiero_mas')
      )
    )
    and not exists (
      select 1
      from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = opin_posts.author_id)
         or (b.blocker_id = opin_posts.author_id and b.blocked_id = auth.uid())
    )
  );

commit;

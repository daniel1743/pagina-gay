-- ============================================================================
-- ROLLBACK GUARDADO (NO APLICADO) · GAP-020 · OPIN MÍNIMO
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================
-- Revierte los objetos creados por `R34_OPIN_MINIMUM_WRITE_GATE_CANDIDATE.sql`
-- sin borrar datos ni alterar publicaciones históricas en `public.opin_posts`.
-- ============================================================================

begin;

drop policy if exists "opin_posts_select_active_unblocked" on public.opin_posts;

create policy "opin_posts_select_active"
  on public.opin_posts
  for select
  to authenticated
  using (
    public.is_eligible(auth.uid())
    and deleted_at is null
    and (is_historical = true or is_active = true)
  );

drop function if exists public.moderated_opin_insert(text, uuid, uuid, uuid, text);

-- Nota: No se restaura INSERT directo para `authenticated` en el rollback por
-- seguridad (mantener fail-closed). Si se requiriera temporalmente, debe ser
-- aprobado explícitamente por Daniel Falcón.

commit;

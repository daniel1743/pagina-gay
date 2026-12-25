-- ============================================================================
-- ROLLBACK — V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1
--
-- Revierte SÓLO el artefacto de base de datos de este gate: el trigger de alta
-- automática de perfil. No borra usuarios, perfiles, recibos de onboarding ni
-- fotos: esos datos son de las personas y nunca se destruyen en un rollback.
--
-- La función se conserva por compatibilidad; el trigger se elimina.
-- El endpoint `POST /api/profile/bootstrap` sigue disponible como red de
-- seguridad idempotente si se revierte este trigger.
-- ============================================================================

begin;

drop trigger if exists on_auth_user_created_profile on auth.users;

-- Postcondición: ya no hay trigger instalado.
do $$
begin
  if exists (
    select 1
      from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'auth'
       and c.relname = 'users'
       and t.tgname = 'on_auth_user_created_profile'
  ) then
    raise exception 'ROLLBACK: el trigger sigue instalado';
  end if;
end $$;

commit;

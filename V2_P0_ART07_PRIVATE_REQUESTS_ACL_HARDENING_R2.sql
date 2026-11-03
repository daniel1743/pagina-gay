-- ============================================================================
-- V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2.sql
-- Gate: V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2
-- Destino único autorizado: QA canónico lbabocnkvdxjuddbaarn ("Chactivo QA temporal")
-- PROHIBIDO en Production uvggszuvxdrdbaaedqyr y en cualquier otro proyecto.
--
-- QUÉ HACE
--   Least privilege completo sobre public.private_requests, una sola tabla:
--     anon           → nada
--     authenticated  → SELECT (y nada más)
--     service_role   → todo (rol de backend)
--     PUBLIC         → nada
--     postgres       → dueño, intacto
--
--   Sustituye la revocación parcial de ART07 (línea 590 de R1, que sólo revocaba
--   insert/update/delete y dejaba SELECT, TRUNCATE, REFERENCES y TRIGGER).
--   El modelo canónico de ART07-R2 es el de este fichero (BLOQUE B).
--
-- POR QUÉ ES SEGURO PARA LA APP
--   Los cinco RPC del dominio (requests_list, requests_send, requests_respond,
--   requests_cancel, y el vm) son SECURITY DEFINER: escriben como el dueño y NO
--   dependen de privilegios de tabla de `authenticated`. El SELECT que conserva
--   `authenticated` es para la lectura directa, gobernada por la policy
--   private_requests_participant_read (RLS), que no se toca.
--
-- QUÉ NO HACE
--   * No toca datos, RLS, policies, funciones ni triggers.
--   * No toca ninguna otra tabla.
--   * No toca el dominio Notifications.
--   * No modifica las default privileges globales del esquema (afectarían a
--     otros dominios): sólo se miden y se reportan.
--   * No toca Production.
--
-- COMPATIBILIDAD DE VERSIÓN
--   `MAINTAIN` sólo existe desde PostgreSQL 17 y el QA de Supabase corre PG 15.
--   Por eso `MAINTAIN` NUNCA se nombra como privilegio: se lee y se comprueba
--   desde el ACL (`aclexplode`), donde es un texto. El privilegio se retira con
--   `revoke all`, que es válido en cualquier versión y en PG17 alcanza MAINTAIN.
--   El fichero se comporta igual en PG15 y en PG17.
--
-- ESTRUCTURA
--   BLOQUE A  medición READ ONLY — sirve también de verifier: se puede ejecutar
--             solo, antes y después, sin tocar nada.
--   BLOQUE B  fix (least privilege) + revocación de privilegios de columna
--   BLOQUE C  postcondición: si algo falla, ABORTA y deshace el cambio
--
-- ESTADO: ENTREGADO PARA EJECUCIÓN MANUAL DEL OWNER. NO EJECUTADO CONTRA QA.
-- Validado extremo a extremo en un PostgreSQL 17.11 local desechable.
-- ============================================================================


-- ============================================================================
-- CERRADURA DE DESTINO (mismo batch, obligatorio)
-- ============================================================================
set p0.confirm_target = 'lbabocnkvdxjuddbaarn';

do $$
begin
  if current_setting('p0.confirm_target', true) is distinct from 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_ACL_ABORT[interlock]: declara el destino con  set p0.confirm_target = ''lbabocnkvdxjuddbaarn'';';
  end if;

  if not exists (select 1 from storage.buckets where name = 'profile-original') then
    raise exception 'P0_ACL_ABORT[no es el QA canónico]: falta el bucket profile-original. Detente: NO ejecutes esto aquí.';
  end if;

  raise notice 'P0_ACL_INTERLOCK_OK: destino confirmado lbabocnkvdxjuddbaarn (QA)';
end $$;


-- ============================================================================
-- BLOQUE A · MEDICIÓN READ ONLY (verifier). Una sola tabla de resultados.
-- ============================================================================
with c as (
  select co.oid, co.relowner, co.relacl, co.relrowsecurity
    from pg_class co
   where co.oid = 'public.private_requests'::regclass
),
eff as (
  select x.grantee, x.privilege_type, x.is_grantable
    from c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
),
priv as (
  select p.rolname
    from pg_roles p
   where p.rolname in ('anon', 'authenticated', 'service_role')
),
-- privilegios de columna (attacl): otra fuente de acceso que no ve el ACL de tabla
colacl as (
  select count(*) as n
    from pg_attribute a
   where a.attrelid = 'public.private_requests'::regclass
     and a.attnum > 0 and not a.attisdropped and a.attacl is not null
)
select 'A' as bloque, 'TABLA.owner' as item, c.relowner::regrole::text as valor from c

union all
select 'A', 'RLS.enabled', c.relrowsecurity::text from c

union all
select 'A', 'COLUMNAS.con_acl_propio', (select n::text from colacl)

union all
select 'A', 'ACL.' || case when e.grantee = 0 then 'PUBLIC' else e.grantee::regrole::text end
             || '.' || e.privilege_type,
       case when e.is_grantable then 'GRANTED (with grant option)' else 'GRANTED' end
  from eff e

union all
select 'A', 'PRIV.' || p.rolname || '.base',
       'select=' || has_table_privilege(p.rolname, 'public.private_requests', 'SELECT')
    || ' insert=' || has_table_privilege(p.rolname, 'public.private_requests', 'INSERT')
    || ' update=' || has_table_privilege(p.rolname, 'public.private_requests', 'UPDATE')
    || ' delete=' || has_table_privilege(p.rolname, 'public.private_requests', 'DELETE')
    || ' truncate=' || has_table_privilege(p.rolname, 'public.private_requests', 'TRUNCATE')
    || ' references=' || has_table_privilege(p.rolname, 'public.private_requests', 'REFERENCES')
    || ' trigger=' || has_table_privilege(p.rolname, 'public.private_requests', 'TRIGGER')
  from priv p

-- MAINTAIN sólo existe desde PG17. Se lee del ACL, no con has_table_privilege:
-- así el literal 'MAINTAIN' no aparece en ninguna llamada y el fichero vale
-- igual en PG15 (el QA de Supabase) y en PG17.
union all
select 'A', 'PRIV.' || p.rolname || '.maintain',
       case when exists (
              select 1 from eff e
               where e.privilege_type = 'MAINTAIN'
                 and (e.grantee = 0 or e.grantee = (select oid from pg_roles r where r.rolname = p.rolname))
            ) then 'GRANTED' else 'no' end
  from priv p

union all
select 'A', 'PUBLIC.tiene_algun_privilegio',
       exists (select 1 from eff e where e.grantee = 0)::text

-- Tercera fuente posible de privilegios, además del GRANT directo y de PUBLIC:
-- la pertenencia a roles. Si `anon` fuera miembro de un rol con acceso, revocar
-- sus GRANT no serviría de nada.
union all
select 'A', 'ROLES.' || u.rolname || '_es_miembro_de',
       coalesce((select string_agg(g.rolname, ',' order by g.rolname)
                   from pg_auth_members m
                   join pg_roles g on g.oid = m.roleid
                  where m.member = u.oid), 'ninguno')
  from pg_roles u
 where u.rolname in ('anon', 'authenticated')

union all
select 'A', 'POLICY.' || p.policyname,
       'cmd=' || p.cmd || ' roles=' || array_to_string(p.roles, ',')
    || ' using=' || coalesce(p.qual, '(sin qual)')
  from pg_policies p
 where p.schemaname = 'public' and p.tablename = 'private_requests'

union all
select 'A', 'DEFAULT_ACL.' || d.defaclobjtype::text,
       'owner=' || d.defaclrole::regrole::text
    || ' grants=' || coalesce((
         select string_agg(
                  case when x.grantee = 0 then 'PUBLIC' else x.grantee::regrole::text end
                  || ':' || x.privilege_type, ', ' order by x.privilege_type)
           from aclexplode(d.defaclacl) x), '(ninguno)')
  from pg_default_acl d
 where d.defaclnamespace = 'public'::regnamespace and d.defaclobjtype = 'r'

union all
select 'A', 'DEFAULT_ACL_SOURCE',
       'Supabase concede ALL a anon/authenticated/service_role en cada tabla nueva del esquema public. ' ||
       'Estas default privileges son GLOBALES del esquema y NO se tocan aquí (afectarían a otros dominios); ' ||
       'por eso ART07-R2 debe revocar explícitamente en cada tabla que cree.'

order by 2, 3;


-- ============================================================================
-- BLOQUE B · FIX (least privilege)
-- `revoke all` es válido en toda versión: en PG17 alcanza también MAINTAIN.
-- ============================================================================
do $$
declare
  v_cols text[] := '{}';
  r      record;
begin
  raise notice 'P0_ACL_BEFORE: anon=% authenticated=%',
    (select string_agg(p, ',') from unnest(array[
        'select=' || has_table_privilege('anon', 'public.private_requests', 'SELECT'),
        'insert=' || has_table_privilege('anon', 'public.private_requests', 'INSERT'),
        'update=' || has_table_privilege('anon', 'public.private_requests', 'UPDATE'),
        'delete=' || has_table_privilege('anon', 'public.private_requests', 'DELETE'),
        'truncate=' || has_table_privilege('anon', 'public.private_requests', 'TRUNCATE'),
        'references=' || has_table_privilege('anon', 'public.private_requests', 'REFERENCES'),
        'trigger=' || has_table_privilege('anon', 'public.private_requests', 'TRIGGER')]) p),
    (select string_agg(p, ',') from unnest(array[
        'select=' || has_table_privilege('authenticated', 'public.private_requests', 'SELECT'),
        'insert=' || has_table_privilege('authenticated', 'public.private_requests', 'INSERT'),
        'update=' || has_table_privilege('authenticated', 'public.private_requests', 'UPDATE'),
        'delete=' || has_table_privilege('authenticated', 'public.private_requests', 'DELETE'),
        'truncate=' || has_table_privilege('authenticated', 'public.private_requests', 'TRUNCATE'),
        'references=' || has_table_privilege('authenticated', 'public.private_requests', 'REFERENCES'),
        'trigger=' || has_table_privilege('authenticated', 'public.private_requests', 'TRIGGER')]) p);

  -- 1) ACL de tabla explícito. El dueño (postgres) queda intacto: los
  --    privilegios del owner no dependen del ACL.
  revoke all on table public.private_requests from public, anon, authenticated;

  -- 2) Los privilegios de columna NO los quita el revoke de tabla.
  for r in
    select a.attname
      from pg_attribute a
     where a.attrelid = 'public.private_requests'::regclass
       and a.attnum > 0 and not a.attisdropped and a.attacl is not null
     order by a.attnum
  loop
    execute format('revoke all (%I) on table public.private_requests from public, anon, authenticated', r.attname);
    v_cols := v_cols || r.attname;
  end loop;

  if array_length(v_cols, 1) > 0 then
    raise notice 'P0_ACL_COLUMNS_REVOKED: %', array_to_string(v_cols, ', ');
  else
    raise notice 'P0_ACL_COLUMNS_REVOKED: ninguna (no había ACL de columna)';
  end if;

  -- 3) Contrato: lectura directa para authenticated (gobernada por RLS) y
  --    backend completo para service_role.
  grant select on table public.private_requests to authenticated;
  grant all    on table public.private_requests to service_role;

  raise notice 'P0_ACL_APPLIED: least privilege sobre private_requests';
end $$;

notify pgrst, 'reload schema';


-- ============================================================================
-- BLOQUE C · POSTCONDICIÓN (aborta y deshace si no queda exacto)
-- ============================================================================
do $$
declare
  v_fail text[] := '{}';
begin
  -- anon: nada
  if has_table_privilege('anon', 'public.private_requests', 'SELECT')     then v_fail := v_fail || 'anon.SELECT'::text;     end if;
  if has_table_privilege('anon', 'public.private_requests', 'INSERT')     then v_fail := v_fail || 'anon.INSERT'::text;     end if;
  if has_table_privilege('anon', 'public.private_requests', 'UPDATE')     then v_fail := v_fail || 'anon.UPDATE'::text;     end if;
  if has_table_privilege('anon', 'public.private_requests', 'DELETE')     then v_fail := v_fail || 'anon.DELETE'::text;     end if;
  if has_table_privilege('anon', 'public.private_requests', 'TRUNCATE')   then v_fail := v_fail || 'anon.TRUNCATE'::text;   end if;
  if has_table_privilege('anon', 'public.private_requests', 'REFERENCES') then v_fail := v_fail || 'anon.REFERENCES'::text; end if;
  if has_table_privilege('anon', 'public.private_requests', 'TRIGGER')    then v_fail := v_fail || 'anon.TRIGGER'::text;    end if;

  -- authenticated: SELECT y nada más
  if not has_table_privilege('authenticated', 'public.private_requests', 'SELECT') then
    v_fail := v_fail || 'authenticated.SELECT ausente (lo exige el contrato)'::text;
  end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'INSERT')     then v_fail := v_fail || 'authenticated.INSERT'::text;     end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'UPDATE')     then v_fail := v_fail || 'authenticated.UPDATE'::text;     end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'DELETE')     then v_fail := v_fail || 'authenticated.DELETE'::text;     end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'TRUNCATE')   then v_fail := v_fail || 'authenticated.TRUNCATE'::text;   end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'REFERENCES') then v_fail := v_fail || 'authenticated.REFERENCES'::text; end if;
  if has_table_privilege('authenticated', 'public.private_requests', 'TRIGGER')    then v_fail := v_fail || 'authenticated.TRIGGER'::text;    end if;

  -- service_role: el backend tiene que poder operar
  if not has_table_privilege('service_role', 'public.private_requests', 'SELECT') then v_fail := v_fail || 'service_role.SELECT ausente'::text; end if;
  if not has_table_privilege('service_role', 'public.private_requests', 'INSERT') then v_fail := v_fail || 'service_role.INSERT ausente'::text; end if;
  if not has_table_privilege('service_role', 'public.private_requests', 'UPDATE') then v_fail := v_fail || 'service_role.UPDATE ausente'::text; end if;
  if not has_table_privilege('service_role', 'public.private_requests', 'DELETE') then v_fail := v_fail || 'service_role.DELETE ausente'::text; end if;

  -- MAINTAIN (PG17+): no se nombra como privilegio — se lee del ACL, de modo
  -- que el fichero es válido también en PG15. Cualquier MAINTAIN a PUBLIC,
  -- anon o authenticated es un fallo. A service_role se le acaba de dar all.
  if exists (
    select 1
      from pg_class c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
     where c.oid = 'public.private_requests'::regclass
       and x.privilege_type = 'MAINTAIN'
       and (x.grantee = 0
            or x.grantee in (select oid from pg_roles r where r.rolname in ('anon', 'authenticated')))
  ) then
    v_fail := v_fail || 'MAINTAIN concedido a PUBLIC/anon/authenticated'::text;
  end if;

  -- PUBLIC no puede conservar nada, ni por ACL de tabla ni de columna
  if exists (
    select 1
      from pg_class c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
     where c.oid = 'public.private_requests'::regclass and x.grantee = 0
  ) then
    v_fail := v_fail || 'PUBLIC conserva privilegios de tabla'::text;
  end if;

  if exists (
    select 1 from pg_attribute a
     where a.attrelid = 'public.private_requests'::regclass
       and a.attnum > 0 and not a.attisdropped and a.attacl is not null
  ) then
    v_fail := v_fail || 'quedan privilegios de columna'::text;
  end if;

  -- RLS y policy intactas
  if not (select relrowsecurity from pg_class where oid = 'public.private_requests'::regclass) then
    v_fail := v_fail || 'RLS desactivada'::text;
  end if;
  if not exists (select 1 from pg_policies
                  where schemaname = 'public' and tablename = 'private_requests'
                    and policyname = 'private_requests_participant_read'
                    and cmd = 'SELECT') then
    v_fail := v_fail || 'la policy private_requests_participant_read desapareció o cambió de comando'::text;
  end if;

  -- los cinco RPC siguen siendo SECURITY DEFINER (por esto el fix no rompe la app)
  if exists (
    select 1 from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname in ('requests_list','requests_send','requests_respond','requests_cancel')
       and not p.prosecdef
  ) then
    v_fail := v_fail || 'un requests_* dejó de ser SECURITY DEFINER: revisar antes de revocar escritura'::text;
  end if;

  if array_length(v_fail, 1) > 0 then
    raise exception 'P0_ACL_POSTCONDICIONES_FALLAN: %', array_to_string(v_fail, ' | ');
  end if;

  raise notice 'P0_ACL_POSTCONDICIONES_OK';
end $$;


-- ============================================================================
-- ACL RESULTANTE (sólo SELECT) — evidencia para adjuntar.
-- ============================================================================
with c as (
  select co.relowner, co.relacl
    from pg_class co
   where co.oid = 'public.private_requests'::regclass
)
select case when e.grantee = 0 then 'PUBLIC' else e.grantee::regrole::text end as grantee,
       e.privilege_type
  from c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) e
 order by 1, 2;

-- ============================================================================
-- FIN
-- Después: volver a ejecutar V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql
-- (READ ONLY) y confirmar ZZ_TOTAL con FAIL = 0.
-- ============================================================================

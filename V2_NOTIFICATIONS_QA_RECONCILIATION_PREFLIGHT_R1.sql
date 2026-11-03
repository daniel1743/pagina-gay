-- =====================================================================
-- V2 · Notificaciones · PREFLIGHT de reconciliación de QA
-- ARTIFACT_ID = V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1_9C4E1D62
--
-- Modo: READ_ONLY / SINGLE_STATEMENT / NO DATA ROWS / NO MUTATION
--
--   QUERY A — secciones 1..11  →  ejecutar en QA          lbabocnkvdxjuddbaarn
--   QUERY B — secciones 90..99 →  ejecutar en Production  uvggszuvxdrdbaaedqyr
--
-- Cada bloque es UNA sola sentencia `select`. El SQL Editor de Supabase
-- ejecuta cada sentencia en su propia conexión del pooler: no hay estado
-- entre bloques. Pegar un bloque cada vez.
--
-- NINGUNA sentencia escribe. NINGUNA lee filas de tabla: todo sale del
-- catálogo (pg_class, pg_attribute, pg_constraint, pg_policies, pg_proc,
-- pg_roles). El único dato con forma de "fila" es `reltuples`, que es una
-- ESTADÍSTICA del planificador, no una lectura de datos: puede ser -1 si
-- la tabla nunca se ha analizado.
--
-- Sin resolución de nombres por cadena: nada de `'public.x'::regclass`,
-- `to_regclass`, `has_table_privilege` ni `information_schema`. Todo se
-- resuelve por OID desde el catálogo (la lección de los 42P01 de R1/R2/R5).
-- =====================================================================


-- #####################################################################
-- QUERY A · QA · 11 secciones · READ_ONLY · NO DATA ROWS
-- #####################################################################
with
nsp as (
  select oid from pg_namespace where nspname = 'public'
),
rel as (
  select c.oid, c.relname, c.relkind, c.relrowsecurity, c.reltuples, c.relacl, c.relowner
    from pg_class c
    join nsp on nsp.oid = c.relnamespace
   where c.relkind in ('r', 'p', 'v', 'm', 'f')
),
cols as (
  select r.relname, a.attname, a.attnum, a.attnotnull, a.attgenerated,
         format_type(a.atttypid, a.atttypmod) as typ
    from rel r
    join pg_attribute a on a.attrelid = r.oid
   where a.attnum > 0 and not a.attisdropped
),
con as (
  select c.oid, c.conname, c.contype, c.conrelid, c.confrelid, c.confdeltype,
         c.conkey, c.convalidated, pg_get_constraintdef(c.oid) as def
    from pg_constraint c
   where c.connamespace = (select oid from nsp)
),
pol as (
  select p.tablename, p.policyname, p.cmd,
         array_to_string(p.roles, ',') as roles, p.qual, p.with_check
    from pg_policies p
   where p.schemaname = 'public'
),
grant_rows as (
  select r.relname, coalesce(pr.rolname, 'PUBLIC') as grantee,
         a.privilege_type, a.is_grantable
    from rel r
    cross join lateral aclexplode(r.relacl) a
    left join pg_roles pr on pr.oid = a.grantee
   where r.relname in ('notifications', 'user_preferences', 'conversation_members')
     and a.grantee <> r.relowner
),
expected_cols(tbl, colname, o) as (
  values
    ('conversation_members', 'conversation_id', 1),
    ('conversation_members', 'user_id',         2),
    ('conversation_members', 'left_at',         3),
    ('user_preferences',     'user_id',         1),
    ('user_preferences',     'preferences',     2),
    ('user_preferences',     'updated_at',      3),
    ('private_messages',     'id',              1),
    ('private_messages',     'conversation_id', 2),
    ('private_messages',     'sender_id',       3),
    ('opin_posts',           'id',              1),
    ('opin_posts',           'author_id',       2),
    ('profiles',             'id',              1)
),
ready as (
  select
    exists (select 1 from rel where relname = 'conversation_members')
      as has_cm,
    exists (select 1 from cols where relname = 'conversation_members' and attname = 'conversation_id')
      as cm_conversation_id,
    exists (select 1 from cols where relname = 'conversation_members' and attname = 'user_id')
      as cm_user_id,
    exists (select 1 from cols where relname = 'conversation_members' and attname = 'left_at')
      as cm_left_at,
    exists (select 1 from rel where relname = 'private_messages')
      as has_pm,
    exists (select 1 from cols where relname = 'private_messages' and attname = 'conversation_id')
      as pm_conversation_id,
    exists (select 1 from cols where relname = 'private_messages' and attname = 'sender_id')
      as pm_sender_id,
    exists (select 1 from rel where relname = 'user_preferences')
      as has_up,
    exists (select 1 from cols where relname = 'user_preferences' and attname = 'preferences')
      as up_preferences,
    exists (select 1 from cols where relname = 'user_preferences' and attname = 'updated_at')
      as up_updated_at
)
select * from (

  -- -------------------------------------------------------------------
  -- 1. CONTEXTO
  -- -------------------------------------------------------------------
  select 1.0::numeric as ord, '1_CONTEXT' as section, 'database' as item,
         current_database() as value
  union all select 1.1, '1_CONTEXT', 'current_user', current_user
  union all select 1.2, '1_CONTEXT', 'server_version', current_setting('server_version')
  union all select 1.3, '1_CONTEXT', 'notifications_present',
         case when exists (select 1 from rel where relname = 'notifications') then 'PRESENT' else 'ABSENT' end
  union all select 1.4, '1_CONTEXT', 'notifications_shape',
         case
           when not exists (select 1 from rel where relname = 'notifications')
             then 'ABSENT'
           when exists (select 1 from cols where relname = 'notifications' and attname = 'body' and attgenerated = 's')
            and exists (select 1 from cols where relname = 'notifications' and attname = 'read')
             then 'PRODUCTION_SHAPE · normalizada + read + notification_type'
           when exists (select 1 from cols where relname = 'notifications' and attname = 'body' and attgenerated = 's')
             then 'NORMALIZED'
           else 'LEGACY_OR_OTHER'
         end
  union all select 1.5, '1_CONTEXT', 'warn_read_column',
         case when exists (select 1 from cols where relname = 'notifications' and attname = 'read')
              then 'PRESENT · si dice correr QA y aquí la hay, esta sesión NO es QA'
              else 'ABSENT' end
  union all select 1.6, '1_CONTEXT', 'warn_notification_type_column',
         case when exists (select 1 from cols where relname = 'notifications' and attname = 'notification_type')
              then 'PRESENT · si dice correr QA y aquí la hay, esta sesión NO es QA'
              else 'ABSENT' end
  union all select 1.7, '1_CONTEXT', 'notifications_row_estimate_pg_class',
         coalesce((select round(reltuples)::text from rel where relname = 'notifications'),
                  '(sin tabla · no aplica)')

  -- -------------------------------------------------------------------
  -- 2. PRESENCIA DE LAS SEIS TABLAS QUE DECIDEN TODO
  -- -------------------------------------------------------------------
  union all
  select round(2.0 + x.o / 10.0, 1), '2_PRESENCE', x.tbl,
         case
           when not exists (select 1 from rel where relname = x.tbl) then 'ABSENT'
           else 'PRESENT · relkind=' || (select relkind::text from rel where relname = x.tbl)
         end
    from (values (1, 'conversations'),
                 (2, 'conversation_members'),
                 (3, 'user_preferences'),
                 (4, 'profiles'),
                 (5, 'opin_posts'),
                 (6, 'private_messages')) as x(o, tbl)

  -- -------------------------------------------------------------------
  -- 3. conversation_members · COLUMNAS
  -- -------------------------------------------------------------------
  union all
  select round(3.0 + e.o / 100.0, 2),
         '3_CONVERSATION_MEMBERS', e.colname,
         case
           when not exists (select 1 from rel where relname = 'conversation_members')
             then 'TABLE_ABSENT'
           when not exists (select 1 from cols where relname = 'conversation_members' and attname = e.colname)
             then 'MISSING'
           else 'PRESENT · ' || (select typ from cols where relname = 'conversation_members' and attname = e.colname)
                || case when (select attnotnull from cols where relname = 'conversation_members' and attname = e.colname)
                        then ' · NOT NULL' else '' end
         end
    from expected_cols e
   where e.tbl = 'conversation_members'
  union all select 3.90, '3_CONVERSATION_MEMBERS', 'actual_columns',
         coalesce((select string_agg(attname || ' ' || typ
                                     || case when attnotnull then ' NOT NULL' else '' end,
                                     ' · ' order by attnum)
                     from cols where relname = 'conversation_members'),
                  '(tabla ausente)')
  union all select 3.91, '3_CONVERSATION_MEMBERS', 'notes',
         'el productor usa cm.user_id, cm.conversation_id y cm.left_at is null'

  -- -------------------------------------------------------------------
  -- 4. conversation_members · PK / FK / RLS / ACL
  -- -------------------------------------------------------------------
  union all
  select 4.0, '4_CONVERSATION_MEMBERS_KEYS', 'pk_or_unique',
         coalesce((select string_agg(c.conname || ': ' || c.def, ' | ' order by c.conname)
                     from con c join rel r on r.oid = c.conrelid
                    where r.relname = 'conversation_members' and c.contype in ('p', 'u')),
                  '(ninguna)')
  union all
  select 4.1, '4_CONVERSATION_MEMBERS_KEYS', 'fks',
         coalesce((select string_agg(c.conname || ': ' || c.def, ' | ' order by c.conname)
                     from con c join rel r on r.oid = c.conrelid
                    where r.relname = 'conversation_members' and c.contype = 'f'),
                  '(ninguna)')
  union all
  select 4.2, '4_CONVERSATION_MEMBERS_KEYS', 'rls',
         coalesce((select case when relrowsecurity then 'ENABLED' else 'DISABLED' end
                     from rel where relname = 'conversation_members'),
                  '(tabla ausente)')
  union all
  select 4.3, '4_CONVERSATION_MEMBERS_KEYS', 'table_acl',
         coalesce((select case when relacl is null
                               then 'NULL · sólo el owner (defecto de tabla)'
                               else array_to_string(relacl, ' | ') end
                     from rel where relname = 'conversation_members'),
                  '(tabla ausente)')

  -- -------------------------------------------------------------------
  -- 5. user_preferences · COLUMNAS
  -- -------------------------------------------------------------------
  union all
  select round(5.0 + e.o / 100.0, 2),
         '5_USER_PREFERENCES', e.colname,
         case
           when not exists (select 1 from rel where relname = 'user_preferences')
             then 'TABLE_ABSENT'
           when not exists (select 1 from cols where relname = 'user_preferences' and attname = e.colname)
             then 'MISSING'
           else 'PRESENT · ' || (select typ from cols where relname = 'user_preferences' and attname = e.colname)
                || case when (select attnotnull from cols where relname = 'user_preferences' and attname = e.colname)
                        then ' · NOT NULL' else '' end
         end
    from expected_cols e
   where e.tbl = 'user_preferences'
  union all select 5.90, '5_USER_PREFERENCES', 'actual_columns',
         coalesce((select string_agg(attname || ' ' || typ
                                     || case when attnotnull then ' NOT NULL' else '' end,
                                     ' · ' order by attnum)
                     from cols where relname = 'user_preferences'),
                  '(tabla ausente)')
  union all select 5.91, '5_USER_PREFERENCES', 'notes',
         'la normalización necesita preferences (jsonb) y updated_at (timestamptz); sin ambas, §6 NO se crea y R6 da 4 FAIL en 9_PREFERENCES'

  -- -------------------------------------------------------------------
  -- 6. user_preferences · PK / FK / RLS / POLICIES / GRANTS
  -- -------------------------------------------------------------------
  union all
  select 6.0, '6_USER_PREFERENCES_KEYS', 'pk_or_unique',
         coalesce((select string_agg(c.conname || ': ' || c.def, ' | ' order by c.conname)
                     from con c join rel r on r.oid = c.conrelid
                    where r.relname = 'user_preferences' and c.contype in ('p', 'u')),
                  '(ninguna)')
  union all
  select 6.1, '6_USER_PREFERENCES_KEYS', 'fks',
         coalesce((select string_agg(c.conname || ': ' || c.def, ' | ' order by c.conname)
                     from con c join rel r on r.oid = c.conrelid
                    where r.relname = 'user_preferences' and c.contype = 'f'),
                  '(ninguna)')
  union all
  select 6.2, '6_USER_PREFERENCES_KEYS', 'rls',
         coalesce((select case when relrowsecurity then 'ENABLED' else 'DISABLED' end
                     from rel where relname = 'user_preferences'),
                  '(tabla ausente)')
  union all
  select round(6.3 + row_number() over (order by pol.policyname) / 100.0, 2),
         '6_USER_PREFERENCES_KEYS', 'policy · ' || coalesce(pol.policyname, '?'),
         'cmd=' || pol.cmd || ' · roles=' || pol.roles
         || ' · using=' || coalesce(pol.qual, '-')
    from pol
   where pol.tablename = 'user_preferences'
  union all
  select 6.50, '6_USER_PREFERENCES_KEYS', 'policy_count',
         (select count(*)::text from pol where pol.tablename = 'user_preferences')
  union all
  select 6.59, '6_USER_PREFERENCES_KEYS', 'owner_grants_omitted',
         'el owner de la tabla conserva todos los privilegios; no se enumeran (ver table_acl_raw)'
  union all
  select round(6.6 + row_number() over (order by g.grantee, g.privilege_type) / 100.0, 2),
         '6_USER_PREFERENCES_KEYS', 'grant · ' || g.grantee,
         g.privilege_type || case when g.is_grantable then ' (WITH GRANT OPTION)' else '' end
    from grant_rows g
   where g.relname = 'user_preferences'
  union all
  select 6.80, '6_USER_PREFERENCES_KEYS', 'table_acl_raw',
         coalesce((select case when relacl is null
                               then 'NULL · sólo el owner (defecto de tabla)'
                               else array_to_string(relacl, ' | ') end
                     from rel where relname = 'user_preferences'),
                  '(tabla ausente)')

  -- -------------------------------------------------------------------
  -- 7. private_messages · COLUMNAS QUE EL PRODUCTOR NECESITA
  -- -------------------------------------------------------------------
  union all
  select round(7.0 + e.o / 100.0, 2),
         '7_PRIVATE_MESSAGES', e.colname,
         case
           when not exists (select 1 from rel where relname = 'private_messages')
             then 'TABLE_ABSENT'
           when not exists (select 1 from cols where relname = 'private_messages' and attname = e.colname)
             then 'MISSING'
           else 'PRESENT · ' || (select typ from cols where relname = 'private_messages' and attname = e.colname)
         end
    from expected_cols e
   where e.tbl = 'private_messages'
  union all select 7.90, '7_PRIVATE_MESSAGES', 'actual_columns',
         coalesce((select string_agg(attname || ' ' || typ, ' · ' order by attnum)
                     from cols where relname = 'private_messages'),
                  '(tabla ausente)')

  -- -------------------------------------------------------------------
  -- 8. opin_posts · COLUMNAS QUE LOS PRODUCTORES OPIN NECESITAN
  -- -------------------------------------------------------------------
  union all
  select round(8.0 + e.o / 100.0, 2),
         '8_OPIN_POSTS', e.colname,
         case
           when not exists (select 1 from rel where relname = 'opin_posts')
             then 'TABLE_ABSENT'
           when not exists (select 1 from cols where relname = 'opin_posts' and attname = e.colname)
             then 'MISSING'
           else 'PRESENT · ' || (select typ from cols where relname = 'opin_posts' and attname = e.colname)
         end
    from expected_cols e
   where e.tbl = 'opin_posts'
  union all select 8.90, '8_OPIN_POSTS', 'actual_columns',
         coalesce((select string_agg(attname || ' ' || typ, ' · ' order by attnum)
                     from cols where relname = 'opin_posts'),
                  '(tabla ausente)')

  -- -------------------------------------------------------------------
  -- 9. profiles · ancla de identidad
  -- -------------------------------------------------------------------
  union all
  select 9.0, '9_PROFILES', 'id',
         case
           when not exists (select 1 from rel where relname = 'profiles') then 'TABLE_ABSENT'
           when not exists (select 1 from cols where relname = 'profiles' and attname = 'id') then 'MISSING'
           else 'PRESENT · ' || (select typ from cols where relname = 'profiles' and attname = 'id')
         end
  union all select 9.1, '9_PROFILES', 'column_count',
         (select count(*)::text from cols where relname = 'profiles')

  -- -------------------------------------------------------------------
  -- 10. CONVENCIÓN DE FK HACIA profiles · evidencia, no opinión
  --     Todas las FK de public.* que apuntan a profiles(id), con su
  --     ON DELETE real. Es el modelo vigente, medido.
  -- -------------------------------------------------------------------
  union all
  select 10.0, '10_FK_CONVENTION', 'fk_count_to_profiles',
         (select count(*)::text
            from con c
           where c.contype = 'f'
             and c.confrelid = (select oid from rel where relname = 'profiles'))
  union all
  select round(10.1 + row_number() over (order by r.relname, c.conname) / 1000.0, 3),
         '10_FK_CONVENTION',
         r.relname || '.' || c.conname,
         case c.confdeltype
           when 'a' then 'NO ACTION'
           when 'r' then 'RESTRICT'
           when 'c' then 'CASCADE'
           when 'n' then 'SET NULL'
           when 'd' then 'SET DEFAULT'
           else c.confdeltype::text
         end
         || case when c.convalidated then ' · VALIDATED' else ' · NOT VALID' end
         || ' · ' || c.def
    from con c
    join rel r on r.oid = c.conrelid
   where c.contype = 'f'
     and c.confrelid = (select oid from rel where relname = 'profiles')

  -- -------------------------------------------------------------------
  -- 11. VEREDICTO · lo que se puede predecir y lo que NO
  -- -------------------------------------------------------------------
  union all
  select 11.0, '11_VERDICT', 'private_message_producer',
         case
           when not (select has_pm from ready)      then 'BLOCKED · falta private_messages'
           when not (select pm_conversation_id from ready) then 'BLOCKED · falta private_messages.conversation_id'
           when not (select pm_sender_id from ready)       then 'BLOCKED · falta private_messages.sender_id'
           when not (select has_cm from ready)      then 'BLOCKED · falta conversation_members'
           when not (select cm_conversation_id from ready) then 'BLOCKED · falta conversation_members.conversation_id'
           when not (select cm_user_id from ready)         then 'BLOCKED · falta conversation_members.user_id'
           when not (select cm_left_at from ready)         then 'BLOCKED · falta conversation_members.left_at'
           else 'READY · trigger se adjunta y su cuerpo resuelve'
         end
  union all
  select 11.1, '11_VERDICT', 'preferences_functions',
         case
           when not (select has_up from ready)         then 'BLOCKED_NO_SUBSTRATE · falta user_preferences'
           when not (select up_preferences from ready) then 'BLOCKED_NO_SUBSTRATE · falta user_preferences.preferences'
           when not (select up_updated_at from ready)  then 'BLOCKED_NO_SUBSTRATE · falta user_preferences.updated_at'
           else 'READY · §6 creará las dos funciones'
         end
  union all
  select 11.2, '11_VERDICT', 'predicted_8_PRODUCERS_private_message',
         case when (select has_pm and pm_conversation_id and pm_sender_id and has_cm
                           and cm_conversation_id and cm_user_id and cm_left_at from ready)
              then 'PASS' else 'FAIL' end
  union all
  select 11.3, '11_VERDICT', 'predicted_9_PREFERENCES',
         case when (select has_up and up_preferences and up_updated_at from ready)
              then 'PASS · 5 de 5' else 'FAIL · 4 de 5' end
  union all
  select 11.4, '11_VERDICT', 'predicted_total_failures',
         case when (select has_pm and pm_conversation_id and pm_sender_id and has_cm
                           and cm_conversation_id and cm_user_id and cm_left_at
                           and has_up and up_preferences and up_updated_at from ready)
              then '0 · todo lo demás ya se midió en local (qa2)'
              when (select has_pm and pm_conversation_id and pm_sender_id and has_cm
                           and cm_conversation_id and cm_user_id and cm_left_at from ready)
              then '4 · sólo preferencias'
              when (select has_up and up_preferences and up_updated_at from ready)
              then '1 · sólo private_message'
              else '5 · private_message + preferencias'
         end
  union all
  select 11.5, '11_VERDICT', 'prediction_scope',
         'sólo private_message (8_PRODUCERS) y preferencias (9_PREFERENCES); el resto de las 72 comprobaciones no se predice aquí'
  union all
  select 11.6, '11_VERDICT', 'expected_blocked_sources',
         coalesce((select string_agg(x.tbl, ', ' order by x.tbl)
                     from (values ('opin_comments'), ('opin_reactions'), ('private_requests')) x(tbl)
                    where not exists (select 1 from rel where relname = x.tbl)),
                  '(ninguna · las tres existen)')
  union all
  select 11.7, '11_VERDICT', 'next_step',
         'si predicted_total_failures = 0 · pegar V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql y después R6'

) s
order by 1, 2, 3;


-- #####################################################################
-- QUERY B · PRODUCTION · funciones de notificaciones · READ_ONLY
-- #####################################################################
-- Separada a propósito: es otro proyecto y otra pregunta.
-- Compara las 13 funciones canónicas contra lo que hay en Production y
-- señala cualquier función presente que NO esté en la lista canónica.
--
-- definition_id = md5(prosrc). Identifica la DEFINICIÓN, no el objeto:
-- sirve para comparar dos entornos sin volcar el cuerpo. No se interpreta
-- aquí; se entrega al owner.
--
-- STATUS juzga presencia y firma (nombre + argumentos + tipo de retorno).
-- NO juzga igualdad de cuerpo: para eso haría falta el md5 canónico, que
-- no existe hasta que se genere desde el canónico.
with
nsp as (
  select oid from pg_namespace where nspname = 'public'
),
expected(canonical_function, signature) as (
  values
    ('notification_emit',                          'uuid,uuid,text,text,text,text,jsonb,text,uuid,text'),
    ('notifications_sync_read_state',              ''),
    ('notifications_writer_guard',                 ''),
    ('notifications_produce_private_message',      ''),
    ('notifications_produce_opin_comment',         ''),
    ('notifications_produce_opin_reaction',        ''),
    ('notifications_produce_private_request',      ''),
    ('notifications_produce_private_request_status',''),
    ('notifications_mark_read',                    'uuid'),
    ('notifications_mark_all_read',                ''),
    ('notifications_unread_count',                 ''),
    ('notification_preferences_get',               ''),
    ('notification_preferences_update',            'jsonb')
),
allf as (
  select p.proname,
         p.oid,
         regexp_replace(pg_get_function_identity_arguments(p.oid), '\s+', '', 'g') as sig,
         pg_get_function_identity_arguments(p.oid) as sig_pretty,
         pg_get_function_result(p.oid) as ret,
         p.prosecdef,
         md5(p.prosrc) as def_id
    from pg_proc p
    join nsp on nsp.oid = p.pronamespace
   where p.prokind = 'f'
     and p.proname like 'notification%'
),
found as (
  select distinct on (proname) * from allf order by proname, oid
),
dups as (
  select proname, count(*) as n from allf group by proname having count(*) > 1
)
select * from (
  select round(90 + row_number() over (order by e.canonical_function) / 1000.0, 3) as ord,
         e.canonical_function,
         case when f.proname is null then 'NO' else 'YES' end as production_present,
         case when f.proname is null
              then e.canonical_function || '(' || e.signature || ') · esperada, ausente'
              else f.proname || '(' || f.sig_pretty || ') · ' || f.ret
                   || case when f.prosecdef then ' [SECURITY DEFINER]' else ' [SECURITY INVOKER]' end
         end as signature,
         coalesce(f.def_id, '-') as definition_id,
         case
           when f.proname is null
             then 'ABSENT_IN_PRODUCTION'
           when f.sig = e.signature
             then 'PRESENT · SIGNATURE_MATCH'
           else 'PRESENT · SIGNATURE_DIFFERS'
         end as status
    from expected e
    left join found f on f.proname = e.canonical_function
  union all
  select 99.0,
         f.proname,
         'YES' as production_present,
         f.proname || '(' || f.sig_pretty || ') · ' || f.ret
           || case when f.prosecdef then ' [SECURITY DEFINER]' else ' [SECURITY INVOKER]' end,
         f.def_id,
         'PRESENT · NOT_IN_CANONICAL' as status
    from found f
   where not exists (select 1 from expected e where e.canonical_function = f.proname)
  union all
  select 98.0,
         d.proname,
         'YES' as production_present,
         'sobrecarga: ' || d.n || ' funciones con el mismo nombre',
         '-',
         'PRESENT · OVERLOAD_IN_PRODUCTION' as status
    from dups d
) s
order by 1, 2;

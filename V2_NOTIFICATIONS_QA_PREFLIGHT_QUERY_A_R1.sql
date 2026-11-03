-- =====================================================================
-- CHACTIVO · V2 · NOTIFICACIONES · PREFLIGHT · QUERY A
-- ARTIFACT_ID = V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1_4B7D2E19
-- =====================================================================
--
-- PROYECTO    : QA  —  Chactivo V2 QA
-- PROJECT REF : lbabocnkvdxjuddbaarn
-- DESTINO     : QA lbabocnkvdxjuddbaarn
-- MODO        : READ_ONLY / QA ONLY / NO DATA ROWS / NO MUTATION
--
-- QUÉ RESPONDE (11 secciones, una sola sentencia `select`):
--   1_CONTEXT                dónde estoy y qué forma tiene notifications
--   2_PRESENCE               ¿existen conversations, conversation_members,
--                            user_preferences, profiles, opin_posts,
--                            private_messages?
--   3_CONVERSATION_MEMBERS   columnas (conversation_id, user_id, left_at)
--   4_..._KEYS               PK/FK/rls/acl de conversation_members
--   5_USER_PREFERENCES       columnas (user_id, preferences, updated_at)
--   6_..._KEYS               PK/FK/rls/policies/grants de user_preferences
--   7_PRIVATE_MESSAGES       columnas que el productor necesita
--   8_OPIN_POSTS             columnas que los productores OPIN necesitan
--   9_PROFILES               ancla de identidad (id)
--  10_FK_CONVENTION          convención de FK hacia profiles(id), medida
--  11_VERDICT                READY / BLOCKED y fallos esperados de R6
--
-- ---------------------------------------------------------------------
-- AVISO: NO EJECUTAR EN PRODUCTION uvggszuvxdrdbaaedqyr
-- ---------------------------------------------------------------------
-- Aunque es de sólo lectura y por tanto incapaz de mutar nada, esta
-- consulta está calibrada contra un QA SIN sustrato: en Production
-- reportaría otra cosa y confundiría el diagnóstico. La consulta de
-- Production es QUERY B:
--     V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql
--
-- No hay detección de project ref dentro del SQL, y no se finge que la
-- haya: PostgreSQL no expone el ref del proyecto de forma fiable en el
-- SQL Editor. La comprobación es la lectura de 1_CONTEXT:
--     1.4 notifications_shape   debe ser ABSENT en QA
--     1.5 / 1.6 warn_read_column / warn_notification_type_column
--         deben ser ABSENT; si dicen PRESENT, esta sesión NO es QA
--     1.0 database + 1.1 current_user salen en la primera pantalla.
--
-- Contenido: NINGUNA escritura. NINGUNA lectura de filas de negocio.
-- Sólo catálogo: pg_class, pg_attribute, pg_namespace, pg_constraint,
-- pg_policies, pg_roles. Sin `::regclass`, sin to_regclass, sin
-- has_*_privilege, sin information_schema.
--
-- Procedencia: cuerpo extraído SIN CAMBIOS de
--   V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql
--   SHA-256 beb605f7561c10b3e4bdea00c44c4743c885a9d493652cde08e0e8ddeb757bf1
--   líneas 29-424 de ese archivo. Sólo la cabecera es nueva.
-- Validado en PostgreSQL 17.11 desechable en el gate anterior; este
-- archivo no se ha vuelto a ejecutar.
-- =====================================================================

-- ---------------------------------------------------------------------
-- QUERY A · QA lbabocnkvdxjuddbaarn · 11 secciones · READ_ONLY
-- ---------------------------------------------------------------------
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

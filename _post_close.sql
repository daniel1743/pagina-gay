-- ============================================================================
-- CH-01 A5.2 — CAPTURA READ-ONLY DEL MANIFIESTO DE ESTADO EXACTO
-- ============================================================================
-- PROPÓSITO
--   Capturar, ANTES de cualquier escritura de Step 2, la existencia y la
--   definición exacta de cada objeto que la migración de reconciliación
--   declara (delta A5.2). El rollback se genera desde este manifiesto y NUNCA
--   desde "el objeto existe después de migrar".
--
-- ESTADO
--   PREPARADO LOCALMENTE. NO EJECUTADO por el agente (execute_now = false).
--   Se ejecutará únicamente en el preflight autorizado de Step 2.
--
-- SEGURIDAD
--   * 100% SELECT (una sola sentencia `with ... select`). Sin
--     INSERT/UPDATE/DELETE/ALTER/CREATE/DROP/TRUNCATE/GRANT, sin `do $$`,
--     sin SQL dinámico.
--   * No devuelve PII: sólo catálogo (nombres, definiciones, ACL, flags RLS).
--   * Recomendado: sesión de sólo lectura (rol read-only o
--     `SET default_transaction_read_only = on;` en el cliente).
--     Este archivo NO cambia ningún ajuste de sesión.
--
-- CÓMO USAR
--   1) Ajustar `capture_phase` (primera CTE `params`):
--        'pre_step2'  → antes de aplicar la migración
--        'post_step2' → después del COMMIT y sin tráfico de producto nuevo
--   2) Ejecutar la sentencia completa y guardar el JSON:
--        supabase/preflight/captures/a52_<phase>.json
--   3) Generar el rollback (local, sin conexión):
--        node scripts/ch01-a52-rollback-plan.mjs \
--          --pre=...pre_step2.json --post=...post_step2.json --out=rollback.sql
--
--   `traffic` NO se puede derivar del catálogo: se rellena con evidencia de
--   producto (telemetría / audit log / WAL). Sus valores por defecto son
--   deliberadamente conservadores: con `evidence = 'UNSET'` el generador
--   RECHAZA cualquier operación destructiva y sólo emite forward-fix.
-- ============================================================================

with params as (
  select 'post_step2'::text                                   as capture_phase,
         'uvggszuvxdrdbaaedqyr'::text                        as project_ref,
         'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql'::text
                                                             as migration
),

-- A) pg_class — tablas del delta (existencia + replica identity)
delta_tables(schema_name, table_name) as (
  values ('public', 'private_message_receipts')
),

-- B) pg_attribute — columnas del delta (tipo / NOT NULL / default)
delta_columns(schema_name, table_name, column_name) as (
  values ('public', 'messages',             'client_id'),
         ('public', 'messages',             'deleted_at'),
         ('public', 'messages',             'edited_at'),
         ('public', 'messages',             'media_path'),
         ('public', 'messages',             'media_bucket'),
         ('public', 'messages',             'media_mime'),
         ('public', 'messages',             'media_size'),
         ('public', 'profiles',             'is_premium'),
         ('public', 'profiles',             'verified'),
         ('public', 'profiles',             'role'),
         ('public', 'profiles',             'profile_visible'),
         ('public', 'conversations',        'kind'),
         ('public', 'conversations',        'direct_key'),
         ('public', 'conversations',        'last_message_id'),
         ('public', 'conversations',        'last_message_at'),
         ('public', 'conversations',        'last_message_preview'),
         ('public', 'conversations',        'last_message_type'),
         ('public', 'conversations',        'last_message_sender_id'),
         ('public', 'conversation_members', 'left_at'),
         ('public', 'conversation_members', 'muted'),
         ('public', 'private_messages',     'sender_id'),
         ('public', 'private_messages',     'client_id'),
         ('public', 'private_messages',     'reply_to'),
         ('public', 'private_messages',     'deleted_at'),
         ('public', 'private_messages',     'edited_at'),
         ('public', 'private_messages',     'media_path'),
         ('public', 'private_messages',     'media_bucket'),
         ('public', 'private_messages',     'media_mime'),
         ('public', 'private_messages',     'media_size'),
         ('public', 'private_requests',     'conversation_id')
),
-- C) pg_constraint — constraints del delta
delta_constraints(schema_name, table_name, constraint_name) as (
  values ('public', 'messages',         'messages_author_id_fkey'),
         ('public', 'private_messages', 'private_messages_sender_id_fkey'),
         ('public', 'conversations',    'conversations_last_message_sender_id_fkey')
),

-- D) pg_index / pg_get_indexdef — índices del delta
delta_indexes(schema_name, table_name, index_name) as (
  values ('public', 'messages',             'messages_room_created_idx'),
         ('public', 'messages',             'messages_author_created_idx'),
         ('public', 'private_messages',     'private_messages_conversation_created_idx'),
         ('public', 'private_messages',     'private_messages_sender_created_idx'),
         ('public', 'conversation_members', 'conversation_members_user_idx'),
         ('public', 'private_message_receipts', 'private_message_receipts_user_idx'),
         ('public', 'messages',             'messages_room_author_client_uidx'),
         ('public', 'private_messages',     'private_messages_conversation_sender_client_uidx'),
         ('public', 'conversations',        'conversations_direct_key_uidx'),
         ('public', 'private_requests',     'private_requests_open_pair_idx')
),

-- E) pg_proc + pg_get_functiondef — firmas EXACTAS del delta
delta_functions(schema_name, function_name, identity_arguments) as (
  values ('public', 'is_conversation_member',              'uuid, uuid'),
         ('public', 'get_or_create_direct_conversation',   'uuid'),
         ('public', 'mark_private_message_receipts',       'uuid, uuid[], boolean'),
         ('public', 'mark_private_conversation_read',      'uuid'),
         ('public', 'send_private_message',                'uuid, text, text, text, text, text, text, integer, jsonb'),
         ('public', 'send_private_message',                'uuid, text, text, text, text, text, text, integer'),
         ('public', 'send_private_request',                'uuid, text'),
         ('public', 'respond_private_request',            'uuid, boolean'),
         ('public', 'protect_profile_system_fields',      '')
),

-- F) pg_policies — policies del delta
delta_policies(schema_name, table_name, policy_name) as (
  values ('public', 'messages',             'messages_select_public'),
         ('public', 'messages',             'messages_insert_self'),
         ('public', 'messages',             'messages_update_self'),
         ('public', 'messages',             'messages_delete_self'),
         ('public', 'message_reactions',    'message_reactions_select_public'),
         ('public', 'message_reactions',    'message_reactions_owner'),
         ('public', 'conversations',        'conversations_member_select'),
         ('public', 'conversations',        'conversations_create_self'),
         ('public', 'conversations',        'conversations_owner_update'),
         ('public', 'conversation_members', 'conversation_members_member_select'),
         ('public', 'conversation_members', 'conversation_members_self_insert'),
         ('public', 'conversation_members', 'conversation_members_self_update'),
         ('public', 'private_messages',     'private_messages_member_select'),
         ('public', 'private_messages',     'private_messages_member_insert'),
         ('public', 'private_messages',     'private_messages_sender_update'),
         ('public', 'private_messages',     'private_messages_sender_delete'),
         ('public', 'private_message_receipts', 'private_message_receipts_member_select'),
         ('public', 'room_presence',        'room_presence_select_public'),
         ('public', 'room_presence',        'room_presence_owner'),
         ('public', 'notifications',        'notifications_owner_select'),
         ('public', 'notifications',        'notifications_owner_update')
),

-- A) pg_class.relrowsecurity / relforcerowsecurity — RLS por tabla
delta_rls(schema_name, table_name) as (
  values ('public', 'messages'),
         ('public', 'message_reactions'),
         ('public', 'conversations'),
         ('public', 'conversation_members'),
         ('public', 'private_messages'),
         ('public', 'private_message_receipts'),
         ('public', 'room_presence'),
         ('public', 'notifications')
),

-- G) pg_publication_tables — pertenencia a supabase_realtime
delta_realtime(schema_name, table_name) as (
  values ('public', 'messages'),
         ('public', 'message_reactions'),
         ('public', 'private_messages'),
         ('public', 'private_message_receipts'),
         ('public', 'room_presence'),
         ('public', 'notifications')
),

-- H) ACL de tabla (aclexplode + acldefault)
delta_table_grants(schema_name, table_name) as (
  values ('public', 'messages'),
         ('public', 'conversations'),
         ('public', 'conversation_members'),
         ('public', 'private_message_receipts')
),

-- I) pg_trigger — triggers del delta (guarda de privilegios)
delta_triggers(schema_name, table_name, trigger_name) as (
  values ('public', 'profiles', 'profiles_protect_system_fields')
),
-- ─────────────────────────── CAPTURA (catálogo) ────────────────────────────
cap_tables as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'name', d.table_name,
           'exists', c.oid is not null,
           'replicaIdentity', c.relreplident
         ) as entry
  from delta_tables d
  left join pg_class c
         on c.oid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
),

cap_rls as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'exists', c.oid is not null,
           'enabled', coalesce(c.relrowsecurity, false),
           'forced', coalesce(c.relforcerowsecurity, false)
         ) as entry
  from delta_rls d
  left join pg_class c
         on c.oid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
),

cap_columns as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'name', d.column_name,
           'exists', a.attnum is not null,
           'definition', format_type(a.atttypid, a.atttypmod),
           'notNull', a.attnotnull,
           'default', pg_get_expr(ad.adbin, ad.adrelid)
         ) as entry
  from delta_columns d
  left join pg_attribute a
         on a.attrelid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
        and a.attname = d.column_name
        and a.attnum > 0
        and not a.attisdropped
  left join pg_attrdef ad
         on ad.adrelid = a.attrelid
        and ad.adnum = a.attnum
),

cap_constraints as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'name', d.constraint_name,
           'exists', ct.oid is not null,
           'type', ct.contype,
           'definition', pg_get_constraintdef(ct.oid)
         ) as entry
  from delta_constraints d
  left join pg_constraint ct
         on ct.conrelid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
        and ct.conname = d.constraint_name
),

cap_indexes as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'name', d.index_name,
           'exists', i.indexrelid is not null,
           'unique', coalesce(i.indisunique, false),
           'definition', pg_get_indexdef(i.indexrelid),
           'predicate', pg_get_expr(i.indpred, i.indrelid)
         ) as entry
  from delta_indexes d
  left join pg_index i
         on i.indexrelid = to_regclass(format('%I.%I', d.schema_name, d.index_name))
),
cap_functions as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'name', d.function_name,
           'identityArguments', d.identity_arguments,
           'exists', p.oid is not null,
           'definition', case when p.oid is null then null
                              else pg_get_functiondef(p.oid) end,
           'securityMode', case when p.oid is null then null
                                when p.prosecdef then 'definer'
                                else 'invoker' end,
           'owner', case when p.oid is null then null
                         else pg_get_userbyid(p.proowner) end,
           'grants', case when p.oid is null then '[]'::jsonb else coalesce((
                       select jsonb_agg(jsonb_build_object(
                                'grantee', case when a.grantee = 0 then 'PUBLIC'
                                                else pg_get_userbyid(a.grantee) end,
                                'privilege', a.privilege_type,
                                'grantable', a.is_grantable))
                       from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
                     ), '[]'::jsonb) end
         ) as entry
  from delta_functions d
  left join pg_proc p
         on p.oid = to_regprocedure(
              format('%I.%I(%s)', d.schema_name, d.function_name, d.identity_arguments)
            )
),

cap_policies as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'name', d.policy_name,
           'exists', pol.policyname is not null,
           'command', pol.cmd,
           'roles', to_jsonb(pol.roles),
           'permissive', pol.permissive,
           'using', pol.qual,
           'withCheck', pol.with_check
         ) as entry
  from delta_policies d
  left join pg_policies pol
         on pol.schemaname = d.schema_name
        and pol.tablename = d.table_name
        and pol.policyname = d.policy_name
),

cap_realtime as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'exists', pt.tablename is not null
         ) as entry
  from delta_realtime d
  left join pg_publication_tables pt
         on pt.pubname = 'supabase_realtime'
        and pt.schemaname = d.schema_name
        and pt.tablename = d.table_name
),

cap_table_grants as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'exists', c.oid is not null,
           'owner', case when c.oid is null then null
                         else pg_get_userbyid(c.relowner) end,
           'grants', coalesce((
                       select jsonb_agg(jsonb_build_object(
                                'grantee', case when a.grantee = 0 then 'PUBLIC'
                                                else pg_get_userbyid(a.grantee) end,
                                'privilege', a.privilege_type,
                                'grantable', a.is_grantable))
                       from aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
                     ), '[]'::jsonb)
         ) as entry
  from delta_table_grants d
  left join pg_class c
         on c.oid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
),

cap_triggers as (
  select jsonb_build_object(
           'schema', d.schema_name,
           'table', d.table_name,
           'name', d.trigger_name,
           'exists', t.oid is not null,
           'definition', case when t.oid is null then null
                              else pg_get_triggerdef(t.oid) end
         ) as entry
  from delta_triggers d
  left join pg_trigger t
         on t.tgrelid = to_regclass(format('%I.%I', d.schema_name, d.table_name))
        and t.tgname = d.trigger_name
        and not t.tgisinternal
)
select jsonb_pretty(
         jsonb_build_object(
           'manifestVersion', 1,
           'id', 'CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE',
           'projectRef', (select project_ref from params),
           'capturedAt', now(),
           'capturePhase', (select capture_phase from params),
           'captureSource', 'supabase/preflight/ch01_a52_pre_state_manifest.sql',
           'migration', (select migration from params),
           'sections', jsonb_build_object(
             'tables', (
               select coalesce(jsonb_agg(entry order by entry->>'name'), '[]'::jsonb)
               from cap_tables
             ),
             'columns', (
               select coalesce(
                        jsonb_agg(entry order by entry->>'table', entry->>'name'),
                        '[]'::jsonb)
               from cap_columns
             ),
             'constraints', (
               select coalesce(
                        jsonb_agg(entry order by entry->>'table', entry->>'name'),
                        '[]'::jsonb)
               from cap_constraints
             ),
             'indexes', (
               select coalesce(jsonb_agg(entry order by entry->>'name'), '[]'::jsonb)
               from cap_indexes
             ),
             'functions', (
               select coalesce(
                        jsonb_agg(entry order by entry->>'name', entry->>'identityArguments'),
                        '[]'::jsonb)
               from cap_functions
             ),
             'policies', (
               select coalesce(
                        jsonb_agg(entry order by entry->>'table', entry->>'name'),
                        '[]'::jsonb)
               from cap_policies
             ),
             'rls', (
               select coalesce(jsonb_agg(entry order by entry->>'table'), '[]'::jsonb)
               from cap_rls
             ),
             'realtime', (
               select coalesce(jsonb_agg(entry order by entry->>'table'), '[]'::jsonb)
               from cap_realtime
             ),
             'tableGrants', (
               select coalesce(jsonb_agg(entry order by entry->>'table'), '[]'::jsonb)
               from cap_table_grants
             ),
             'triggers', (
               select coalesce(
                        jsonb_agg(entry order by entry->>'table', entry->>'name'),
                        '[]'::jsonb)
               from cap_triggers
             ),
             -- NO derivable del catálogo: se rellena con evidencia de producto.
             -- Con 'UNSET' el generador rechaza cualquier operación destructiva.
             'traffic', jsonb_build_object(
               'cutoverAt', null,
               'newBusinessWrites', null,
               'receiptsTableBusinessData', null,
               'receiptsEvidence', null,
               'evidence', 'UNSET',
               'source', 'PENDIENTE: telemetría / audit log / WAL (no es un count(*) actual)'
             )
           )
         )
       ) as manifest_capture;

-- ============================================================================
-- FIN — una sola sentencia, 100% lectura.
-- ============================================================================



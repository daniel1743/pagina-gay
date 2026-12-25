/**
 * CH-01 A5.2 — DELTA declarativo de la migración de reconciliación (Step 2).
 *
 * Única fuente de verdad, en código, de QUÉ objetos toca
 * `202608270040_ch01_legacy_schema_reconciliation.sql`. Se usa para:
 *
 *   1. exigir cobertura total del manifiesto de pre-estado
 *      (`scripts/ch01-a52-rollback-plan.mjs`): si el manifiesto no declara
 *      existencia previa de cada objeto del delta, NO se genera rollback;
 *   2. validar el plan de rollback en tests estáticos
 *      (`tests/ch01-a52-rollback-delta-safety.test.js`).
 *
 * Regla de oro del delta: la migración es ADITIVA e IDEMPOTENTE
 * (`create ... if not exists`, `create or replace`, `add column if not exists`),
 * así que sobre un remoto de generación previa puede no haber creado NADA.
 * Por eso el rollback no puede inferirse del nombre del objeto: necesita el
 * manifiesto.
 *
 * Este módulo NO lee ni escribe la base de datos. Es metadato puro.
 */
import crypto from 'node:crypto';

export const MIGRATION_FILE =
  'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql';
export const MANIFEST_SQL_FILE = 'supabase/preflight/ch01_a52_pre_state_manifest.sql';
export const SCHEMA = 'public';
export const PUBLICATION = 'supabase_realtime';
export const MANIFEST_VERSION = 1;

const table = (name) => ({ schema: SCHEMA, name, step2Action: 'created-if-not-exists' });
const column = (tableName, name) => ({
  schema: SCHEMA,
  table: tableName,
  name,
  step2Action: 'added-if-not-exists',
});
const index = (tableName, name, unique = false) => ({
  schema: SCHEMA,
  table: tableName,
  name,
  unique,
  step2Action: 'created-if-not-exists',
});
const constraint = (tableName, name) => ({
  schema: SCHEMA,
  table: tableName,
  name,
  step2Action: 'created-if-absent',
});
const fn = (name, identityArguments, step2Action = 'created-or-replaced') => ({
  schema: SCHEMA,
  name,
  identityArguments,
  step2Action,
});
const policy = (tableName, name) => ({
  schema: SCHEMA,
  table: tableName,
  name,
  step2Action: 'created-or-replaced',
});
const rlsTable = (tableName) => ({ schema: SCHEMA, table: tableName, step2Action: 'enabled' });
const trigger = (tableName, name) => ({
  schema: SCHEMA,
  table: tableName,
  name,
  step2Action: 'created-or-replaced',
});
const realtimeTable = (tableName) => ({
  schema: SCHEMA,
  table: tableName,
  step2Action: 'added-if-absent',
});
const tableGrant = (tableName, step2Action = 'revoked-if-present') => ({
  schema: SCHEMA,
  table: tableName,
  step2Action,
});

/** Objetos que Step 2 declara (crea, reemplaza o retira). */
export const RECONCILIATION_DELTA = {
  // STAGE B — `create table if not exists`
  tables: [table('private_message_receipts')],

  // STAGE B — `add column if not exists`
  columns: [
    column('messages', 'client_id'),
    column('messages', 'deleted_at'),
    column('messages', 'edited_at'),
    column('messages', 'media_path'),
    column('messages', 'media_bucket'),
    column('messages', 'media_mime'),
    column('messages', 'media_size'),
    column('profiles', 'is_premium'),
    column('profiles', 'verified'),
    column('profiles', 'role'),
    column('profiles', 'profile_visible'),
    column('conversations', 'kind'),
    column('conversations', 'direct_key'),
    column('conversations', 'last_message_id'),
    column('conversations', 'last_message_at'),
    column('conversations', 'last_message_preview'),
    column('conversations', 'last_message_type'),
    column('conversations', 'last_message_sender_id'),
    column('conversation_members', 'left_at'),
    column('conversation_members', 'muted'),
    column('private_messages', 'sender_id'),
    column('private_messages', 'client_id'),
    column('private_messages', 'reply_to'),
    column('private_messages', 'deleted_at'),
    column('private_messages', 'edited_at'),
    column('private_messages', 'media_path'),
    column('private_messages', 'media_bucket'),
    column('private_messages', 'media_mime'),
    column('private_messages', 'media_size'),
    column('private_requests', 'conversation_id'),
  ],

  // STAGE B + STAGE D — índices (incluye los tres únicos parciales)
  indexes: [
    index('messages', 'messages_room_created_idx'),
    index('messages', 'messages_author_created_idx'),
    index('private_messages', 'private_messages_conversation_created_idx'),
    index('private_messages', 'private_messages_sender_created_idx'),
    index('conversation_members', 'conversation_members_user_idx'),
    index('private_message_receipts', 'private_message_receipts_user_idx'),
    index('messages', 'messages_room_author_client_uidx', true),
    index('private_messages', 'private_messages_conversation_sender_client_uidx', true),
    index('conversations', 'conversations_direct_key_uidx', true),
    index('private_requests', 'private_requests_open_pair_idx', true),
  ],

  // STAGE D — constraints añadidas si faltan
  constraints: [
    constraint('messages', 'messages_author_id_fkey'),
    constraint('private_messages', 'private_messages_sender_id_fkey'),
    constraint('conversations', 'conversations_last_message_sender_id_fkey'),
  ],

  // STAGE E — firmas EXACTAS (`create or replace` / `drop` explícito)
  functions: [
    fn('is_conversation_member', 'uuid, uuid'),
    fn('get_or_create_direct_conversation', 'uuid'),
    fn('mark_private_message_receipts', 'uuid, uuid[], boolean'),
    fn('mark_private_conversation_read', 'uuid'),
    fn('send_private_message', 'uuid, text, text, text, text, text, text, integer, jsonb'),
    // Step 2 hace `drop function if exists ...(8 args)` → objeto RETIRADO por Step 2.
    fn('send_private_message', 'uuid, text, text, text, text, text, text, integer', 'dropped-by-step2'),
    fn('send_private_request', 'uuid, text'),
    fn('respond_private_request', 'uuid, boolean'),
    // Guarda de privilegios de perfil (B3). Firma sin argumentos.
    fn('protect_profile_system_fields', ''),
  ],

  // STAGE F — policies (`drop policy if exists` + `create policy`)
  policies: [
    policy('messages', 'messages_select_public'),
    policy('messages', 'messages_insert_self'),
    policy('messages', 'messages_update_self'),
    policy('messages', 'messages_delete_self'),
    policy('message_reactions', 'message_reactions_select_public'),
    policy('message_reactions', 'message_reactions_owner'),
    policy('conversations', 'conversations_member_select'),
    policy('conversations', 'conversations_create_self'),
    policy('conversations', 'conversations_owner_update'),
    policy('conversation_members', 'conversation_members_member_select'),
    policy('conversation_members', 'conversation_members_self_insert'),
    policy('conversation_members', 'conversation_members_self_update'),
    policy('private_messages', 'private_messages_member_select'),
    policy('private_messages', 'private_messages_member_insert'),
    policy('private_messages', 'private_messages_sender_update'),
    policy('private_messages', 'private_messages_sender_delete'),
    policy('private_message_receipts', 'private_message_receipts_member_select'),
    policy('room_presence', 'room_presence_select_public'),
    policy('room_presence', 'room_presence_owner'),
    policy('notifications', 'notifications_owner_select'),
    policy('notifications', 'notifications_owner_update'),
  ],

  // STAGE F — `enable row level security` (nunca `disable`)
  rls: [
    rlsTable('messages'),
    rlsTable('message_reactions'),
    rlsTable('conversations'),
    rlsTable('conversation_members'),
    rlsTable('private_messages'),
    rlsTable('private_message_receipts'),
    rlsTable('room_presence'),
    rlsTable('notifications'),
  ],

  // STAGE G — `alter publication supabase_realtime add table ...`
  realtime: [
    realtimeTable('messages'),
    realtimeTable('message_reactions'),
    realtimeTable('private_messages'),
    realtimeTable('private_message_receipts'),
    realtimeTable('room_presence'),
    realtimeTable('notifications'),
  ],

  // STAGE F — `revoke insert, update, delete ... from authenticated`
  // `messages` se PRESERVA: el cliente escribe y hace soft-delete directo por
  // PostgREST (`supabaseChatService` insert/update); revocarlo rompería el chat
  // público. `private_messages` tampoco se revoca: su ACL no está capturada en
  // el manifiesto pre_step2 y mutarla impediría un rollback exacto.
  tableGrants: [
    tableGrant('messages', 'preserved'),
    tableGrant('conversations'),
    tableGrant('conversation_members'),
    tableGrant('private_message_receipts'),
  ],

  // STAGE B3 — guarda de privilegios (trigger sobre profiles)
  triggers: [trigger('profiles', 'profiles_protect_system_fields')],
};

/** Orden canónico de las secciones del manifiesto. */
export const MANIFEST_SECTIONS = [
  'tables',
  'columns',
  'constraints',
  'indexes',
  'functions',
  'policies',
  'rls',
  'realtime',
  'tableGrants',
  'triggers',
];

/**
 * Clave estable de un objeto del delta dentro de su sección.
 * `functions` incluye la firma exacta: el nombre solo NO identifica una función.
 */
export function objectKey(section, entry) {
  switch (section) {
    case 'columns':
    case 'constraints':
    case 'policies':
      return `${entry.schema}.${entry.table}.${entry.name}`;
    case 'rls':
    case 'realtime':
    case 'tableGrants':
      return `${entry.schema}.${entry.table}`;
    case 'triggers':
      return `${entry.schema}.${entry.table}.${entry.name}`;
    case 'functions':
      return `${entry.schema}.${entry.name}(${entry.identityArguments})`;
    case 'indexes':
    case 'tables':
      return `${entry.schema}.${entry.name}`;
    default:
      throw new Error(`A52_UNKNOWN_DELTA_SECTION: ${section}`);
  }
}

/** Huella del delta (reportes + detección de drift del propio SQL). */
export function deltaFingerprint() {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(RECONCILIATION_DELTA))
    .digest('hex')
    .toUpperCase();
}


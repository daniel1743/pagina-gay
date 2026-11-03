/**
 * Materializa el manifiesto EXACTO entregado por el owner
 * (`CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE`) como JSON local.
 *
 * Las ACL son listas sistemáticas (rol × privilegio) y se expanden aquí para
 * evitar transcripción manual; el resto de campos se copia literal del
 * manifiesto entregado. No inventa ningún objeto ni valor.
 */
import fs from 'node:fs';

const ALL = ['INSERT', 'SELECT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN'];
const acl = (...roles) =>
  roles.flatMap((grantee) => ALL.map((privilege) => ({ grantee, grantable: false, privilege })));
const S = 'public';

const policyAbsent = (name, table) => ({
  name, table, exists: false, schema: S, roles: null, using: null,
  command: null, withCheck: null, permissive: null,
});
const policyPresent = (name, table, command, roles, using, withCheck) => ({
  name, table, exists: true, schema: S, roles, using, command, withCheck,
  permissive: 'PERMISSIVE',
});

const GUARD_WITH_CHECK =
  '((user_id = auth.uid()) OR (EXISTS ( SELECT 1\n   FROM conversations c\n  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid())))))';

const column = (table, name, exists, definition, notNull, def) => ({
  name, table, exists, schema: S, definition, notNull, default: def,
});

const index = (table, name, exists, unique, definition) => ({
  name, table, exists, schema: S, unique, predicate: null, definition,
});

const fn = (name, identityArguments) => ({
  name, exists: false, schema: S, identityArguments, definition: null,
  securityMode: null, owner: null, grants: [],
});

const manifest = {
  id: 'CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE',
  sections: {
    rls: [
      { table: 'conversation_members', exists: true, forced: false, schema: S, enabled: true },
      { table: 'conversations', exists: true, forced: false, schema: S, enabled: true },
      { table: 'message_reactions', exists: true, forced: false, schema: S, enabled: true },
      { table: 'messages', exists: true, forced: false, schema: S, enabled: true },
      { table: 'notifications', exists: true, forced: false, schema: S, enabled: true },
      { table: 'private_message_receipts', exists: false, forced: false, schema: S, enabled: false },
      { table: 'private_messages', exists: true, forced: false, schema: S, enabled: true },
      { table: 'room_presence', exists: true, forced: false, schema: S, enabled: true },
    ],
    tables: [{ name: 'private_message_receipts', exists: false, schema: S, replicaIdentity: null }],
    columns: [
      column('conversation_members', 'left_at', false, null, null, null),
      column('conversation_members', 'muted', false, null, null, null),
      column('conversations', 'direct_key', false, null, null, null),
      column('conversations', 'kind', false, null, null, null),
      column('conversations', 'last_message_at', false, null, null, null),
      column('conversations', 'last_message_id', false, null, null, null),
      column('conversations', 'last_message_preview', false, null, null, null),
      column('conversations', 'last_message_sender_id', false, null, null, null),
      column('conversations', 'last_message_type', false, null, null, null),
      column('messages', 'client_id', true, 'text', false, null),
      column('messages', 'deleted_at', false, null, null, null),
      column('messages', 'edited_at', false, null, null, null),
      column('messages', 'media_bucket', false, null, null, null),
      column('messages', 'media_mime', false, null, null, null),
      column('messages', 'media_path', false, null, null, null),
      column('messages', 'media_size', false, null, null, null),
      column('private_messages', 'client_id', false, null, null, null),
      column('private_messages', 'deleted_at', false, null, null, null),
      column('private_messages', 'edited_at', false, null, null, null),
      column('private_messages', 'media_bucket', false, null, null, null),
      column('private_messages', 'media_mime', false, null, null, null),
      column('private_messages', 'media_path', false, null, null, null),
      column('private_messages', 'media_size', false, null, null, null),
      column('private_messages', 'reply_to', false, null, null, null),
      column('private_messages', 'sender_id', false, null, null, null),
      column('private_requests', 'conversation_id', false, null, null, null),
      column('profiles', 'is_premium', false, null, null, null),
      column('profiles', 'profile_visible', false, null, null, null),
      column('profiles', 'role', false, null, null, null),
      column('profiles', 'verified', false, null, null, null),
    ],
    indexes: [
      index('conversation_members', 'conversation_members_user_idx', true, false,
        'CREATE INDEX conversation_members_user_idx ON public.conversation_members USING btree (user_id, joined_at DESC)'),
      index('conversations', 'conversations_direct_key_uidx', false, false, null),
      index('messages', 'messages_author_created_idx', true, false,
        'CREATE INDEX messages_author_created_idx ON public.messages USING btree (author_id, created_at DESC)'),
      index('messages', 'messages_room_author_client_uidx', false, false, null),
      index('messages', 'messages_room_created_idx', true, false,
        'CREATE INDEX messages_room_created_idx ON public.messages USING btree (room_id, created_at DESC)'),
      index('private_message_receipts', 'private_message_receipts_user_idx', false, false, null),
      index('private_messages', 'private_messages_conversation_created_idx', true, false,
        'CREATE INDEX private_messages_conversation_created_idx ON public.private_messages USING btree (conversation_id, created_at DESC)'),
      index('private_messages', 'private_messages_conversation_sender_client_uidx', false, false, null),
      index('private_messages', 'private_messages_sender_created_idx', false, false, null),
      index('private_requests', 'private_requests_open_pair_idx', false, false, null),
    ],
    traffic: {
      source: 'PENDIENTE: telemetría / audit log / WAL (no es un count(*) actual)',
      evidence: 'UNSET',
      cutoverAt: null,
      receiptsEvidence: null,
      newBusinessWrites: null,
      receiptsTableBusinessData: null,
    },
    policies: [
      policyAbsent('conversation_members_member_select', 'conversation_members'),
      policyPresent('conversation_members_self_insert', 'conversation_members', 'INSERT',
        ['authenticated'], null, GUARD_WITH_CHECK),
      policyPresent('conversation_members_self_update', 'conversation_members', 'UPDATE',
        ['authenticated'], GUARD_WITH_CHECK, GUARD_WITH_CHECK),
      policyAbsent('conversations_create_self', 'conversations'),
      policyAbsent('conversations_member_select', 'conversations'),
      policyPresent('conversations_owner_update', 'conversations', 'UPDATE',
        ['authenticated'], '(created_by = auth.uid())', '(created_by = auth.uid())'),
      policyAbsent('message_reactions_owner', 'message_reactions'),
      policyAbsent('message_reactions_select_public', 'message_reactions'),
      policyAbsent('messages_delete_self', 'messages'),
      policyAbsent('messages_insert_self', 'messages'),
      policyAbsent('messages_select_public', 'messages'),
      policyAbsent('messages_update_self', 'messages'),
      policyAbsent('notifications_owner_select', 'notifications'),
      policyAbsent('notifications_owner_update', 'notifications'),
      policyAbsent('private_message_receipts_member_select', 'private_message_receipts'),
      policyPresent('private_messages_member_insert', 'private_messages', 'INSERT',
        ['authenticated'], null,
        '((author_id = auth.uid()) AND is_conversation_member(conversation_id))'),
      policyAbsent('private_messages_member_select', 'private_messages'),
      policyAbsent('private_messages_sender_delete', 'private_messages'),
      policyAbsent('private_messages_sender_update', 'private_messages'),
      policyAbsent('room_presence_owner', 'room_presence'),
      policyAbsent('room_presence_select_public', 'room_presence'),
    ],
    functions: [
      fn('get_or_create_direct_conversation', 'uuid'),
      fn('is_conversation_member', 'uuid, uuid'),
      fn('mark_private_conversation_read', 'uuid'),
      fn('mark_private_message_receipts', 'uuid, uuid[], boolean'),
      fn('protect_profile_system_fields', ''),
      fn('respond_private_request', 'uuid, boolean'),
      fn('send_private_message', 'uuid, text, text, text, text, text, text, integer'),
      fn('send_private_message', 'uuid, text, text, text, text, text, text, integer, jsonb'),
      fn('send_private_request', 'uuid, text'),
    ],
    constraints: [
      { name: 'conversations_last_message_sender_id_fkey', table: 'conversations', exists: false, schema: S, definition: null, type: null },
      { name: 'messages_author_id_fkey', table: 'messages', exists: false, schema: S, definition: null, type: null },
      { name: 'private_messages_sender_id_fkey', table: 'private_messages', exists: false, schema: S, definition: null, type: null },
    ],
    tableGrants: [
      { owner: 'postgres', table: 'conversation_members', exists: true, schema: S, grants: acl('postgres', 'anon', 'authenticated', 'service_role') },
      { owner: 'postgres', table: 'conversations', exists: true, schema: S, grants: acl('postgres', 'anon', 'authenticated', 'service_role') },
      { owner: 'postgres', table: 'messages', exists: true, schema: S, grants: acl('postgres', 'anon', 'authenticated', 'service_role') },
      { owner: null, table: 'private_message_receipts', exists: false, schema: S, grants: [] },
    ],
    realtime: [
      { table: 'message_reactions', exists: false, schema: S },
      { table: 'messages', exists: true, schema: S },
      { table: 'notifications', exists: false, schema: S },
      { table: 'private_message_receipts', exists: false, schema: S },
      { table: 'private_messages', exists: true, schema: S },
      { table: 'room_presence', exists: false, schema: S },
    ],
    triggers: [
      { name: 'profiles_protect_system_fields', table: 'profiles', exists: false, schema: S, definition: null },
    ],
  },
  migration: 'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql',
  capturedAt: '2026-10-19T23:37:16.84039+00:00',
  projectRef: 'uvggszuvxdrdbaaedqyr',
  capturePhase: 'pre_step2',
  captureSource: 'supabase/preflight/ch01_a52_pre_state_manifest.sql',
  manifestVersion: 1,
};

fs.writeFileSync(
  'CH01_A52_PRE_STEP2_MANIFEST.json',
  `${JSON.stringify(manifest, null, 4)}\n`,
  'utf8',
);
console.log('written');

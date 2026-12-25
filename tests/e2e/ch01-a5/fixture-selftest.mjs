/**
 * CH-01 A5 — Autotest del fixture Supabase (sin navegador).
 *
 * Valida el contrato del fixture contra el MISMO cliente `@supabase/supabase-js`
 * que usa el producto: sesión de auth, lectura REST, Realtime (join + canal),
 * Storage y URL firmada. Si el fixture no cumple, la certificación del navegador
 * no tendría sentido.
 *
 * Uso: $env:NODE_TLS_REJECT_UNAUTHORIZED='0'; node tests/e2e/ch01-a5/fixture-selftest.mjs
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD, SELF_USER_ID, OTHER_USER_ID } from './lib/fixture-supabase.mjs';
import { ensureFixtureCertificate, REPO_ROOT, resolveWs, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';

const require = createRequire(import.meta.url);

const main = async () => {
  const { createClient } = require(path.join(REPO_ROOT, 'node_modules', '@supabase', 'supabase-js'));
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: 54443, host: 'localhost' });
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNoMDFhNWZpeHR1cmUiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4Nzc4NDI2MywiZXhwIjoyMTAzMzYwMjYzfQ.ch01a5fixturesignature';

  const { WebSocket: NodeWebSocket } = resolveWs().module;
  class FixtureWebSocket extends NodeWebSocket {
    constructor(url, protocols) {
      super(url, protocols, { rejectUnauthorized: false });
    }
  }

  const client = createClient(fixture.origin, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    realtime: { transport: FixtureWebSocket },
  });

  const results = [];

  const auth = await client.auth.signInWithPassword({ email: SELF_EMAIL, password: SELF_PASSWORD });
  results.push({ check: 'auth.signIn', ok: Boolean(auth.data?.session?.access_token), userId: auth.data?.user?.id });

  const profile = await client.from('profiles').select('*').eq('id', SELF_USER_ID).single();
  results.push({ check: 'rest.profiles.single', ok: profile.data?.id === SELF_USER_ID, username: profile.data?.username, error: profile.error?.message || null });

  const messages = await client.from('messages').select('*').eq('room_id', 'principal').order('created_at', { ascending: true });
  results.push({ check: 'rest.messages.list', ok: (messages.data || []).length === 2, count: (messages.data || []).length, error: messages.error?.message || null });

  const presence = await client.from('room_presence').select('*, profile:profiles(id, username, avatar_url)').eq('room_id', 'principal').eq('is_online', true);
  results.push({ check: 'rest.room_presence.embed', ok: (presence.data || []).every((row) => row.profile && row.profile.username), count: (presence.data || []).length, first: (presence.data || [])[0]?.profile?.username || null });

  const inserted = await client.from('messages').insert({ room_id: 'principal', author_id: SELF_USER_ID, content: 'selftest', message_type: 'text' }).select('*');
  results.push({ check: 'rest.messages.insert', ok: Boolean(inserted.data?.[0]?.id), error: inserted.error?.message || null });

  const rpc = await client.rpc('record_user_connection');
  results.push({ check: 'rpc.record_user_connection', ok: rpc.data?.ok === true, error: rpc.error?.message || null });

  const upload = await client.storage.from('avatars').upload(`${SELF_USER_ID}/selftest/avatar.webp`, new Blob(['fixture'], { type: 'image/webp' }), { contentType: 'image/webp' });
  const publicUrl = client.storage.from('avatars').getPublicUrl(`${SELF_USER_ID}/selftest/avatar.webp`);
  results.push({ check: 'storage.upload+publicUrl', ok: !upload.error && String(publicUrl.data?.publicUrl || '').startsWith('https://'), publicUrl: publicUrl.data?.publicUrl, error: upload.error?.message || null });

  const signed = await client.storage.from('chat-public').createSignedUrl('principal/selftest.webp', 3600);
  results.push({ check: 'storage.createSignedUrl', ok: String(signed.data?.signedUrl || '').startsWith('https://'), signedUrl: signed.data?.signedUrl, error: signed.error?.message || null });

  const realtime = await new Promise((resolve) => {
    const received = [];
    const channel = client
      .channel('selftest:room:principal')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' }, (payload) => received.push(payload))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          client.from('messages').insert({ room_id: 'principal', author_id: OTHER_USER_ID, content: 'selftest realtime', message_type: 'text' });
        }
      });
    setTimeout(async () => {
      await client.removeChannel(channel);
      resolve({ check: 'realtime.postgres_changes', ok: received.length > 0, status: channel.state, received: received.length });
    }, 4000);
  });
  results.push(realtime);

  console.log(JSON.stringify({ results, failed: results.filter((item) => !item.ok).map((item) => item.check), journalSize: fixture.journal.length, writes: fixture.writes().map((entry) => `${entry.method} ${entry.path}`) }, null, 2));

  await fixture.close();
  process.exitCode = results.every((item) => item.ok) ? 0 : 1;
};

main().catch((error) => {
  console.log('SELFTEST_FAIL', error && error.message);
  process.exitCode = 1;
});

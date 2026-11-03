import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD, OTHER_USER_ID } from './lib/fixture-supabase.mjs';
import { ensureFixtureCertificate, REPO_ROOT, resolveWs, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';

const require = createRequire(import.meta.url);

const main = async () => {
  const { createClient } = require(path.join(REPO_ROOT, 'node_modules', '@supabase', 'supabase-js'));
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: 54443, host: 'localhost' });
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNoMDFhNWZpeHR1cmUiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTc4Nzc4NDI2MywiZXhwIjoyMTAzMzYwMjYzfQ.ch01a5fixturesignature';
  const { WebSocket: NodeWebSocket } = resolveWs().module;
  class FixtureWebSocket extends NodeWebSocket {
    constructor(url, protocols) { super(url, protocols, { rejectUnauthorized: false }); }
  }

  const client = createClient(fixture.origin, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    realtime: { transport: FixtureWebSocket },
  });
  await client.auth.signInWithPassword({ email: SELF_EMAIL, password: SELF_PASSWORD });

  const received = [];
  const statuses = [];
  const channel = client
    .channel('debug:room:principal')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' }, (payload) => received.push(payload))
    .subscribe((status) => statuses.push(status), (error) => statuses.push(`ERR:${error && error.message}`));

  console.log('realtime accessToken?', Boolean(client.realtime.accessToken), 'endpoint', client.realtime.endPointURL?.() || client.realtime.endPoint);
  setTimeout(async () => {
    const insert = await client.from('messages').insert({ room_id: 'principal', author_id: OTHER_USER_ID, content: 'debug realtime', message_type: 'text' });
    console.log('insert error', insert.error?.message || null);
  }, 2500);

  setTimeout(async () => {
    console.log('statuses', JSON.stringify(statuses));
    console.log('received', received.length, JSON.stringify(received).slice(0, 300));
    console.log('journal kinds', JSON.stringify(fixture.journal.reduce((acc, entry) => { acc[entry.kind] = (acc[entry.kind] || 0) + 1; return acc; }, {})));
    console.log('realtime journal', JSON.stringify(fixture.journal.filter((entry) => entry.kind === 'realtime')));
    await client.removeChannel(channel);
    await fixture.close();
    process.exit(0);
  }, 7000);
};

main().catch((error) => { console.log('RT_DEBUG_FAIL', error && error.message); process.exit(1); });

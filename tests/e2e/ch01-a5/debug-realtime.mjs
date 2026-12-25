import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createFixtureSupabase } from './lib/fixture-supabase.mjs';
import { ensureFixtureCertificate, resolveWs } from './lib/toolchain.mjs';

const require = createRequire(import.meta.url);

const main = async () => {
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: 'ch01-a5-fixture', port: 54443, host: 'localhost' });
  const { WebSocket } = resolveWs().module;
  console.log('fixture origin', fixture.origin);
  const ws = new WebSocket('wss://localhost:54443/realtime/v1/websocket?apikey=x&vsn=1.0.0', { rejectUnauthorized: false });
  const joins = [];
  ws.on('open', () => {
    console.log('WS OPEN');
    ws.send(JSON.stringify([null, '1', 'realtime:room:principal', 'phx_join', { config: { postgres_changes: [{ event: 'INSERT', schema: 'public', table: 'messages', filter: 'room_id=eq.principal' }] } }]));
    setTimeout(() => ws.send(JSON.stringify([null, '2', 'phoenix', 'heartbeat', {}])), 300);
    setTimeout(() => {
      // provoca un INSERT por REST para ver el broadcast
      const https = require('node:https');
      const body = JSON.stringify({ room_id: 'principal', author_id: '11111111-1111-4111-8111-111111111111', content: 'ws-debug' });
      const req = https.request({ host: 'localhost', port: 54443, path: '/rest/v1/messages', method: 'POST', headers: { 'content-type': 'application/json' }, rejectUnauthorized: false }, () => {});
      req.end(body);
    }, 600);
    setTimeout(() => {
      console.log('JOINS', JSON.stringify(joins, null, 2));
      console.log('REALTIME JOURNAL', JSON.stringify(fixture.journal.filter((entry) => entry.kind === 'realtime'), null, 2));
      ws.close();
      fixture.close().then(() => process.exit(0));
    }, 1800);
  });
  ws.on('message', (data) => {
    joins.push(data.toString().slice(0, 400));
  });
  ws.on('error', (error) => { console.log('WS ERROR', error.message); });
  ws.on('close', () => console.log('WS CLOSE'));
};

main().catch((error) => { console.log('WSDEBUG_FAIL', error && error.message); process.exit(1); });

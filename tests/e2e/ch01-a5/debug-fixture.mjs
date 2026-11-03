import https from 'node:https';
import { spawnSync } from 'node:child_process';
import { createFixtureSupabase } from './lib/fixture-supabase.mjs';
import { ensureFixtureCertificate } from './lib/toolchain.mjs';

const main = async () => {
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: 'ch01-a5-fixture', port: 54443, host: 'localhost' });
  const agent = new https.Agent({ rejectUnauthorized: false });
  const get = (path) => new Promise((resolve) => {
    https.get({ host: 'localhost', port: 54443, path, agent, headers: { Accept: 'application/json' } }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: body.slice(0, 300) }));
    }).on('error', (error) => resolve({ status: 0, body: error.message }));
  });

  console.log('profiles:', await get('/rest/v1/profiles?select=*&id=eq.11111111-1111-4111-8111-111111111111'));
  console.log('messages:', await get('/rest/v1/messages?select=*&room_id=eq.principal'));
  console.log('journal:', fixture.journal.map((entry) => ({ path: entry.path, query: entry.query, error: entry.error })).slice(-4));
  await fixture.close();
};

main().catch((error) => { console.log('DEBUG_FAIL', error && error.message); process.exitCode = 1; });

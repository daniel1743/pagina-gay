import { spawnSync } from 'node:child_process';
import { ensureFixtureCertificate, resolveChromium, resolvePlaywrightCore, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD } from './lib/fixture-supabase.mjs';
import { startStaticServer } from './lib/static-server.mjs';

const main = async () => {
  const dist = process.argv[2];
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: 54443, host: 'localhost' });
  const appServer = await startStaticServer({ distDir: dist, port: 4181 });
  const { module: pw } = resolvePlaywrightCore();
  const browser = await pw.chromium.launch({ executablePath: resolveChromium(), headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`CONSOLE[error] ${message.text().slice(0, 500)}`);
  });
  page.on('pageerror', (error) => errors.push(`PAGEERROR ${String(error && error.message).slice(0, 300)}`));

  await page.goto(`${appServer.origin}/auth`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3500);
  await page.fill('#login-email', SELF_EMAIL);
  await page.fill('#login-password', SELF_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(6000);
  await page.goto(`${appServer.origin}/chat/principal`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(9000);

  const view = await page.evaluate(() => ({ url: location.href, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400) }));
  const realtime = fixture.journal.filter((entry) => entry.kind === 'realtime' && /notifications/.test(String(entry.topic)));

  console.log(JSON.stringify({
    evidenceBuild: dist,
    chatView: view,
    consoleErrors: errors,
    notificationChannelEvents: realtime.map((entry) => `${entry.event} ${entry.topic || ''}`),
    notificationJoins: realtime.filter((entry) => entry.event === 'phx_join').length,
  }, null, 2));

  await browser.close();
  await appServer.close();
  await fixture.close();
};

main().catch((error) => { console.log('PROD_EVIDENCE_FAIL', error && error.message); process.exit(1); });

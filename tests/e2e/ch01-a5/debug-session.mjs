import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ensureFixtureCertificate, resolveChromium, resolvePlaywrightCore, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD } from './lib/fixture-supabase.mjs';
import { startStaticServer } from './lib/static-server.mjs';

const main = async () => {
  const dist = process.argv[2];
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: 54443, host: 'localhost' });
  const appServer = await startStaticServer({ distDir: dist, port: 4180 });
  const { module: pw } = resolvePlaywrightCore();
  const browser = await pw.chromium.launch({ executablePath: resolveChromium(), headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const page = await context.newPage();

  const log = [];
  page.on('request', (request) => {
    const url = request.url();
    if (/auth\/v1|rest\/v1\/profiles|realtime/.test(url)) log.push(`REQ ${request.method()} ${url.slice(0, 140)}`);
  });
  page.on('response', (response) => {
    const url = response.url();
    if (/auth\/v1|rest\/v1\/profiles/.test(url)) log.push(`RES ${response.status()} ${url.slice(0, 140)}`);
  });
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') log.push(`CONSOLE ${message.type()}: ${message.text().slice(0, 200)}`);
  });

  await page.goto(`${appServer.origin}/auth`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  log.push('--- LOGIN ---');
  await page.fill('#login-email', SELF_EMAIL);
  await page.fill('#login-password', SELF_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(6000);
  const afterLogin = await page.evaluate(() => ({
    url: location.href,
    session: localStorage.getItem('supabase.auth.token') ? 'present' : 'absent',
    headerText: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160),
  }));
  log.push(`AFTER_LOGIN ${JSON.stringify(afterLogin)}`);

  log.push('--- RELOAD /home ---');
  await page.goto(`${appServer.origin}/home`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(7000);
  const afterReload = await page.evaluate(() => ({
    url: location.href,
    session: localStorage.getItem('supabase.auth.token') ? String(localStorage.getItem('supabase.auth.token')).length : 0,
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 220),
  }));
  log.push(`AFTER_RELOAD ${JSON.stringify(afterReload)}`);

  console.log(log.join('\n'));

  await browser.close();
  await appServer.close();
  await fixture.close();
};

main().catch((error) => { console.log('SESSION_DEBUG_FAIL', error && error.message); process.exit(1); });

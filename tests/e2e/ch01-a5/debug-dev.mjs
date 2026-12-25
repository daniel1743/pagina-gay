import { spawnSync } from 'node:child_process';
import { ensureFixtureCertificate, resolveChromium, resolvePlaywrightCore, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD } from './lib/fixture-supabase.mjs';

const main = async () => {
  const target = process.argv[2] || 'http://localhost:3000';
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: 54443, host: 'localhost' });
  const { module: pw } = resolvePlaywrightCore();
  const browser = await pw.chromium.launch({ executablePath: resolveChromium(), headless: true });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const out = [];
  page.on('console', (message) => out.push(`CONSOLE[${message.type()}] ${message.text().slice(0, 600)}`));
  page.on('pageerror', (error) => out.push(`PAGEERROR ${String(error && error.message).slice(0, 600)}\n${String(error && error.stack).slice(0, 1200)}`));

  await page.goto(`${target}/auth`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(8000);
  await page.fill('#login-email', SELF_EMAIL);
  await page.fill('#login-password', SELF_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(9000);
  out.push(`AFTER_LOGIN url=${page.url()}`);
  await page.goto(`${target}/chat/principal`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(20000);
  const view = await page.evaluate(() => ({ url: location.href, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
  out.push(`CHAT_VIEW ${JSON.stringify(view)}`);
  console.log(out.join('\n---\n'));
  await browser.close();
  await fixture.close();
};

main().catch((error) => { console.log('DEV_DEBUG_FAIL', error && error.message); process.exit(1); });

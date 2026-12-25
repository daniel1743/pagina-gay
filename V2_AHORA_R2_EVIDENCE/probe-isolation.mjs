/**
 * Aislamiento: /ahora en modo NORMAL (sin audit=full) no debe montar demo.
 * Sin capturas: sólo lectura del DOM renderizado.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9239;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-ahora-iso')}`,
  'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const p = pages.find((x) => x.type === 'page');
      if (p) return p;
    } catch {}
    await wait(250);
  }
  throw new Error('sin target');
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return res.result?.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const CHECK = `(() => {
  const t = document.body.textContent.replace(/\\s+/g, ' ');
  const has = (s) => t.includes(s);
  return JSON.stringify({
    url: location.href,
    continuar: has('Continuar donde ibas'),
    disponibles: has('Disponibles ahora'),
    esencias: has('Esencias'),
    opin: has('OPIN para ti'),
    salas: has('Salas'),
    novedades: has('Novedades'),
    soloRevisionVisual: has('Solo revisión visual'),
    headings: [...document.querySelectorAll('h1,h2')].map((h) => h.textContent.trim()),
    textLen: t.length,
  });
})()`;

for (const [label, url] of [
  ['NORMAL (sin audit)', `${V2}/__review?embed=1&path=%2Fahora`],
  ['AUDIT_FULL', `${V2}/__review?embed=1&path=%2Fahora&audit=full`],
]) {
  await send('Page.navigate', { url });
  for (let i = 0; i < 30; i++) { await wait(1000); if (await evaluate(`document.querySelectorAll('h1,h2').length`)) break; }
  await wait(1500);
  console.log(`\n=== ${label} ===`);
  console.log(await evaluate(CHECK));
}

ws.close();
chrome.kill();

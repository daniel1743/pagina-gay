/**
 * Certificación visual /ahora R2 — MAGIC (ZIP autoridad, :4395) vs V2 (:4390).
 * Exactamente 4 capturas: 1440x900 y 390x844 de cada superficie.
 * Mediciones por CDP (Chrome headless en Windows impone viewport mínimo con --window-size).
 *
 * Uso: node capture-ahora-r2.mjs
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9231;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-ahora-r2')}`,
  'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = pages.find((p) => p.type === 'page');
      if (page) return page;
    } catch { /* chrome still booting */ }
    await wait(250);
  }
  throw new Error('Chrome headless no expuso un target');
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  if (!res.result?.data) throw new Error(`${name}: captura vacía`);
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`${name}.png  ${buf.length} B`);
}

const MEASURE = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const containers = [...document.querySelectorAll('div')]
    .filter((d) => typeof d.className === 'string' && d.className.includes('max-w-7xl') && vis(d))
    .map((d) => Math.round(d.getBoundingClientRect().width));
  const headings = [...document.querySelectorAll('h1,h2')].map((h) => h.textContent.replace(/\\s+/g, ' ').trim()).filter(Boolean);
  const t = document.body.textContent.replace(/\\s+/g, ' ');
  const has = (s) => t.includes(s);
  return JSON.stringify({
    url: location.href,
    pathname: location.pathname,
    viewport: innerWidth,
    innerHeight,
    docWidth: document.documentElement.scrollWidth,
    docHeight: document.documentElement.scrollHeight,
    hOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    containers,
    headings,
    headingsCount: headings.length,
    targets: {
      continuar: has('Continuar donde ibas'),
      disponibles: has('Disponibles ahora'),
      esencias: has('Esencias'),
      opin: has('OPIN para ti'),
      salas: has('Salas'),
      novedades: has('Novedades'),
    },
    cards: document.querySelectorAll('article').length,
    imgs: document.querySelectorAll('img, svg').length,
  });
})()`;

await send('Page.enable');
await send('Runtime.enable');

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: w < 500,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
}

/** MAGIC: el prototipo exige sesión; se entra con el formulario real (sin tocar código). */
async function openMagic() {
  await send('Page.navigate', { url: `${MAGIC}/ahora` });
  await wait(2500);
  const at = await evaluate('location.pathname');
  if (at !== '/ahora') {
    await evaluate(`(() => {
      const setVal = (el, v) => {
        const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
        d.set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const inputs = [...document.querySelectorAll('input')];
      setVal(inputs[0], 'visualqa@chatactivo.cl');
      setVal(inputs[1], 'qa-visual-2026');
      document.querySelector('form').requestSubmit();
    })()`);
    await wait(3500);
  }
  const ok = await evaluate('location.pathname');
  return ok;
}

async function openV2() {
  const q = new URLSearchParams({ embed: '1', path: '/ahora', audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  await wait(5000);
  return evaluate('location.href');
}

// ── 1 · MAGIC 1440x900 ─────────────────────────────────────────────────────
await viewport(1440, 900);
console.log('MAGIC path landed:', await openMagic());
console.log('MAGIC 1440 ', await evaluate(MEASURE));
await shot('magic-ahora-1440x900');

// ── 2 · V2 1440x900 ────────────────────────────────────────────────────────
await viewport(1440, 900);
await openV2();
console.log('V2 1440    ', await evaluate(MEASURE));
await shot('v2-ahora-1440x900');

// ── 3 · MAGIC 390x844 ──────────────────────────────────────────────────────
await viewport(390, 844);
console.log('MAGIC path landed:', await openMagic());
console.log('MAGIC 390  ', await evaluate(MEASURE));
await shot('magic-ahora-390x844');

// ── 4 · V2 390x844 ─────────────────────────────────────────────────────────
await viewport(390, 844);
await openV2();
console.log('V2 390     ', await evaluate(MEASURE));
await shot('v2-ahora-390x844');

ws.close();
chrome.kill();

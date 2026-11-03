/**
 * Re-captura de una sola toma: V2 /ahora 1440x900.
 * La primera pasada salió en blanco porque el dev server aún compilaba el grafo
 * de módulos en la primera navegación a /__review; aquí se espera a que el DOM
 * tenga encabezados antes de disparar la captura. Sobrescribe el mismo archivo:
 * el gate admite exactamente 4 PNG.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9233;
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-ahora-r2b')}`,
  'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = pages.find((p) => p.type === 'page');
      if (page) return page;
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
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

const q = new URLSearchParams({ embed: '1', path: '/ahora', audit: 'full', theme: 'light' });
await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });

let ready = false;
for (let i = 0; i < 40; i++) {
  await wait(1000);
  const n = await evaluate(`document.querySelectorAll('h1,h2').length`).catch(() => 0);
  if (n > 0) { ready = true; console.log(`listo tras ${i + 1}s, ${n} encabezados`); break; }
}
if (!ready) console.log('SIN ENCABEZADOS tras 40s');

await wait(1500); // deja asentar fuentes/animaciones

const MEASURE = `(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const containers = [...document.querySelectorAll('div')]
    .filter((d) => typeof d.className === 'string' && d.className.includes('max-w-7xl') && vis(d))
    .map((d) => Math.round(d.getBoundingClientRect().width));
  const headings = [...document.querySelectorAll('h1,h2')].map((h) => h.textContent.replace(/\\s+/g, ' ').trim()).filter(Boolean);
  const t = document.body.textContent.replace(/\\s+/g, ' ');
  const has = (s) => t.includes(s);
  return JSON.stringify({
    url: location.href, pathname: location.pathname,
    viewport: innerWidth, innerHeight,
    docWidth: document.documentElement.scrollWidth,
    docHeight: document.documentElement.scrollHeight,
    hOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    containers, headings, headingsCount: headings.length,
    targets: {
      continuar: has('Continuar donde ibas'), disponibles: has('Disponibles ahora'),
      esencias: has('Esencias'), opin: has('OPIN para ti'),
      salas: has('Salas'), novedades: has('Novedades'),
    },
    cards: document.querySelectorAll('article').length,
    imgs: document.querySelectorAll('img, svg').length,
    cookies: has('Tú decides sobre las cookies'),
  });
})()`;

console.log('V2 1440    ', await evaluate(MEASURE));

const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
const buf = Buffer.from(res.result.data, 'base64');
writeFileSync(join(OUT, 'v2-ahora-1440x900.png'), buf);
console.log('v2-ahora-1440x900.png  ' + buf.length + ' B');

ws.close();
chrome.kill();

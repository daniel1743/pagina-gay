/**
 * FASE B — recon de la reestructuración de CHAT: Magic autoridad (4395) vs V2 (4390).
 * Sólo lectura + medición DOM. Sin capturas en esta pasada.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9243;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-recon')}`,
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
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');

const PROBE = `(() => {
  const R = (el) => { const r = el.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.left); };
  const q = (s) => [...document.querySelectorAll(s)];
  const txt = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : null);
  const tabs = q('[role="tab"]').map((t) => ({
    label: txt(t.querySelector('span') || t).replace(/\\d+/g, '').trim(),
    selected: t.getAttribute('aria-selected'),
    raw: txt(t),
  }));
  const asides = q('aside').map((a) => ({ label: a.getAttribute('aria-label'), box: R(a), hidden: a.getBoundingClientRect().width === 0 }));
  const listItems = q('aside li').length;
  const firstRows = q('aside li').slice(0, 3).map((li) => txt(li).slice(0, 110));
  const h = q('h1,h2,h3').map((x) => txt(x)).filter(Boolean).slice(0, 12);
  const buttons = q('button').map((b) => txt(b)).filter(Boolean).slice(0, 24);
  const placeholders = q('[class*="items-center"][class*="justify-center"] p').map((p) => txt(p)).slice(0, 6);
  const thread = document.querySelector('[data-chat-thread], section[aria-label="Salas"], section[aria-label="Privados"]');
  return JSON.stringify({
    path: location.pathname + location.search.replace(/\\?embed=1&path=[^&]*/,''),
    tabs, asides, listItems, firstRows, headings: h,
    buttons, placeholders,
    threadBox: thread ? R(thread) : null,
    docW: document.documentElement.scrollWidth, viewport: innerWidth,
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    chatTabsPresent: q('[role="tablist"]').length,
  }, null, 1);
})()`;

async function login() {
  if ((await evaluate(`document.querySelector('[role="tablist"]') ? 'ok' : location.pathname`)) === 'ok') return;
  await evaluate(`(() => {
    const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const inputs = [...document.querySelectorAll('input')];
    if (inputs.length < 2) return;
    setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
    document.querySelector('form').requestSubmit();
  })()`);
  await wait(3500);
}

async function go(side, path, w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  const url = side === 'MAGIC'
    ? `${MAGIC}${path}`
    : `${V2}/__review?embed=1&path=${encodeURIComponent(path)}${path.includes('?') ? '&' : '?'}audit=full`;
  await send('Page.navigate', { url });
  await wait(2500);
  if (side === 'MAGIC') { await login(); await wait(1200); }
  else {
    for (let i = 0; i < 30; i++) { await wait(1000); if (await evaluate(`document.querySelector('[role="tablist"]') ? 1 : 0`).catch(() => 0)) break; }
    await wait(1200);
  }
}

const matrix = [
  ['/chat/salas', 1440, 900],
  ['/chat/salas/r0', 1440, 900],
  ['/chat/privados', 1440, 900],
  ['/chat/solicitudes', 1440, 900],
  ['/chat/salas', 390, 844],
  ['/chat/solicitudes', 390, 844],
];

for (const [path, w, h] of matrix) {
  for (const side of ['MAGIC', 'V2']) {
    await go(side, path, w, h);
    console.log(`\n===== ${side} ${path} ${w} =====`);
    console.log(await evaluate(PROBE));
  }
}

ws.close();
chrome.kill();

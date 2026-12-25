/**
 * FASE B — recon 3: hilo abierto (sala y privado) + móvil. Sólo medición.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9245;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-recon3')}`,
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
  const R = (el) => { const r = el.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.left) + ',' + Math.round(r.top); };
  const q = (s) => [...document.querySelectorAll(s)];
  const txt = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : null);
  const asides = q('aside').map((a) => ({ label: a.getAttribute('aria-label'), box: R(a) }));
  const head = q('h1,h2,h3').map((x) => txt(x)).filter(Boolean).slice(0, 14);
  const thread = document.querySelector('[data-chat-thread], section[aria-label="Salas"], section[aria-label="Privados"]');
  const msgs = q('[data-message-id], [data-chat-message], li[class*="max-w"]').length;
  const bubbles = q('[data-chat-thread] > div, section[aria-label] li').length;
  const composer = document.querySelector('textarea, [contenteditable="true"]');
  const composerBox = composer ? R(composer) : null;
  const buttons = q('button[aria-label], button').map((b) => txt(b) || b.getAttribute('aria-label')).filter(Boolean).slice(0, 28);
  const header = document.querySelector('[data-chat-header]');
  return JSON.stringify({
    path: location.pathname, viewport: innerWidth + 'x' + innerHeight,
    docW: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > innerWidth + 1,
    asides, head, threadBox: thread ? R(thread) : null,
    msgs, composerBox, headerBox: header ? R(header) : null,
    buttons, h: document.body.scrollHeight,
    bodyTop: document.body.getBoundingClientRect().top,
  }, null, 1);
})()`;

async function ensureLogin() {
  const p = await evaluate(`location.pathname`);
  if (!/entrar|login|auth/.test(p)) return;
  for (let i = 0; i < 3; i++) {
    const r = await evaluate(`(() => {
      const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const inputs = [...document.querySelectorAll('input')];
      if (inputs.length < 2) return 'no-inputs';
      setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
      document.querySelector('form').requestSubmit();
      return 'submitted';
    })()`);
    await wait(3000);
    if (r === 'submitted' && !/entrar/.test(await evaluate(`location.pathname`))) return;
  }
}

async function go(side, path, w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  const url = side === 'MAGIC' ? `${MAGIC}${path}` : `${V2}/__review?embed=1&path=${encodeURIComponent(path)}&audit=full&theme=light`;
  await send('Page.navigate', { url });
  await wait(2600);
  if (side === 'MAGIC') { await ensureLogin(); await wait(1500); }
  else {
    for (let i = 0; i < 30; i++) { await wait(800); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
    await wait(1400);
  }
}

async function dump(side, path, w, h) {
  await go(side, path, w, h);
  console.log(`\n===== ${side} ${path} ${w} =====`);
  console.log(await evaluate(PROBE));
}

await dump('MAGIC', '/chat/salas/principal', 1440, 900);
await dump('V2', '/chat/salas/r0', 1440, 900);
await dump('MAGIC', '/chat/privados/c1', 1440, 900);
await dump('V2', '/chat/privados/t0', 1440, 900);
await dump('MAGIC', '/chat/salas/principal', 390, 844);
await dump('V2', '/chat/salas/r0', 390, 844);
await dump('MAGIC', '/chat/solicitudes', 390, 844);
await dump('V2', '/chat/solicitudes', 390, 844);

ws.close();
chrome.kill();

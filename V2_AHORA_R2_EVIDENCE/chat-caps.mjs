/**
 * FASE B — capturas: sólo áreas con diferencia HIGH/MEDIUM.
 * 6 capturas (2 ya gastadas en Ahora ⇒ 8/10 del presupuesto).
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9246;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-caps')}`,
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

const COOKIES = `(() => {
  const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim()));
  if (b) { b.click(); return 'clicked'; }
  return 'none';
})()`;

async function loginMagic() {
  await send('Page.navigate', { url: `${MAGIC}/` });
  await wait(2500);
  await evaluate(COOKIES);
  await wait(600);
  await send('Page.navigate', { url: `${MAGIC}/entrar` });
  await wait(2500);
  for (let i = 0; i < 4; i++) {
    await evaluate(`(() => {
      const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      const inputs = [...document.querySelectorAll('input')];
      if (inputs.length < 2) return 'no-inputs';
      setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
      document.querySelector('form').requestSubmit();
      return 'submitted';
    })()`);
    await wait(3000);
    const p = await evaluate(`location.pathname`);
    console.log(`  login intento ${i + 1} → ${p}`);
    if (!/entrar/.test(p)) return;
  }
}

async function magicTo(path) {
  await send('Page.navigate', { url: `${MAGIC}${path}` });
  await wait(3000);
  const p = await evaluate(`location.pathname`);
  if (/entrar/.test(p)) { console.log('  !! login perdido'); return false; }
  await evaluate(COOKIES);
  await wait(800);
  return true;
}

async function v2To(path) {
  const q = new URLSearchParams({ embed: '1', path, audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 40; i++) { await wait(800); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1800);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(400);
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`  ${name}.png ${buf.length} B`);
}

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
}

// 1440: salas, solicitudes, hilo de sala
await viewport(1440, 900);
await loginMagic();
for (const path of ['/chat/salas', '/chat/solicitudes', '/chat/salas/principal']) {
  console.log(`MAGIC 1440 ${path}`);
  if (await magicTo(path)) await shot(`chat-magic-1440${path.replace(/\//g, '-')}`);
}
for (const path of ['/chat/salas', '/chat/solicitudes', '/chat/salas/r0']) {
  console.log(`V2 1440 ${path}`);
  await v2To(path);
  await shot(`chat-v2-1440${path.replace(/\//g, '-')}`);
}

// 390: salas
await viewport(390, 844);
for (const [side, path] of [['MAGIC', '/chat/salas'], ['V2', '/chat/salas']]) {
  console.log(`${side} 390 ${path}`);
  if (side === 'MAGIC') { if (!(await magicTo(path))) continue; }
  else await v2To(path);
  await shot(`chat-${side.toLowerCase()}-390-salas`);
}

ws.close();
chrome.kill();

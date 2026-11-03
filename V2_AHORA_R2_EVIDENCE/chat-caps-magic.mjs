/**
 * FASE B — capturas Magic. La sesión del prototipo vive en memoria: hay que
 * navegar por clics SPA, nunca con Page.navigate (un reload la pierde).
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9247;
const MAGIC = 'http://127.0.0.1:4395';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-caps2')}`,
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

const click = async (sel) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'no-el'; el.click(); return 'ok'; })()`);
const clickText = async (re) => evaluate(`(() => { const el = [...document.querySelectorAll('button')].find((x) => ${re}.test((x.textContent||'').trim())); if (!el) return 'no-el'; el.click(); return 'ok'; })()`);

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`  ${name}.png ${buf.length} B`);
  return buf.length;
}

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
  await wait(800);
}

// 1440 primero para que el login ocurra en escritorio
await viewport(1440, 900);
await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3000);
await clickText('/^(Aceptar todas|Sólo necesarias)$/');
await wait(600);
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
  console.log(`login intento ${i + 1} → ${p}`);
  if (!/entrar/.test(p)) break;
}

async function spa(path) {
  // navegación SPA: busca un enlace real de la app con ese href
  const r = await evaluate(`(() => {
    const a = [...document.querySelectorAll('a[href]')].filter((x) => x.getAttribute('href') === ${JSON.stringify(path)});
    if (!a.length) return 'no-link';
    a[a.length - 1].click();
    return 'ok';
  })()`);
  await wait(2200);
  return r + ' → ' + (await evaluate(`location.pathname`));
}

console.log('\n--- 1440 ---');
console.log('salas:', await spa('/chat/salas'));
await shot('chat-magic-1440-chat-salas');
console.log('solicitudes:', await spa('/chat/solicitudes'));
await shot('chat-magic-1440-chat-solicitudes');
console.log('sala→principal:', await spa('/chat/salas'), '|', await spa('/chat/salas/principal'));
await wait(1500);
await shot('chat-magic-1440-chat-salas-principal');

console.log('\n--- 390 ---');
await viewport(390, 844);
console.log('salas:', await spa('/chat/salas'));
await wait(1200);
await shot('chat-magic-390-salas');

console.log('\npath final:', await evaluate(`location.pathname`));
ws.close();
chrome.kill();

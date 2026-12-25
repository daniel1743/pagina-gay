/**
 * Re-captura: en Magic las pestañas son `role="tab"` (botones), no enlaces.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9248;
const MAGIC = 'http://127.0.0.1:4395';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-caps3')}`,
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
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3000);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim())); if (b) b.click(); })()`);
await wait(600);
await evaluate(`(() => {
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const inputs = [...document.querySelectorAll('input')];
  setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
  document.querySelector('form').requestSubmit();
})()`);
await wait(3500);
console.log('tras login:', await evaluate(`location.pathname`));

// ir a chat por el enlace de la nav lateral
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2500);
console.log('en chat:', await evaluate(`location.pathname`));

// clic en la pestaña Solicitudes (role=tab)
const r = await evaluate(`(() => {
  const t = [...document.querySelectorAll('[role="tab"]')].find((x) => /Solicitudes/.test(x.textContent||''));
  if (!t) return 'no-tab';
  t.click();
  return 'ok';
})()`);
await wait(2500);
console.log('tab:', r, '→', await evaluate(`location.pathname`));

const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
const buf = Buffer.from(res.result.data, 'base64');
writeFileSync(join(OUT, 'chat-magic-1440-chat-solicitudes.png'), buf);
console.log(`chat-magic-1440-chat-solicitudes.png ${buf.length} B`);

// estado de filas para el informe
console.log(await evaluate(`(() => {
  const txt = (el) => el ? el.textContent.replace(/\\s+/g,' ').trim() : null;
  return JSON.stringify({
    rows: [...document.querySelectorAll('aside li')].slice(0,4).map((li) => txt(li).slice(0,140)),
    explainer: [...document.querySelectorAll('h1,h2,h3,p')].map(txt).filter((t) => t && /Vence|expira|solicitud/i.test(t)).slice(0,8),
  }, null, 1);
})()`));

ws.close();
chrome.kill();

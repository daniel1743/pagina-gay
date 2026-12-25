/**
 * Complemento: contenido del hilo en Magic (selectores genéricos) y punto de
 * actividad en las filas de sala de ambas superficies. Sólo medición.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9251;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-mobile2')}`,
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
const evaluate = async (expr) => {
  const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails));
  return res.result?.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');

const CONTENT = `(() => {
  const t = document.body.innerText.replace(/\\s+/g, ' ');
  const q = (s) => document.querySelectorAll(s).length;
  // puntos de actividad en filas de sala: spans pequeños y redondos
  const dots = [...document.querySelectorAll('aside span, aside div')].filter((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.width <= 12 && r.height <= 12 && parseFloat(cs.borderRadius) >= 4 && /rgb/.test(cs.backgroundColor) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)';
  }).map((el) => ({ w: Math.round(el.getBoundingClientRect().width), bg: getComputedStyle(el).backgroundColor, label: el.getAttribute('aria-label') }));
  return JSON.stringify({
    path: location.pathname,
    has: {
      reply: /Confirmado/.test(t) && /Matías/.test(t),
      reactions: q('[aria-label="Reacciones"]') || (/🔥\\s*4|❤️\\s*[0-9]/.test(t) ? 1 : 0),
      sticker: /VAMOS|FUEGO/.test(t),
      moderation: /retirado por moderación/i.test(t),
      media: q('img') > 0,
      ownBubble: q('[class*="bubble-own"], [class*="bg-brand"]'),
      dayLabel: /\\bHoy\\b/.test(t),
      membersHeading: /En la sala/.test(t),
      roster: q('aside li'),
    },
    dots: dots.slice(0, 10),
    dotCount: dots.length,
    textHead: t.slice(0, 220),
  }, null, 1);
})()`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(700);
}

// ── V2 ──
await viewport(390, 844);
await send('Page.navigate', { url: `${V2}/__review?embed=1&path=/chat/salas&audit=full&theme=light` });
for (let i = 0; i < 40; i++) { await wait(800); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
await wait(1800);
console.log('=== V2 rooms dots/rows 390 ===');
console.log(await evaluate(CONTENT));

await send('Page.navigate', { url: `${V2}/__review?embed=1&path=/chat/salas/r0&audit=full&theme=light` });
for (let i = 0; i < 40; i++) { await wait(800); if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; }
await wait(1500);
console.log('=== V2 thread content 390 ===');
console.log(await evaluate(CONTENT));

// ── MAGIC ──
await viewport(390, 844);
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
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2200);
console.log('magic chat →', await evaluate(`location.pathname`));
console.log('=== MAGIC rooms dots/rows 390 ===');
console.log(await evaluate(CONTENT));

await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas/principal"]')]; if (a.length) a[0].click(); })()`);
await wait(2500);
console.log('magic thread →', await evaluate(`location.pathname`));
console.log('=== MAGIC thread content 390 ===');
console.log(await evaluate(CONTENT));

ws.close();
chrome.kill();

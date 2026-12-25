/**
 * Navegación por toque real, caja del bottom nav y estrés del compositor.
 * Sin enviar nada: sólo estado local del textarea.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9252;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-mobile3')}`,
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

const R = `(el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), t: Math.round(r.top), b: Math.round(r.bottom) }; }`;

async function open(url, readyExpr, w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url });
  for (let i = 0; i < 45; i++) { await wait(800); if (await evaluate(readyExpr).catch(() => 0)) break; }
  await wait(1500);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(400);
}

// 1) navegación por toque en la lista de salas
await open(`${V2}/__review?embed=1&path=/chat/salas&audit=full&theme=light`, `document.querySelector('[data-chat-layout] li a') ? 1 : 0`, 390, 844);
console.log('rooms:', JSON.stringify(await evaluate(`(() => { const R = ${R};
  const rows = [...document.querySelectorAll('aside li a')];
  const nav = [...document.querySelectorAll('nav')].map((n) => ({ label: n.getAttribute('aria-label'), box: R(n) })).filter((n) => n.box.t > innerHeight * 0.6);
  return { rows: rows.length, firstRow: rows[0] ? R(rows[0]) : null, nav, docH: document.body.scrollHeight, vh: innerHeight, docW: document.documentElement.scrollWidth };
})()`)));
const clicked = await evaluate(`(() => { const a = document.querySelector('aside li a'); if (!a) return 'no-row'; a.click(); return 'ok'; })()`);
await wait(1800);
console.log('click row →', clicked, JSON.stringify(await evaluate(`(() => { const R = ${R};
  const thread = document.querySelector('[data-chat-thread]');
  const aside = document.querySelector('aside[aria-label="Conversaciones"]');
  const back = document.querySelector('[aria-label="Volver"]');
  return {
    hasThread: !!thread, thread: thread ? R(thread) : null,
    listHidden: aside ? aside.getBoundingClientRect().width === 0 : null,
    back: back ? R(back) : null,
    docW: document.documentElement.scrollWidth, vw: innerWidth,
  };
})()`)));

// 2) estrés del compositor: palabra larga sin espacios
console.log('composer stress:', JSON.stringify(await evaluate(`(() => { const R = ${R};
  const ta = document.querySelector('form textarea');
  if (!ta) return { err: 'no textarea' };
  const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ta), 'value');
  d.set.call(ta, 'a'.repeat(90) + ' https://ejemplo.cl/' + 'b'.repeat(60));
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  const form = ta.closest('form');
  return {
    form: R(form), ta: R(ta),
    taScrollW: ta.scrollWidth, taClientW: ta.clientWidth,
    docW: document.documentElement.scrollWidth, vw: innerWidth,
    formOverflows: form.getBoundingClientRect().right > innerWidth + 1,
    hiddenBelow: ta.scrollWidth > ta.clientWidth + 1,
  };
})()`)));
await wait(600);
console.log('tras escribir:', JSON.stringify(await evaluate(`(() => { const R = ${R};
  const form = document.querySelector('form'); const ta = form && form.querySelector('textarea');
  return { form: form ? R(form) : null, docW: document.documentElement.scrollWidth, vh: innerHeight, composerBottomGap: form ? innerHeight - Math.round(form.getBoundingClientRect().bottom) : null };
})()`)));

// 3) 360: lo mismo en la lista (bottom nav)
await open(`${V2}/__review?embed=1&path=/chat/salas&audit=full&theme=light`, `document.querySelector('aside li a') ? 1 : 0`, 360, 800);
console.log('360 rooms:', JSON.stringify(await evaluate(`(() => { const R = ${R};
  const nav = [...document.querySelectorAll('nav')].map((n) => ({ label: n.getAttribute('aria-label'), box: R(n) })).filter((n) => n.box.t > innerHeight * 0.6);
  const lastRow = [...document.querySelectorAll('aside li a')].pop();
  return { nav, lastRow: lastRow ? R(lastRow) : null, docH: document.body.scrollHeight, vh: innerHeight, docW: document.documentElement.scrollWidth };
})()`)));

ws.close();
chrome.kill();

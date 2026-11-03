/**
 * Complemento: umbral real del swipe, long press, solape picker↔compositor,
 * safe area del action sheet y tonos de sticker del picker.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9263;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk2')}`,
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
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 300));
  return res.result?.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');

const H = `
const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
const t2 = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : '');
`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(600);
}
async function go(w, h) {
  await viewport(w, h);
  const q = new URLSearchParams({ embed: '1', path: '/chat/salas/r0', audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1000);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(500);
}

// ── A. picker vs compositor ──
for (const [w, h] of [[360, 800], [390, 844], [430, 932]]) {
  await go(w, h);
  await evaluate(`document.querySelector('button[aria-label="Stickers Chactivo"]').click()`);
  await wait(600);
  console.log(`\n=== picker vs composer ${w} ===`);
  console.log(await evaluate(`(() => { ${H}
    const dlg = document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]');
    const btn = document.querySelector('button[aria-label="Stickers Chactivo"]');
    const form = document.querySelector('form');
    const ta = document.querySelector('textarea');
    const d = dlg ? R(dlg) : null; const t = ta ? R(ta) : null; const f = form ? R(form) : null;
    const overlap = d && t ? Math.max(0, d.b - t.t) : null;
    return JSON.stringify({ picker: d, stickerBtn: btn ? R(btn) : null, form: f, textarea: t,
      overlapWithTextarea: overlap, overlapPct: overlap !== null && t ? Math.round((overlap / t.h) * 100) : null,
      pickerAboveButton: d && btn ? Math.round(btn.getBoundingClientRect().top - d.b) : null,
      docW: document.documentElement.scrollWidth, vw: innerWidth }, null, 1);
  })()`));
}

// ── B. umbral ──
await go(390, 844);
console.log('\n=== umbral de swipe ===');
const box = JSON.parse(await evaluate(`(() => { ${H}
  const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /Llegando en diez minutos/.test(x.textContent));
  li.scrollIntoView({ block: 'center' });
  const r = li.getBoundingClientRect();
  return JSON.stringify({ l: Math.round(r.left), t: Math.round(r.top), h: Math.round(r.height) });
})()`));
await wait(400);
const swipeRight = async (dist) => {
  const x = box.l + 20, y = box.t + 20;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dist * i) / 8, y }] }); await wait(20); }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(450);
  return evaluate(`/Respondiendo a/.test(document.body.innerText)`);
};
for (const dist of [40, 50, 54, 58, 64]) {
  const armed = await swipeRight(dist);
  console.log(`  swipe ${dist}px → reply=${armed}`);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Cancelar respuesta/.test(x.getAttribute('aria-label') || '')); b?.click(); })()`);
  await wait(300);
}

// ── C. long press ──
console.log('\n=== long press ===');
for (const hold of [280, 620]) {
  const b2 = JSON.parse(await evaluate(`(() => { ${H}
    const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent));
    li.scrollIntoView({ block: 'center' });
    const r = li.getBoundingClientRect();
    return JSON.stringify({ l: Math.round(r.left), t: Math.round(r.top), h: Math.round(r.height) });
  })()`));
  await wait(400);
  const x = b2.l + 60, y = b2.t + 20;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await wait(hold);
  const duringHold = await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(600);
  const afterRelease = await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`);
  console.log(`  hold ${hold}ms → durante=${duringHold}, tras soltar=${afterRelease}`);
  await evaluate(`(() => { const b = document.querySelector('[aria-label="Cerrar"], [aria-label="Close"]'); if (b) b.click(); })()`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await wait(500);
}

// ── D. action sheet: safe area y filas ──
await evaluate(`(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent)); li.scrollIntoView({ block: 'center' }); (li.querySelector('div[class*="shadow-e1"]') || li).click(); })()`);
await wait(700);
console.log('\n=== action sheet 390 ===');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const cs = dlg ? getComputedStyle(dlg) : null;
  const rows = dlg ? [...dlg.querySelectorAll('button')].map((b) => ({ label: b.getAttribute('aria-label') || t2(b).slice(0, 20), box: R(b) })) : [];
  return JSON.stringify({ sheet: dlg ? R(dlg) : null, padBottom: cs ? cs.paddingBottom : null, padTop: cs ? cs.paddingTop : null,
    minRowH: rows.length ? Math.min(...rows.map((r) => r.box.h)) : null, rowCount: rows.length,
    rows: rows.map((r) => r.label).slice(0, 12) }, null, 1);
})()`));
// copiar
console.log('copiar →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => /Copiar mensaje/.test(x.textContent)); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(600);
console.log('notice:', await evaluate(`(() => (document.body.innerText.match(/Mensaje copiado[^\\n]*/) || [])[0] || null)()`));

// ── E. tonos del picker (4 categorías) ──
await evaluate(`document.querySelector('button[aria-label="Stickers Chactivo"]').click()`);
await wait(600);
console.log('\n=== tonos del picker ===');
console.log(await evaluate(`(() => {
  const labels = ['Orgullo', 'Fuego', 'Ahora', 'Una chela'];
  const out = labels.map((name) => {
    const b = [...document.querySelectorAll('[role="dialog"][aria-label="Stickers Chactivo"] button')].find((x) => (x.getAttribute('aria-label') || '').endsWith(' ' + name));
    if (!b) return { name, missing: true };
    const art = b.querySelector('[role="img"] span');
    const cs = art ? getComputedStyle(art) : null;
    const stripes = art ? art.querySelectorAll(':scope > span > span').length : 0;
    return { name, bg: cs ? cs.backgroundColor : null, radius: cs ? cs.borderRadius : null, border: cs ? cs.borderTopWidth + ' ' + cs.borderTopColor : null, transform: cs ? cs.transform : null };
  });
  return JSON.stringify(out, null, 1);
})()`));

ws.close();
chrome.kill();

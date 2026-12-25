/**
 * Magic (autoridad): picker, menús de mensaje, swipe y desktop.
 * Sólo lectura. Sesión en memoria: login una vez, luego clics SPA.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9262;
const MAGIC = 'http://127.0.0.1:4395';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stkmagic2')}`,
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
const bg = (el) => { const c = getComputedStyle(el).backgroundColor; return /rgba\\(0, 0, 0, 0\\)/.test(c) ? null : c; };
const chain = (el, n = 5) => { const out = []; let p = el; for (let i = 0; i < n && p; i++) { if (i) p = p.parentElement; if (!p) break; out.push({ tag: p.tagName.toLowerCase(), bg: bg(p), radius: getComputedStyle(p).borderRadius, cls: (typeof p.className === 'string' ? p.className : '').split(/\\s+/).slice(0,4).join('.') }); } return out; };
const msgs = () => [...document.querySelectorAll('.cursor-pointer')].map((el) => ({ el, box: R(el), text: t2(el).slice(0, 50), bgBelow: (() => { const c = el.querySelector('div,span'); return c ? bg(c) : null; })() }));
const overs = () => { const vw = innerWidth, out = []; for (const el of document.querySelectorAll('body *')) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; if (r.right > vw + 1) { if (getComputedStyle(el).overflowX !== 'visible') continue; out.push({ sel: el.tagName.toLowerCase() + '.' + (typeof el.className === 'string' ? el.className.split(/\\s+/).slice(0,3).join('.') : ''), r: Math.round(r.right) }); } } return out.slice(0, 5); };
`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(900);
}
async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`  📸 ${name}.png ${buf.length} B`);
}
async function touch(x, y, dx, dy, steps = 6) {
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= steps; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / steps, y: y + (dy * i) / steps }] }); await wait(25); }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(500);
}

await viewport(390, 844);
await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3500);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim())); if (b) b.click(); })()`);
await wait(700);
await evaluate(`(() => {
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const inputs = [...document.querySelectorAll('input')];
  setVal(inputs[0], 'visualqa@chactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
  document.querySelector('form').requestSubmit();
})()`);
await wait(4000);
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2500);
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas/principal"]')]; if (a.length) a[0].click(); })()`);
await wait(3000);
console.log('en hilo:', await evaluate(`location.pathname`));

// ── inventario de mensajes ──
console.log('\n=== M1 inventario ===');
console.log(await evaluate(`(() => { ${H}
  return JSON.stringify(msgs().map((m) => ({ text: m.text, box: m.box, bgBelow: m.bgBelow })), null, 1);
})()`));

// ── picker Magic ──
console.log('\n=== M2 picker Magic 390 ===');
await evaluate(`(() => { const b = document.querySelector('button[aria-label="Emojis y stickers"]'); if (b) b.click(); })()`);
await wait(900);
console.log(await evaluate(`(() => { ${H}
  const b = document.querySelector('button[aria-label="Emojis y stickers"]');
  const all = [...document.querySelectorAll('[aria-label^="Sticker "]')].filter((e) => e.getBoundingClientRect().width > 0);
  const small = all.filter((e) => { const r = e.getBoundingClientRect(); return r.width < 100; });
  let panel = small[0] ? small[0].parentElement : null;
  for (let i = 0; i < 7 && panel; i++) { if (panel.querySelectorAll('[aria-label^="Sticker "]').length > 10) break; panel = panel.parentElement; }
  const btns = panel ? [...panel.querySelectorAll('button')].map((x) => ({ label: x.getAttribute('aria-label') || t2(x).slice(0, 24), box: R(x) })) : [];
  return JSON.stringify({
    expanded: b ? b.getAttribute('aria-expanded') : null,
    inThread: all.length - small.length, inPanel: small.length,
    stickerBox: small[0] ? R(small[0]) : null,
    panel: panel ? R(panel) : null,
    panelText: panel ? t2(panel).slice(0, 140) : null,
    withinViewport: panel ? (R(panel).l >= 0 && R(panel).r <= innerWidth && R(panel).b <= innerHeight) : null,
    samples: small.slice(0, 5).map((x) => x.getAttribute('aria-label')),
    controlCount: btns.length, controls: btns.slice(0, 6),
    minControl: btns.length ? { w: Math.min(...btns.map((g) => g.box.w)), h: Math.min(...btns.map((g) => g.box.h)) } : null,
    docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, vw: innerWidth, overs: overs(),
  }, null, 1);
})()`));
await evaluate(`(() => { const b = document.querySelector('button[aria-label="Emojis y stickers"]'); if (b) b.click(); })()`);
await wait(500);

// ── menú ajena (tap) ──
console.log('\n=== M3 menú ajeno: tap ===');
console.log(await evaluate(`(() => { ${H}
  const list = msgs().filter((m) => m.bgBelow && /rgb/.test(m.bgBelow));
  const other = list.find((m) => m.box.l < innerWidth / 2 - 20);
  if (!other) return 'no-target';
  other.el.click();
  return JSON.stringify({ clicked: other.text, box: other.box, bgBelow: other.bgBelow });
})()`));
await wait(900);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const btns = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0 && !b.closest('form'));
  return JSON.stringify({
    dialog: dlg ? R(dlg) : null, dialogText: dlg ? t2(dlg).slice(0, 260) : null,
    reactionLabels: btns.map((b) => b.getAttribute('aria-label')).filter((l) => l && /emoji|reacc|\u2764|\u{1F602}|reaction/i.test(l)),
    rows: btns.map((b) => b.getAttribute('aria-label') || t2(b)).filter((x) => x && x.length > 3).slice(0, 20),
    docW: document.documentElement.scrollWidth,
  }, null, 1);
})()`));
await shot('stk-magic-390-menu');

// ── más ──
console.log('More →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); if (!dlg) return 'no-dlg'; const btns = [...dlg.querySelectorAll('button')]; const b = btns[btns.length - 1]; if (!b) return 'no-btn'; b.click(); return 'ok:' + (b.textContent || '').trim(); })()`));
await wait(700);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  return JSON.stringify({ text: dlg ? t2(dlg).slice(0, 300) : null, rows: dlg ? [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean) : null }, null, 1);
})()`));
// cerrar
await evaluate(`(() => { const b = document.querySelector('[aria-label="Cerrar"], [aria-label="Close"]'); if (b) b.click(); })()`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(600);

// ── menú propia ──
console.log('\n=== M4 menú propio: tap ===');
console.log(await evaluate(`(() => { ${H}
  const list = msgs().filter((m) => m.bgBelow && /rgb/.test(m.bgBelow));
  const own = list.find((m) => m.box.r > innerWidth / 2 + 20 && m.box.w > 40);
  if (!own) return 'no-own';
  own.el.click();
  return JSON.stringify({ clicked: own.text, box: own.box, bgBelow: own.bgBelow });
})()`));
await wait(900);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  return JSON.stringify({ dialog: dlg ? R(dlg) : null, dialogText: dlg ? t2(dlg).slice(0, 260) : null, rows: dlg ? [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean) : null }, null, 1);
})()`));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(500);

// ── swipe recibido: 40 y 80 ──
console.log('\n=== M5 swipe ===');
const g = JSON.parse(await evaluate(`(() => { ${H}
  const list = msgs().filter((m) => m.bgBelow && /rgb/.test(m.bgBelow) && m.box.t > 60 && m.box.b < innerHeight - 70);
  const other = list.find((m) => m.box.l < innerWidth / 2 - 20);
  const own = list.find((m) => m.box.r > innerWidth / 2 + 20);
  return JSON.stringify({ other: other ? other.box : null, own: own ? own.box : null, visible: list.length });
})()`));
console.log('geom:', JSON.stringify(g));
const replyState = `(() => ({ reply: /Respondiendo|Responder/i.test(document.body.innerText), menu: !!document.querySelector('[role="dialog"], [aria-modal="true"]'), docW: document.documentElement.scrollWidth }))()`;
if (g.other) {
  const y = g.other.t + Math.min(30, g.other.h / 2);
  const x = g.other.l + 20;
  await touch(x, y, 40, 0);
  console.log('recv +40:', JSON.stringify(await evaluate(replyState)));
  await touch(x, y, 80, 0);
  console.log('recv +80:', JSON.stringify(await evaluate(replyState)));
  await evaluate(`(() => { const b = document.querySelector('[aria-label*="Cancelar"], [aria-label*="cancelar"]'); if (b) b.click(); })()`);
  await wait(400);
}
if (g.own) {
  const y = g.own.t + Math.min(30, g.own.h / 2);
  const x = g.own.r - 20;
  await touch(x, y, -80, 0);
  console.log('own -80:', JSON.stringify(await evaluate(replyState)));
}

// ── desktop ──
await viewport(1440, 900);
await wait(900);
console.log('\n=== M6 desktop 1440 ===');
console.log(await evaluate(`(() => { ${H}
  const stickers = [...document.querySelectorAll('[aria-label^="Sticker "]')].filter((e) => e.getBoundingClientRect().width > 0);
  return JSON.stringify({ docW: document.documentElement.scrollWidth, vw: innerWidth, stickers: stickers.map((s) => ({ label: s.getAttribute('aria-label'), box: R(s) })) });
})()`));
console.log(await evaluate(`(() => { ${H}
  const list = msgs().filter((m) => m.bgBelow && /rgb/.test(m.bgBelow));
  const other = list.find((m) => m.box.l < innerWidth / 2 - 20);
  if (!other) return 'no-target';
  other.el.click();
  return 'clicked';
})()`));
await wait(900);
await shot('stk-magic-1440-menu');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  return JSON.stringify({ dialog: dlg ? R(dlg) : null, rows: dlg ? [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean) : null, docW: document.documentElement.scrollWidth }, null, 1);
})()`));
// escape desktop
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(500);
console.log('escape desktop →', await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`));

// ── captura móvil sticker ──
await viewport(390, 844);
await wait(900);
await evaluate(`(() => { const s = [...document.querySelectorAll('*')].find((e) => /overflow-y-auto/.test(e.className||'') && e.scrollHeight > e.clientHeight); if (s) s.scrollTop = s.scrollHeight; })()`);
await wait(700);
await shot('stk-magic-390-sticker');

ws.close();
chrome.kill();

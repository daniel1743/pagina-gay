/**
 * GATE — stickers + interacciones de mensaje (V2 review).
 * Sólo lectura y estado local del harness. Mide, no concluye.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9260;
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk')}`,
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

const HELP = `
const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
const txt = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : '');
const bgOf = (el) => { const c = getComputedStyle(el).backgroundColor; return /rgba\\(0, 0, 0, 0\\)|transparent/.test(c) ? null : c; };
const chainBg = (el, n = 6) => { const out = []; let p = el; for (let i = 0; i < n && p; i++) { if (i) p = p.parentElement; if (!p) break; out.push({ tag: p.tagName.toLowerCase(), bg: bgOf(p), radius: getComputedStyle(p).borderRadius, cls: (typeof p.className === 'string' ? p.className : '').split(/\\s+/).slice(0, 4).join('.') }); } return out; };
`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(600);
}
async function go(path, w, h) {
  await viewport(w, h);
  const q = new URLSearchParams({ embed: '1', path, audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1200);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(300);
  if (path.includes('/salas')) { for (let i = 0; i < 25; i++) { if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; await wait(500); } }
  await wait(700);
}
async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`  📸 ${name}.png ${buf.length} B`);
}
async function touch(x, y, dx, dy, steps = 6, holdMs = 0) {
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  if (holdMs) await wait(holdMs);
  for (let i = 1; i <= steps; i++) {
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / steps, y: y + (dy * i) / steps }] });
    await wait(25);
  }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(450);
}

const OVERS = `(() => {
  const vw = innerWidth, out = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1) { if (getComputedStyle(el).overflowX !== 'visible') continue; out.push({ sel: el.tagName.toLowerCase() + '.' + (typeof el.className === 'string' ? el.className.split(/\\s+/).slice(0,3).join('.') : ''), r: Math.round(r.right) }); }
  }
  return JSON.stringify({ vw, docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, offenders: out.slice(0, 6) });
})()`;

// ─────────── 1. STICKER EN EL HILO · 390 ───────────
await go('/chat/salas/r0', 390, 844);
console.log('\n=== A1 sticker en hilo 390 ===');
console.log(await evaluate(`(() => { ${HELP}
  const stickers = [...document.querySelectorAll('[role="img"][aria-label^="Sticker "]')];
  const first = stickers[0];
  const li = first ? first.closest('li') : null;
  const bubble = first ? first.closest('[class*="rounded-[18px]"], [class*="rounded-\\[18px\\]"]') : null;
  const times = li ? [...li.querySelectorAll('time')].map((t) => ({ t: txt(t), box: R(t) })) : [];
  return JSON.stringify({
    stickerCount: stickers.length,
    labels: stickers.map((s) => s.getAttribute('aria-label')),
    stickerBox: first ? R(first) : null,
    innerTransform: first ? getComputedStyle(first.firstElementChild).transform : null,
    innerRadius: first ? getComputedStyle(first.firstElementChild).borderRadius : null,
    innerBorder: first ? getComputedStyle(first.firstElementChild).borderWidth + ' ' + getComputedStyle(first.firstElementChild).borderColor : null,
    innerBg: first ? getComputedStyle(first.firstElementChild).backgroundColor : null,
    chain: first ? chainBg(first, 7) : null,
    insideBubble: !!bubble,
    bubbleBox: bubble ? R(bubble) : null,
    liClass: li ? li.className : null,
    liBox: li ? R(li) : null,
    imgInLi: li ? li.querySelectorAll('img').length : null,
    times, timeCount: times.length,
    docW: document.documentElement.scrollWidth, vw: innerWidth,
    allStickersInPicker: null,
  }, null, 1);
})()`));

// ─────────── 2. PICKER · 390 ───────────
const openPicker = async () => evaluate(`(() => { const b = document.querySelector('button[aria-label="Stickers Chactivo"]'); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`);
console.log('\n=== A2 picker 390 ===');
console.log('open →', await openPicker());
await wait(500);
console.log(await evaluate(`(() => { ${HELP}
  const dlg = document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]');
  const grid = dlg ? dlg.querySelector('.grid') : null;
  const btns = dlg ? [...dlg.querySelectorAll('button')] : [];
  const sizes = btns.map((b) => R(b));
  return JSON.stringify({
    open: !!dlg, box: dlg ? R(dlg) : null, withinViewport: dlg ? (R(dlg).l >= 0 && R(dlg).r <= innerWidth && R(dlg).t >= 0 && R(dlg).b <= innerHeight) : null,
    headerCount: dlg ? txt(dlg.querySelector('span.text-fg')) + ' / ' + txt(dlg.querySelectorAll('span')[1]) : null,
    countText: dlg ? [...dlg.querySelectorAll('span')].map((s) => txt(s)).filter((t) => /^\\d+$/.test(t)) : null,
    buttonCount: btns.length, minW: sizes.length ? Math.min(...sizes.map((s) => s.w)) : null, minH: sizes.length ? Math.min(...sizes.map((s) => s.h)) : null,
    gridScrollH: grid ? grid.scrollHeight : null, gridClientH: grid ? grid.clientHeight : null,
    composerCovered: dlg ? (() => { const f = document.querySelector('form'); const d = R(dlg); const c = f ? R(f) : null; return c ? d.b > c.t : null; })() : null,
    docW: document.documentElement.scrollWidth, vw: innerWidth, bodyW: document.body.scrollWidth,
    offenders: JSON.parse(${OVERS}).offenders,
    categories: (() => { const ids = btns.map((b) => b.getAttribute('aria-label')); return { first: ids.slice(0, 6), sample: [ids[0], ids[5], ids[16], ids[40]] }; })(),
  }, null, 1);
})()`));

// seleccionar el 4º sticker (categoría distinta) y comprobar cierre + aviso
console.log('select 4th →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]'); const b = dlg ? dlg.querySelectorAll('.grid button')[3] : null; if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(600);
console.log(await evaluate(`(() => ({ live: [...document.querySelectorAll('[aria-live]')].map((n) => n.textContent.trim()).filter(Boolean), pickerOpen: !!document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]') }))()`));

// overflow con picker abierto en 360 y 430
for (const [w, h] of [[360, 800], [430, 932]]) {
  await go('/chat/salas/r0', w, h);
  await openPicker();
  await wait(500);
  console.log(`\n=== A3 picker overflow ${w} ===`);
  console.log(await evaluate(`(() => { ${HELP}
    const dlg = document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]');
    return JSON.stringify({ w: innerWidth, box: dlg ? R(dlg) : null, docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, offenders: JSON.parse(${OVERS}).offenders }, null, 1);
  })()`));
  await evaluate(`(() => { const b = document.querySelector('button[aria-label="Stickers Chactivo"]'); if (b) b.click(); })()`);
  await wait(300);
}

// ─────────── 3. MENÚ PROPIO · 390 ───────────
await go('/chat/salas/r0', 390, 844);
const clickOwnText = `(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /Les dejo una foto/.test(x.textContent)); if (!li) return 'no-li'; const t = li.querySelector('[class*="bg-brand"]') || li; t.click(); return 'ok'; })()`;
console.log('\n=== B1 menú propio 390 ===');
console.log('click →', await evaluate(clickOwnText));
await wait(700);
await shot('stk-v2-390-menu-own');
console.log(await evaluate(`(() => { ${HELP}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const btns = dlg ? [...dlg.querySelectorAll('button')] : [];
  return JSON.stringify({
    open: !!dlg, title: dlg ? txt(dlg.querySelector('h2, [id*="title"]')) : null, box: dlg ? R(dlg) : null,
    reactionLabels: btns.map((b) => b.getAttribute('aria-label')).filter((l) => l && l.startsWith('Reaccionar')),
    reactionSizes: btns.filter((b) => (b.getAttribute('aria-label') || '').startsWith('Reaccionar')).map((b) => R(b)),
    rows: btns.map((b) => txt(b)).filter(Boolean),
    replyRow: /Responder|Respuesta/i.test(txt(dlg)),
    docW: document.documentElement.scrollWidth,
  }, null, 1);
})()`));

// quick reaction ❤️
console.log('react ❤️ →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Reaccionar con ❤️'); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(600);
console.log(await evaluate(`(() => ({ menuOpen: !!document.querySelector('[role="dialog"], [aria-modal="true"]'), reactions: [...document.querySelectorAll('[aria-label="Reacciones"]')].map((n) => n.textContent.trim()) }))()`));

// menú propio: eliminar para todos
console.log('delete →', await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /Les dejo una foto/.test(x.textContent)); if (!li) return 'no-li'; (li.querySelector('[class*="bg-brand"]') || li).click(); return 'ok'; })()`));
await wait(700);
console.log(await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => /Eliminar para todos/.test(x.textContent)); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(600);
console.log(await evaluate(`(() => ({ deleted: /Mensaje eliminado \\(solo revisión\\)/.test(document.body.innerText), menuOpen: !!document.querySelector('[role="dialog"], [aria-modal="true"]') }))()`));

// ─────────── 4. MENÚ AJENO · 390 + Más ───────────
await go('/chat/salas/r0', 390, 844);
console.log('\n=== B2 menú ajeno 390 ===');
console.log('click →', await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /buena onda y respeto/.test(x.textContent)); if (!li) return 'no-li'; const b = li.querySelector('div[class*="shadow-e1"]') || li; b.click(); return 'ok'; })()`));
await wait(700);
console.log(await evaluate(`(() => { ${HELP}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const btns = dlg ? [...dlg.querySelectorAll('button')] : [];
  return JSON.stringify({ open: !!dlg, rows: btns.map((b) => txt(b)).filter(Boolean), box: dlg ? R(dlg) : null }, null, 1);
})()`));
console.log('Más →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => x.getAttribute('aria-expanded') === 'false'); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(500);
console.log(await evaluate(`(() => { ${HELP}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const btns = dlg ? [...dlg.querySelectorAll('button')] : [];
  return JSON.stringify({ rows: btns.map((b) => txt(b)).filter(Boolean), expanded: dlg ? btns.map((b) => b.getAttribute('aria-expanded')).filter(Boolean) : null, docW: document.documentElement.scrollWidth }, null, 1);
})()`));
// Ver perfil
console.log('perfil →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => /Ver perfil/.test(x.textContent)); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(1200);
console.log('path tras perfil:', await evaluate(`location.pathname + location.search`));
console.log('pantalla tras perfil:', await evaluate(`(() => ({ hash: location.hash, text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 160), back: !!document.querySelector('[aria-label="Volver"]') }))()`));

// ─────────── 5. DISMISS: fuera y Escape ───────────
await go('/chat/salas/r0', 390, 844);
await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /buena onda y respeto/.test(x.textContent)); (li.querySelector('div[class*="shadow-e1"]') || li).click(); })()`);
await wait(700);
console.log('\n=== B3 dismiss ===');
console.log('escape →', JSON.stringify(await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); dlg?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; })()`)));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(600);
console.log('tras Escape:', await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`));
await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /buena onda y respeto/.test(x.textContent)); (li.querySelector('div[class*="shadow-e1"]') || li).click(); })()`);
await wait(700);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 20, y: 120, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 20, y: 120, button: 'left', clickCount: 1 });
await wait(600);
console.log('tras clic fuera:', await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`));

// ─────────── 6. SWIPE ───────────
await go('/chat/salas/r0', 390, 844);
console.log('\n=== C1 swipe ===');
const geom = await evaluate(`(() => { ${HELP}
  const lis = [...document.querySelectorAll('[data-chat-scroller] li')];
  const recv = lis.find((x) => /Llegando en diez minutos/.test(x.textContent));
  const own = lis.find((x) => /te esperamos en la entrada/.test(x.textContent));
  recv?.scrollIntoView({ block: 'center' });
  return JSON.stringify({ recv: recv ? R(recv) : null, own: own ? R(own) : null, scrollTop: document.querySelector('[data-chat-scroller]').scrollTop });
})()`);
await wait(500);
const geom2 = await evaluate(`(() => { ${HELP}
  const lis = [...document.querySelectorAll('[data-chat-scroller] li')];
  const recv = lis.find((x) => /Llegando en diez minutos/.test(x.textContent));
  const own = lis.find((x) => /te esperamos en la entrada/.test(x.textContent));
  return JSON.stringify({ recv: recv ? R(recv) : null, own: own ? R(own) : null });
})()`);
console.log('geom tras scrollIntoView:', geom2);
console.log('geom:', geom);
const g = JSON.parse(geom2);
const replyState = `(() => ({ reply: /Respondiendo a/.test(document.body.innerText), composerH: document.querySelector('form')?.offsetHeight, menu: !!document.querySelector('[role="dialog"], [aria-modal="true"]'), docW: document.documentElement.scrollWidth }))()`;

// recibido → derecha, corto (40)
await touch(g.recv.l + 40, g.recv.t + Math.min(20, g.recv.h / 2), 40, 0);
console.log('recv +40:', JSON.stringify(await evaluate(replyState)));
// recibido → derecha, 80 (debe armar)
{
  const x = g.recv.l + 30, y = g.recv.t + Math.min(20, g.recv.h / 2);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 6; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (80 * i) / 6, y }] }); await wait(25); }
  const mid = await evaluate(`(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /Llegando en diez minutos/.test(x.textContent)); return li ? getComputedStyle(li).transform : null; })()`);
  console.log('transform a mitad:', mid);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(500);
}
console.log('recv +80:', JSON.stringify(await evaluate(replyState)));
// propio → izquierda, 80
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Cancelar respuesta/.test(x.getAttribute('aria-label') || '')); b?.click(); })()`);
await wait(300);
{
  const y = g.own.t + Math.min(20, g.own.h / 2);
  const x = g.own.r - 30;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 6; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - (80 * i) / 6, y }] }); await wait(25); }
  const mid = await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /Sí, te esperamos/.test(x.textContent)); return li ? getComputedStyle(li).transform : null; })()`);
  console.log('own transform a mitad:', mid);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(500);
}
console.log('own -80:', JSON.stringify(await evaluate(replyState)));
console.log('reply preview text:', await evaluate(`(() => (document.body.innerText.match(/Respondiendo a[^\\n]*/) || [])[0] || null)()`));
// swipe vertical sigue scrolleando
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Cancelar respuesta/.test(x.getAttribute('aria-label') || '')); b?.click(); })()`);
await wait(300);
{
  await evaluate(`(() => { document.querySelector('[data-chat-scroller]').scrollTop = 0; })()`);
  await wait(400);
  const box = JSON.parse(await evaluate(`(() => { const R = (el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }; const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /Confirmado/.test(x.textContent)); return JSON.stringify(li ? R(li) : null); })()`));
  const st0 = await evaluate(`document.querySelector('[data-chat-scroller]').scrollTop`);
  const y = box.t + 20;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.l + 60, y }] });
  for (let i = 1; i <= 6; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: box.l + 60, y: y - (120 * i) / 6 }] }); await wait(25); }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(700);
  const st1 = await evaluate(`document.querySelector('[data-chat-scroller]').scrollTop`);
  console.log('scroll vertical:', JSON.stringify({ st0, st1, reply: !!(await evaluate(`/Respondiendo a/.test(document.body.innerText)`)) }));
}

// ─────────── 7. OVERFLOW móvil tras todo ───────────
for (const [w, h] of [[360, 800], [390, 844], [430, 932]]) {
  await go('/chat/salas/r0', w, h);
  console.log(`\n=== D1 overflow hilo ${w} ===`);
  console.log(await evaluate(`(() => { ${HELP}
    const sticker = document.querySelector('[role="img"][aria-label^="Sticker "]');
    return JSON.stringify({ vw: innerWidth, docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, sticker: sticker ? R(sticker) : null, offenders: JSON.parse(${OVERS}).offenders });
  })()`));
}

// ─────────── 8. FROZEN: superficies y geometría ───────────
await go('/chat/salas', 390, 844);
console.log('\n=== E1 frozen salas 390 ===');
console.log(await evaluate(`(() => { ${HELP}
  const rows = [...document.querySelectorAll('aside li a')];
  const lis = [...document.querySelectorAll('aside li')];
  const nav = [...document.querySelectorAll('nav')].map((n) => R(n)).filter((r) => r.t > innerHeight * 0.6);
  return JSON.stringify({ rows: rows.length, rowH: rows[0] ? R(rows[0]).h : null, liH: lis[0] ? R(lis[0]).h : null, nav, docW: document.documentElement.scrollWidth, docH: document.body.scrollHeight, vh: innerHeight });
})()`));
await go('/chat/salas/r0', 390, 844);
console.log('\n=== E2 frozen hilo 390 ===');
console.log(await evaluate(`(() => { ${HELP}
  const header = document.querySelector('[data-chat-header]');
  const form = document.querySelector('form');
  const back = document.querySelector('[aria-label="Volver"]');
  const part = [...document.querySelectorAll('button')].find((b) => /Participantes/i.test(b.getAttribute('aria-label') || b.textContent));
  return JSON.stringify({ header: header ? R(header) : null, composer: form ? R(form) : null, composerAtBottom: form ? innerHeight - R(form).b : null, back: back ? R(back) : null, participants: part ? R(part) : null, msgs: document.querySelectorAll('[data-chat-scroller] li').length, docW: document.documentElement.scrollWidth, docH: document.body.scrollHeight, vh: innerHeight });
})()`));
for (const [path, probe] of [
  ['/chat/solicitudes', `/Solicitudes|solicitud/i`],
  ['/chat/privados', `/Privados|conversaci/i`],
  ['/ahora', `/Ahora|Disponibles/i`],
]) {
  await go(path, 390, 844);
  console.log(`\n=== E3 frozen ${path} 390 ===`);
  console.log(await evaluate(`(() => ({ path: location.pathname, hasContent: ${probe}.test(document.body.innerText), docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, vw: innerWidth, text: document.body.innerText.replace(/\\s+/g,' ').slice(0, 120) }))()`));
}

// ─────────── 9. DESKTOP 1440 ───────────
await go('/chat/salas/r0', 1440, 900);
console.log('\n=== F1 desktop 1440 ===');
console.log(await evaluate(`(() => { ${HELP}
  const aside = document.querySelector('aside');
  const thread = document.querySelector('[data-chat-thread]');
  const sticker = document.querySelector('[role="img"][aria-label^="Sticker "]');
  return JSON.stringify({ aside: aside ? R(aside) : null, thread: thread ? R(thread) : null, sticker: sticker ? R(sticker) : null, docW: document.documentElement.scrollWidth, vw: innerWidth });
})()`));
// menú ajeno + reacción + reply + perfil en desktop
await evaluate(`(() => { const lis = [...document.querySelectorAll('[data-chat-scroller] li')]; const li = lis.find((x) => /buena onda y respeto/.test(x.textContent)); (li.querySelector('div[class*="shadow-e1"]') || li).click(); })()`);
await wait(700);
console.log(await evaluate(`(() => { ${HELP}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const btns = dlg ? [...dlg.querySelectorAll('button')] : [];
  return JSON.stringify({ menu: dlg ? R(dlg) : null, rows: btns.map((b) => txt(b)).filter(Boolean), reactions: btns.filter((b) => (b.getAttribute('aria-label')||'').startsWith('Reaccionar')).length, docW: document.documentElement.scrollWidth }, null, 1);
})()`));
await shot('stk-v2-1440-menu');
// Escape en desktop
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(500);
console.log('escape desktop → menuOpen:', await evaluate(`!!document.querySelector('[role="dialog"], [aria-modal="true"]')`));

// captura principal de sticker móvil y desktop
await go('/chat/salas/r0', 390, 844);
await evaluate(`(() => { const s = document.querySelector('[data-chat-scroller]'); if (s) s.scrollTop = s.scrollHeight; })()`);
await wait(400);
await shot('stk-v2-390-sticker');
await go('/chat/salas/r0', 1440, 900);

ws.close();
chrome.kill();

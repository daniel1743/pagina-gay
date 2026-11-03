/** Magic: menú del mensaje PROPIO y sondeo de swipe con detector amplio. */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9265;
const MAGIC = 'http://127.0.0.1:4395';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk4')}`, 'about:blank'], { stdio: 'ignore' });
async function target() { for (let i = 0; i < 80; i++) { try { const p = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page'); if (p) return p; } catch {} await wait(250); } throw new Error('sin target'); }
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve) => { const id = ++seq; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 300)); return res.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');

const H = `
const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
const t2 = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : '');
const bg = (el) => { const c = getComputedStyle(el).backgroundColor; return /rgba\\(0, 0, 0, 0\\)/.test(c) ? null : c; };
`;

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3500);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim())); if (b) b.click(); })()`);
await wait(700);
for (let i = 0; i < 30; i++) { if (await evaluate(`document.querySelectorAll('input').length >= 2`).catch(() => 0)) break; await wait(500); }
console.log('inputs:', await evaluate(`document.querySelectorAll('input').length`), 'path:', await evaluate(`location.pathname`));
await evaluate(`(() => { const setV = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }; const i = [...document.querySelectorAll('input')]; if (i.length < 2) return 'no-inputs'; setV(i[0], 'visualqa@chactivo.cl'); setV(i[1], 'qa-visual-2026'); document.querySelector('form').requestSubmit(); return 'ok'; })()`);
await wait(4000);
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2500);
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas/principal"]')]; if (a.length) a[0].click(); })()`);
await wait(3000);
console.log('en hilo:', await evaluate(`location.pathname`));

// ── propio: mensaje con burbuja azul ──
console.log('\n=== M7 menú propio (burbuja azul) ===');
console.log(await evaluate(`(() => { ${H}
  const cands = [...document.querySelectorAll('.cursor-pointer')].map((el) => ({ el, box: R(el), bg: (() => { const c = el.querySelector('div,span'); return c ? bg(c) : null; })() }));
  const own = cands.filter((c) => c.bg === 'rgb(23, 98, 240)');
  if (!own.length) return 'no-own:' + JSON.stringify(cands.map((c) => c.bg).slice(0, 12));
  const t = own[own.length - 1];
  t.el.click();
  return JSON.stringify({ picked: t2(t.el).slice(0, 40), box: t.box, bg: t.bg, totalOwn: own.length });
})()`));
await wait(900);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  return JSON.stringify({ sheet: dlg ? R(dlg) : null, text: dlg ? t2(dlg).slice(0, 240) : null, rows: dlg ? [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean) : null }, null, 1);
})()`));
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(600);

// ── swipe con detector amplio ──
console.log('\n=== M8 swipe Magic ===');
const probe = `(() => { ${H}
  const hits = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /respond|respuesta|cancelar|reply/i.test(e.textContent || ''));
  const bar = [...document.querySelectorAll('div')].filter((d) => /Respondiendo a|Responder a/i.test(d.textContent || '') && d.getBoundingClientRect().height < 120 && d.getBoundingClientRect().height > 10);
  return JSON.stringify({ hits: hits.map((h) => t2(h)).slice(0, 5), bars: bar.slice(0, 3).map((b) => ({ text: t2(b).slice(0, 50), box: R(b) })), docW: document.documentElement.scrollWidth });
})()`;
console.log('antes:', await evaluate(probe));
const box = JSON.parse(await evaluate(`(() => { ${H}
  const cands = [...document.querySelectorAll('.cursor-pointer')].map((el) => ({ el, box: R(el), bg: (() => { const c = el.querySelector('div,span'); return c ? bg(c) : null; })() }));
  const other = cands.filter((c) => c.bg === 'rgb(255, 255, 255)' && c.box.t > 80 && c.box.b < innerHeight - 90).pop();
  if (!other) return 'null';
  return JSON.stringify({ l: Math.round(other.box.l), t: Math.round(other.box.t), h: Math.round(other.box.h), text: t2(other.el).slice(0, 30) });
})()`));
console.log('target:', JSON.stringify(box));
if (box && box.l !== undefined) {
  const y = box.t + 20;
  const x = box.l + 20;
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (80 * i) / 8, y }] }); await wait(25); }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(700);
  console.log('tras swipe 80:', await evaluate(probe));
  console.log('composer text:', await evaluate(`(() => { const f = document.querySelector('form'); return f ? f.parentElement.innerText.replace(/\\s+/g,' ').slice(0, 160) : null; })()`));
}

// ── tiempos en el mensaje de sticker ──
console.log('\n=== M9 tiempos del sticker ===');
console.log(await evaluate(`(() => { ${H}
  const s = [...document.querySelectorAll('[aria-label="Sticker Vamos"]')].find((e) => e.getBoundingClientRect().width > 100);
  if (!s) return 'no-sticker';
  let container = s.parentElement;
  for (let i = 0; i < 6 && container; i++) { if (container.querySelectorAll('time').length > 0) break; container = container.parentElement; }
  const times = container ? [...container.querySelectorAll('time')].map((t) => t2(t)) : [];
  return JSON.stringify({ container: container ? R(container) : null, times, timeCount: times.length, text: container ? t2(container).slice(0, 40) : null });
})()`));

ws.close(); chrome.kill();

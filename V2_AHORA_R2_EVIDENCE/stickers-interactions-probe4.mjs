/** Último complemento: picker 1440, no-alteración del layout, safe area real del sheet y fila de sala. */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9266;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk5')}`, 'about:blank'], { stdio: 'ignore' });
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
`;

async function go(path, w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  const q = new URLSearchParams({ embed: '1', path, audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1100);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(500);
  for (let i = 0; i < 20; i++) { if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; await wait(500); }
  await wait(600);
}

// ── A. picker 1440 + efecto en layout ──
await go('/chat/salas/r0', 1440, 900);
const before = JSON.parse(await evaluate(`(() => { ${H}
  const t = document.querySelector('[data-chat-thread]'); const s = document.querySelector('[data-chat-scroller]'); const f = document.querySelector('form');
  return JSON.stringify({ thread: t ? R(t) : null, scroller: s ? R(s) : null, form: f ? R(f) : null, docH: document.body.scrollHeight });
})()`));
await evaluate(`document.querySelector('button[aria-label="Stickers Chactivo"]').click()`);
await wait(700);
console.log('=== picker 1440 ===');
console.log(await evaluate(`(() => { ${H}
  const p = document.querySelector('[role="dialog"][aria-label="Stickers Chactivo"]');
  const s = document.querySelector('[data-chat-scroller]'); const t = document.querySelector('[data-chat-thread]'); const f = document.querySelector('form');
  return JSON.stringify({ picker: p ? R(p) : null, withinViewport: p ? (R(p).l >= 0 && R(p).r <= innerWidth && R(p).t >= 0 && R(p).b <= innerHeight) : null,
    thread: t ? R(t) : null, scroller: s ? R(s) : null, form: f ? R(f) : null, docW: document.documentElement.scrollWidth, docH: document.body.scrollHeight }, null, 1);
})()`));
console.log('antes:', JSON.stringify(before));

// ── B. fila de sala: desglose ──
await go('/chat/salas', 390, 844);
console.log('\n=== fila de sala 390 ===');
console.log(await evaluate(`(() => { ${H}
  const rows = [...document.querySelectorAll('aside li a')];
  const first = rows[0];
  const cols = first ? [...first.children].map((c) => ({ tag: c.tagName.toLowerCase(), box: R(c), text: t2(c).slice(0, 40) })) : [];
  const dot = first ? [...first.querySelectorAll('span')].filter((s) => { const r = s.getBoundingClientRect(); return r.width <= 10 && r.height <= 10 && r.width > 0; }).map((s) => ({ box: R(s), bg: getComputedStyle(s).backgroundColor, label: s.getAttribute('aria-label') })) : [];
  return JSON.stringify({ rowCount: rows.length, rowH: first ? R(first).h : null, cols, dots: dot, rows: rows.map((r) => ({ h: R(r).h, text: t2(r).slice(0, 44) })) }, null, 1);
})()`));

// ── C. sheet: padding real y último control ──
await go('/chat/salas/r0', 390, 844);
await evaluate(`(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent)); li.scrollIntoView({ block: 'center' }); const t = li.querySelector('div[class*="shadow-e1"]') || li; t.click(); t.click(); })()`);
await wait(800);
console.log('\n=== sheet: safe area real 390 ===');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const panel = dlg ? dlg.closest('div[class*="rounded-t"]') || dlg.parentElement : null;
  const rows = dlg ? [...dlg.querySelectorAll('button')] : [];
  const last = rows[rows.length - 1];
  const content = dlg && dlg.querySelector('div > div') ? dlg.querySelector('div > div') : null;
  const cs = dlg ? getComputedStyle(dlg) : null;
  const pc = panel ? getComputedStyle(panel) : null;
  return JSON.stringify({ dialog: dlg ? R(dlg) : null, panel: panel ? R(panel) : null,
    dialogPad: cs ? [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft] : null,
    panelPad: pc ? [pc.paddingTop, pc.paddingRight, pc.paddingBottom, pc.paddingLeft] : null,
    lastRow: last ? { label: last.getAttribute('aria-label') || t2(last).slice(0, 20), box: R(last) } : null,
    lastGapToBottom: last ? innerHeight - R(last).b : null,
    envInset: getComputedStyle(document.documentElement).getPropertyValue('--sab') }, null, 1);
})()`));

ws.close(); chrome.kill();

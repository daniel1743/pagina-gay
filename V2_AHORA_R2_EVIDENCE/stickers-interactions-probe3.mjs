/** Complemento V2: action sheet (safe area, filas, copiar) y menú propio en desktop. */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9264;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk3')}`, 'about:blank'], { stdio: 'ignore' });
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

async function go(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  const q = new URLSearchParams({ embed: '1', path: '/chat/salas/r0', audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1100);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(400);
}
const openOther = `(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent)); li.scrollIntoView({ block: 'center' }); const t = li.querySelector('div[class*="shadow-e1"]') || li; t.click(); t.click(); return 'ok'; })()`;

await go(390, 844);
console.log('open →', await evaluate(openOther));
await wait(800);
console.log('\n=== action sheet 390 ===');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  const cs = dlg ? getComputedStyle(dlg) : null;
  const rows = dlg ? [...dlg.querySelectorAll('button')].map((b) => ({ label: b.getAttribute('aria-label') || t2(b).slice(0, 22), box: R(b) })) : [];
  return JSON.stringify({ sheet: dlg ? R(dlg) : null, padBottom: cs ? cs.paddingBottom : null, padTop: cs ? cs.paddingTop : null, bottomGap: dlg ? innerHeight - R(dlg).b : null,
    minRowH: rows.length ? Math.min(...rows.map((r) => r.box.h)) : null, rowCount: rows.length, rows: rows.map((r) => r.label), docW: document.documentElement.scrollWidth }, null, 1);
})()`));
console.log('copiar →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => /Copiar mensaje/.test(x.textContent)); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(700);
console.log('notice:', await evaluate(`(() => (document.body.innerText.match(/Mensaje copiado[^\\n]*/) || [])[0] || null)()`));

await go(1440, 900);
console.log('\n=== desktop menú propio ===');
console.log('open →', await evaluate(`(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /Les dejo una foto/.test(x.textContent)); const t = li.querySelector('[class*="bg-brand"]') || li; t.click(); return 'ok'; })()`));
await wait(800);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  return JSON.stringify({ sheet: dlg ? R(dlg) : null, rows: dlg ? [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean) : null, docW: document.documentElement.scrollWidth }, null, 1);
})()`));

ws.close(); chrome.kill();

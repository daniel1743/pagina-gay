/** Reacción rápida: cierre del sheet y contador local en la burbuja (review). */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9268;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk7')}`, 'about:blank'], { stdio: 'ignore' });
async function target() { for (let i = 0; i < 80; i++) { try { const p = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page'); if (p) return p; } catch {} await wait(250); } throw new Error('sin target'); }
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
const send = (method, params = {}) => new Promise((resolve) => { const id = ++seq; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 300)); return res.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
const q = new URLSearchParams({ embed: '1', path: '/chat/salas/r0', audit: 'full', theme: 'light' });
await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; }
await wait(1000);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
await wait(500);

const openOther = `(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent)); li.scrollIntoView({ block: 'center' }); const hit = li.querySelector('div[class*="max-w-[86%]"]') || li; hit.click(); hit.click(); return 'ok'; })()`;
const badge = `(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /buena onda y respeto/.test(x.textContent)); const b = li ? li.querySelector('[aria-label="Reacciones"]') : null; return JSON.stringify({ badge: b ? b.textContent.replace(/\\s+/g, ' ').trim() : null, sheetOpen: !!document.querySelector('[role="dialog"], [aria-modal="true"]'), docW: document.documentElement.scrollWidth }); })()`;

console.log('antes:', await evaluate(badge));
console.log('abrir:', await evaluate(openOther));
await wait(700);
console.log('click ❤️:', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && dlg.querySelector('button[aria-label="Reaccionar con ❤️"]'); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(700);
console.log('después ❤️:', await evaluate(badge));
console.log('abrir 2:', await evaluate(openOther));
await wait(700);
console.log('click 😂:', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && dlg.querySelector('button[aria-label="Reaccionar con 😂"]'); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(700);
console.log('después 😂:', await evaluate(badge));

ws.close(); chrome.kill();

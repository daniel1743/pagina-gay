/**
 * Copiar en mensaje sin texto (sticker), tamaño de Cerrar, nombre en el preview
 * propio, y presencia de safe-area en el sheet. V2 review.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9267;
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stk6')}`, 'about:blank'], { stdio: 'ignore' });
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

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Browser.grantPermissions', { origin: V2, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(() => {});
const q = new URLSearchParams({ embed: '1', path: '/chat/salas/r0', audit: 'full', theme: 'light' });
await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
for (let i = 0; i < 45; i++) { await wait(700); if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; }
await wait(1000);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
await wait(500);

// ── A. mensaje de sticker: menú y copiar ──
const openSticker = `(() => {
  const s = [...document.querySelectorAll('[aria-label="Sticker Vamos"]')].find((e) => e.getBoundingClientRect().width > 100);
  if (!s) return 'no-sticker';
  const li = s.closest('li'); li.scrollIntoView({ block: 'center' });
  const hit = li.querySelector('div[class*="max-w-[86%]"]') || li;
  hit.click(); hit.click();
  return 'ok';
})()`;
console.log('abrir sheet del sticker →', await evaluate(openSticker));
await wait(800);
console.log('\n=== sheet del mensaje de sticker (390) ===');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  if (!dlg) return 'sin-sheet';
  const buttons = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0);
  const close = buttons.find((b) => /^(Cerrar|Close)$/.test((b.getAttribute('aria-label') || '').trim()));
  const rows = [...dlg.querySelectorAll('button')].map((b) => ({ label: (b.getAttribute('aria-label') || t2(b)).slice(0, 28), box: R(b) }));
  const preview = dlg.querySelector('div[class*="shadow"], div[class*="bg-surface-muted"], div[class*="rounded-[18px]"]');
  return JSON.stringify({ sheet: R(dlg), rows,
    hasCopiar: rows.some((r) => /Copiar mensaje/.test(r.label)),
    closeBtn: close ? R(close) : null,
    previewText: preview ? t2(preview).slice(0, 60) : null }, null, 1);
})()`));

console.log('clipboard antes →', await evaluate(`navigator.clipboard.writeText('SENTINELA-ANTES').then(() => navigator.clipboard.readText()).catch((e) => 'ERR ' + e.message)`));
console.log('click Copiar →', await evaluate(`(() => { const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = dlg && [...dlg.querySelectorAll('button')].find((x) => /Copiar mensaje/.test(x.textContent || '')); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`));
await wait(700);
console.log('clipboard después →', await evaluate(`navigator.clipboard.readText().catch((e) => 'ERR ' + e.message)`));
console.log('notice →', await evaluate(`(() => (document.body.innerText.match(/Mensaje copiado[^\\n]*/) || [])[0] || null)()`));

// ── B. mensaje propio con texto: preview del menú ──
await evaluate(`(() => { const dl = document.querySelector('[role="dialog"], [aria-modal="true"]'); const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || '') === 'Cerrar'); b?.click(); })()`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await wait(500);
await evaluate(`(() => { const li = [...document.querySelectorAll('[data-chat-scroller] li')].find((x) => /Les dejo una foto/.test(x.textContent)); li.scrollIntoView({ block: 'center' }); const hit = li.querySelector('div[class*="max-w-[86%]"]') || li; hit.click(); })()`);
await wait(800);
console.log('\n=== preview del menú propio ===');
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"]');
  if (!dlg) return 'sin-sheet';
  const preview = [...dlg.querySelectorAll('div')].find((d) => /line-clamp-3/.test(d.className || '') || (d.querySelector('p[class*="line-clamp-3"]') && d.children.length <= 2));
  const rows = [...dlg.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || t2(b)).filter(Boolean);
  return JSON.stringify({ preview: preview ? t2(preview).slice(0, 80) : null, previewBg: preview ? getComputedStyle(preview).backgroundColor : null, rows }, null, 1);
})()`));

ws.close(); chrome.kill();

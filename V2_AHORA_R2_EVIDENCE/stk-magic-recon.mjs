/**
 * Recon de Magic (autoridad) para stickers e interacciones. Sólo lectura.
 * La sesión vive en memoria: login una vez y navegación por clics SPA.
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9261;
const MAGIC = 'http://127.0.0.1:4395';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-stkmagic')}`,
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
  if (res.result?.exceptionDetails) throw new Error(JSON.stringify(res.result.exceptionDetails).slice(0, 400));
  return res.result?.result?.value;
};
await send('Page.enable');
await send('Runtime.enable');

const H = `
const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
const t2 = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : '');
const bg = (el) => { const c = getComputedStyle(el).backgroundColor; return /rgba\\(0, 0, 0, 0\\)/.test(c) ? null : c; };
const chain = (el, n = 6) => { const out = []; let p = el; for (let i = 0; i < n && p; i++) { if (i) p = p.parentElement; if (!p) break; out.push({ tag: p.tagName.toLowerCase(), bg: bg(p), radius: getComputedStyle(p).borderRadius, cls: (typeof p.className === 'string' ? p.className : '').split(/\\s+/).slice(0,5).join('.') }); } return out; };
`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(800);
}

await viewport(390, 844);
await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3500);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim())); if (b) b.click(); })()`);
await wait(700);
await evaluate(`(() => {
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const inputs = [...document.querySelectorAll('input')];
  setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
  document.querySelector('form').requestSubmit();
})()`);
await wait(4000);
console.log('login →', await evaluate(`location.pathname`));
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2500);
console.log('chat →', await evaluate(`location.pathname`));
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas/principal"]')]; if (a.length) a[0].click(); })()`);
await wait(3000);
console.log('thread →', await evaluate(`location.pathname`));

console.log('\n=== M0 composer/header buttons ===');
console.log(await evaluate(`(() => { ${H}
  const form = document.querySelector('form');
  const btns = [...(form ? form.querySelectorAll('button') : [])].map((b) => ({ label: b.getAttribute('aria-label') || t2(b), box: R(b) }));
  const all = [...document.querySelectorAll('button[aria-label]')].map((b) => b.getAttribute('aria-label')).filter((l) => /sticker|emoji|adjunt|enviar|gif/i.test(l));
  return JSON.stringify({ form: form ? R(form) : null, inForm: btns, global: all }, null, 1);
})()`));

console.log('\n=== M1 stickers en el hilo ===');
console.log(await evaluate(`(() => { ${H}
  const t = document.body.innerText.replace(/\\s+/g, ' ');
  const byLabel = [...document.querySelectorAll('[aria-label*="Sticker"], [aria-label*="sticker"]')].map((e) => ({ label: e.getAttribute('aria-label'), box: R(e), chain: chain(e, 4) }));
  const imgs = [...document.querySelectorAll('img')].filter((i) => /sticker/i.test(i.getAttribute('alt') || '') || /sticker/i.test(i.src)).map((i) => ({ alt: i.getAttribute('alt'), box: R(i), src: i.src.slice(0, 60) }));
  const vamo = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /^VAMOS$/i.test((e.textContent||'').trim())).map((e) => ({ tag: e.tagName, box: R(e), chain: chain(e, 6), color: getComputedStyle(e).color, bg: bg(e) }));
  const roundish = [...document.querySelectorAll('div,span')].filter((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width >= 90 && r.width <= 160 && Math.abs(r.width - r.height) < 6 && /%|px/.test(s.borderRadius) && parseFloat(s.borderTopWidth) >= 2; }).slice(0, 8).map((e) => ({ box: R(e), radius: getComputedStyle(e).borderTopLeftRadius, border: getComputedStyle(e).borderTopWidth + ' ' + getComputedStyle(e).borderTopColor, bg: bg(e), chain: chain(e, 4) }));
  return JSON.stringify({ hasVamosText: /VAMOS/i.test(t), byLabel, imgs, vamo, roundish, textHead: t.slice(0, 300) }, null, 1);
})()`));

console.log('\n=== M2 abrir menú: clic en burbuja ajena ===');
console.log(await evaluate(`(() => { ${H}
  const t = document.body.innerText;
  const candidates = [...document.querySelectorAll('div,li,article')].filter((e) => e.children.length < 12 && /Confirmado/.test(e.textContent) && e.getBoundingClientRect().height < 200 && e.getBoundingClientRect().height > 20);
  const target = candidates[candidates.length - 1];
  if (!target) return 'no-target';
  target.click();
  return JSON.stringify({ clicked: R(target), text: t2(target).slice(0, 60) });
})()`));
await wait(900);
console.log(await evaluate(`(() => { ${H}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"], [data-state="open"]');
  const btns = [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0);
  const sheet = btns.map((b) => ({ label: b.getAttribute('aria-label') || t2(b), box: R(b) })).filter((b) => b.box.w > 60);
  return JSON.stringify({ dialog: dlg ? R(dlg) : null, dialogText: dlg ? t2(dlg).slice(0, 200) : null, buttons: sheet.slice(0, 24) }, null, 1);
})()`));

console.log('\n=== M3 swipe recibido 40 y 80 ===');
const geom = JSON.parse(await evaluate(`(() => { ${H}
  const s = document.querySelector('[class*="overflow-y-auto"]');
  const lis = [...document.querySelectorAll('div')].filter((e) => /Confirmado/.test(e.textContent) && e.getBoundingClientRect().height > 20 && e.getBoundingClientRect().height < 120);
  const el = lis[lis.length - 1];
  return JSON.stringify({ scroller: s ? R(s) : null, el: el ? R(el) : null });
})()`));
console.log('geom:', JSON.stringify(geom));
ws.close();
chrome.kill();

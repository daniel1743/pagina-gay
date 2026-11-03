/**
 * Mediciones por sección, sin capturas (el gate admite exactamente 4 PNG).
 * Responde: ¿la tarjeta de Continuar cabe a 390?, ¿Disponibles muestra ciudad?,
 * ¿qué compone el hero de OPIN?, ¿Salas y Novedades van en dos columnas?,
 * ¿cuántos medios cargan de verdad?
 */
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9237;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-ahora-r2d')}`,
  'about:blank',
], { stdio: 'ignore' });

async function target() {
  for (let i = 0; i < 80; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = pages.find((p) => p.type === 'page');
      if (page) return page;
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
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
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

const PROBE = `(() => {
  const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), h: Math.round(r.height) }; };
  const h2 = [...document.querySelectorAll('h1,h2')];
  const find = (txt) => h2.find((h) => h.textContent.replace(/\\s+/g,' ').trim().startsWith(txt));
  const sectionOf = (h) => {
    let el = h;
    for (let i = 0; i < 4 && el.parentElement; i++) {
      el = el.parentElement;
      const r = el.getBoundingClientRect();
      if (r.height > 160) break;
    }
    return el;
  };
  const detail = {};
  for (const key of ['Continuar donde ibas','Disponibles ahora','Esencias','OPIN para ti','Salas','Novedades']) {
    const h = find(key);
    if (!h) { detail[key] = null; continue; }
    const sec = sectionOf(h);
    const r = R(sec);
    const imgs = [...sec.querySelectorAll('img')];
    const loaded = imgs.filter((i) => i.naturalWidth > 0);
    detail[key] = {
      box: r,
      overflowsViewport: r.r > innerWidth + 1,
      text: sec.textContent.replace(/\\s+/g, ' ').trim().slice(0, 260),
      articles: sec.querySelectorAll('article').length,
      lis: sec.querySelectorAll('li').length,
      imgs: imgs.length,
      imgsLoaded: loaded.length,
      bgImages: [...sec.querySelectorAll('*')].filter((n) => {
        const s = getComputedStyle(n).backgroundImage;
        return s && s !== 'none';
      }).length,
    };
  }
  // ¿Salas y Novedades comparten fila?
  const salas = find('Salas'), nov = find('Novedades');
  const paired = salas && nov ? Math.abs(R(salas).t - R(nov).t) < 40 && R(nov).l > R(salas).l + 200 : null;
  // identidad en cabecera
  const header = document.querySelector('header');
  const headerText = header ? header.textContent.replace(/\\s+/g,' ').trim().slice(0, 160) : null;
  return JSON.stringify({ paired, headerText, detail, viewport: innerWidth }, null, 1);
})()`;

async function loginMagic() {
  if (await evaluate('location.pathname') === '/ahora') return;
  await evaluate(`(() => {
    const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const inputs = [...document.querySelectorAll('input')];
    setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
    document.querySelector('form').requestSubmit();
  })()`);
  await wait(3500);
}

for (const [label, url, w, h, isMagic] of [
  ['MAGIC 1440', `${MAGIC}/ahora`, 1440, 900, true],
  ['V2 1440', `${V2}/__review?embed=1&path=%2Fahora&audit=full&theme=light`, 1440, 900, false],
  ['MAGIC 390', `${MAGIC}/ahora`, 390, 844, true],
  ['V2 390', `${V2}/__review?embed=1&path=%2Fahora&audit=full&theme=light`, 390, 844, false],
]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Page.navigate', { url });
  await wait(2500);
  if (isMagic) { await loginMagic(); await wait(1500); }
  else {
    for (let i = 0; i < 30; i++) { await wait(1000); if (await evaluate(`document.querySelectorAll('h1,h2').length`).catch(() => 0)) break; }
    await wait(1200);
  }
  console.log(`\n===== ${label} =====`);
  console.log(await evaluate(PROBE));
}

ws.close();
chrome.kill();

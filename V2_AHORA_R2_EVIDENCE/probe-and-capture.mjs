/**
 * Medalición + captura definitiva de /ahora R2.
 * Mismas 4 tomas (MAGIC 1440/390, V2 1440/390), sobrescribiendo los PNG:
 * el gate admite exactamente 4 imágenes. Los overlays de demo (cookies en el
 * prototipo, aviso de notificaciones en el arnés) se descartan para comparar
 * la superficie, no la capa flotante; se miden antes de descartarlos.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9235;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-ahora-r2c')}`,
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
  const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right) }; };
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const cont = [...document.querySelectorAll('div')]
    .find((d) => typeof d.className === 'string' && d.className.includes('max-w-7xl') && vis(d));
  const cs = cont ? getComputedStyle(cont) : null;
  const inner = cont ? Math.round(cont.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) : null;
  const headings = [...document.querySelectorAll('h1,h2')].map((h) => h.textContent.replace(/\\s+/g, ' ').trim()).filter(Boolean);
  const nav = [...document.querySelectorAll('header a, nav a')].map((a) => a.textContent.replace(/\\s+/g, ' ').trim()).filter(Boolean);
  // rails: contenedores con overflow-x distinto de visible
  const rails = [...document.querySelectorAll('div,ul')].filter((d) => {
    const s = getComputedStyle(d);
    return vis(d) && (s.overflowX === 'auto' || s.overflowX === 'scroll') && d.scrollWidth > d.clientWidth + 1;
  }).map((d) => ({ clientWidth: d.clientWidth, scrollWidth: d.scrollWidth, children: d.children.length }));
  const clipped = [...document.querySelectorAll('span,a,p,h1,h2,h3,li')].filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0).length;
  const t = document.body.textContent.replace(/\\s+/g, ' ');
  const has = (s) => t.includes(s);
  return JSON.stringify({
    pathname: location.pathname,
    viewport: innerWidth, innerHeight,
    docWidth: document.documentElement.scrollWidth,
    docHeight: document.documentElement.scrollHeight,
    container: cont ? { ...R(cont), padLeft: cs.paddingLeft, padRight: cs.paddingRight, inner } : null,
    headings, nav, rails, clippedTextNodes: clipped,
    targets: {
      continuar: has('Continuar donde ibas'), disponibles: has('Disponibles ahora'),
      esencias: has('Esencias'), opin: has('OPIN para ti'),
      salas: has('Salas'), novedades: has('Novedades'),
    },
    // ¿la fila de Disponibles ahora muestra ciudad + estado, como el prototipo?
    disponiblesConCiudad: /Disponibles ahora[\\s\\S]{0,900}(Santiago|Ñuñoa|Providencia|Viña|Valpara)/.test(t),
    cards: document.querySelectorAll('article').length,
    overlay: has('Tú decides sobre las cookies') ? 'cookies' : (has('No te pierdas nada') ? 'notificaciones' : 'ninguno'),
  });
})()`;

const DISMISS = `(() => {
  const b = [...document.querySelectorAll('button')].find((x) =>
    /Sólo necesarias|Solo necesarias|Ahora no|Rechazar/i.test(x.textContent || ''));
  if (b) { b.click(); return b.textContent.trim(); }
  return null;
})()`;

async function geometry() {
  return evaluate(PROBE);
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  return buf.length;
}

async function loginMagic() {
  const at = await evaluate('location.pathname');
  if (at === '/ahora') return at;
  await evaluate(`(() => {
    const setVal = (el, v) => {
      const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
      d.set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const inputs = [...document.querySelectorAll('input')];
    setVal(inputs[0], 'visualqa@chatactivo.cl');
    setVal(inputs[1], 'qa-visual-2026');
    document.querySelector('form').requestSubmit();
  })()`);
  await wait(3500);
  return evaluate('location.pathname');
}

async function magic(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
  await send('Page.navigate', { url: `${MAGIC}/ahora` });
  await wait(2500);
  await loginMagic();
  await wait(1200);
  const overlay = await geometry();
  const dismissed = await evaluate(DISMISS);
  await wait(600);
  return { overlay: JSON.parse(overlay).overlay, dismissed };
}

async function v2(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
  const q = new URLSearchParams({ embed: '1', path: '/ahora', audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 40; i++) {
    await wait(1000);
    if (await evaluate(`document.querySelectorAll('h1,h2').length`).catch(() => 0)) break;
  }
  await wait(1200);
  const overlay = await geometry();
  const dismissed = await evaluate(DISMISS);
  await wait(600);
  return { overlay: JSON.parse(overlay).overlay, dismissed };
}

const cases = [
  ['MAGIC', 1440, 900, magic, 'magic-ahora-1440x900'],
  ['V2', 1440, 900, v2, 'v2-ahora-1440x900'],
  ['MAGIC', 390, 844, magic, 'magic-ahora-390x844'],
  ['V2', 390, 844, v2, 'v2-ahora-390x844'],
];

for (const [label, w, h, open, file] of cases) {
  const info = await open(w, h);
  const g = await geometry();
  const bytes = await shot(file);
  console.log(`\n=== ${label} ${w}x${h} === overlay=${info.overlay} dismissed=${JSON.stringify(info.dismissed)}`);
  console.log(g);
  console.log(`png ${file}.png ${bytes} B`);
}

ws.close();
chrome.kill();

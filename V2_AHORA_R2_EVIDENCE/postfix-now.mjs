/**
 * FASE A — estado actual de /ahora tras V2_REVIEW_AHORA_ESSENCES_OVERFLOW_LOCAL_FIX_R1.
 * Máximo 2 capturas V2 (desktop y móvil).
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9241;
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-postfix')}`,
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

const PROBE = `(() => {
  const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right) }; };
  const t = document.body.textContent.replace(/\\s+/g, ' ');
  const has = (s) => t.includes(s);
  // rail de Esencias: el contenedor que contiene la tarjeta "Tu esencia"
  const essCard = [...document.querySelectorAll('article')].find((a) => /Tu esencia/.test(a.textContent));
  const rail = essCard ? essCard.parentElement : null;
  const cards = rail ? [...rail.children] : [];
  const last = cards[cards.length - 1];
  const railBox = rail ? R(rail) : null;
  const lastBox = last ? R(last) : null;
  return JSON.stringify({
    url: location.href,
    viewport: innerWidth, innerHeight,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
    sections: {
      continuar: has('Continuar donde ibas'), disponibles: has('Disponibles ahora'),
      esencias: has('Esencias'), opin: has('OPIN para ti'),
      salas: has('Salas'), novedades: has('Novedades'),
    },
    essences: rail ? {
      display: getComputedStyle(rail).display,
      overflowX: getComputedStyle(rail).overflowX,
      clientWidth: rail.clientWidth,
      scrollWidth: rail.scrollWidth,
      overflowing: rail.scrollWidth > rail.clientWidth + 1,
      cards: cards.length,
      railBox, lastBox,
      lastCardFullyInside: lastBox ? lastBox.r <= railBox.r + 1 : null,
    } : null,
  }, null, 1);
})()`;

async function open(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 500, maxTouchPoints: 5 });
  const q = new URLSearchParams({ embed: '1', path: '/ahora', audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 40; i++) { await wait(1000); if (await evaluate(`document.querySelectorAll('h1,h2').length`)) break; }
  await wait(1500);
  // descarta el aviso de notificaciones del arnés, si aparece
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(500);
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  console.log(`${name}.png ${buf.length} B`);
}

for (const [label, w, h, file] of [
  ['DESKTOP 1440x900', 1440, 900, 'v2-ahora-postfix-1440x900'],
  ['MOBILE 390x844', 390, 844, 'v2-ahora-postfix-390x844'],
]) {
  await open(w, h);
  console.log(`\n=== V2 ${label} ===`);
  console.log(await evaluate(PROBE));
  await shot(file);
}

ws.close();
chrome.kill();

/**
 * GATE — CHAT → SALAS → CHAT PRINCIPAL · certificación mobile-first.
 * Mide V2 (4390, /__review) y Magic (4395, autoridad) en 360/390/430/768/1440
 * y toma 6 capturas (390 salas, 430 conversación, 1440 conversación).
 * Sólo lectura.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9250;
const MAGIC = 'http://127.0.0.1:4395';
const V2 = 'http://127.0.0.1:4390';
const OUT = dirname(fileURLToPath(import.meta.url));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(process.env.TEMP ?? '/tmp', 'chactivo-cdp-chat-mobile')}`,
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

const HELPERS = `
  const R = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), b: Math.round(r.bottom), r: Math.round(r.right) }; };
  const txt = (el) => (el ? el.textContent.replace(/\\s+/g, ' ').trim() : '');
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const desc = (el) => {
    const tag = el.tagName.toLowerCase();
    const al = el.getAttribute('aria-label');
    const cls = (el.className && typeof el.className === 'string' ? el.className : '').split(/\\s+/).slice(0, 3).join('.');
    return tag + (al ? '[' + al + ']' : '') + (cls ? '.' + cls : '');
  };
  const offenders = (limit) => {
    const vw = innerWidth, out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) {
        if (getComputedStyle(el).overflowX !== 'visible') continue; // rieles con scroll propio, no overflow del documento
        out.push({ sel: desc(el), w: Math.round(r.width), l: Math.round(r.left), r: Math.round(r.right) });
      }
    }
    out.sort((a, b) => b.r - a.r);
    return out.slice(0, limit);
  };
`;

const ROOMS_PROBE = `(() => { ${HELPERS}
  const aside = document.querySelector('aside');
  const rows = aside ? [...aside.querySelectorAll('li')].map((li) => {
    const a = li.querySelector('a') || li;
    const r = R(a);
    const t = txt(li);
    const imgs = li.querySelectorAll('img').length;
    return { h: r.h, w: r.w, imgs, time: /\\b\\d{1,2}:\\d{2}\\b/.test(t), unread: /sin leer|\\b\\d+$/.test(t), text: t.slice(0, 80) };
  }) : [];
  const tabs = [...document.querySelectorAll('[role="tab"], nav a')].filter(vis).map((x) => ({ label: txt(x).slice(0, 18), box: R(x) }));
  return JSON.stringify({
    surface: 'rooms', path: location.pathname, vw: innerWidth, vh: innerHeight,
    docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth,
    aside: aside ? R(aside) : null, rowCount: rows.length,
    firstRow: rows[0] || null, minRowH: rows.length ? Math.min(...rows.map((r) => r.h)) : null,
    rowsWithAvatar: rows.filter((r) => r.imgs > 0).length, rowsWithTime: rows.filter((r) => r.time).length,
    rowsWithUnread: rows.filter((r) => r.unread).length,
    tabHeights: tabs.map((t) => t.box.h), tabs: tabs.map((t) => t.label),
    offenders: offenders(8),
    placeholder: txt(document.querySelector('[data-chat-thread]')) ? txt(document.querySelector('[data-chat-thread]')).slice(0, 60) : null,
  }, null, 1);
})()`;

const THREAD_PROBE = `(() => { ${HELPERS}
  const thread = document.querySelector('[data-chat-thread]');
  const header = document.querySelector('[data-chat-header]') || (thread ? thread.querySelector('header') : null);
  const back = [...document.querySelectorAll('[aria-label="Volver"]')].filter(vis)[0] || null;
  const people = [...document.querySelectorAll('button[aria-label], button')].filter(vis).map((b) => ({ l: b.getAttribute('aria-label') || txt(b), box: R(b) })).filter((b) => /Persona|miembro|Particip|Info|sala/i.test(b.l));
  const form = document.querySelector('form');
  const ta = document.querySelector('textarea');
  const send = [...document.querySelectorAll('button')].filter(vis).find((b) => /Enviar/i.test(b.getAttribute('aria-label') || txt(b)));
  const emoji = [...document.querySelectorAll('button')].filter(vis).find((b) => /Emoji/i.test(b.getAttribute('aria-label') || txt(b)));
  const media = [...document.querySelectorAll('button')].filter(vis).find((b) => /Adjuntar|imagen/i.test(b.getAttribute('aria-label') || txt(b)));
  const scroller = document.querySelector('[data-chat-scroller]');
  const msgs = document.querySelectorAll('[data-chat-scroller] li');
  const list = document.querySelector('[data-chat-scroller] ul');
  const bottomNav = [...document.querySelectorAll('nav')].filter(vis).map((n) => ({ label: n.getAttribute('aria-label'), box: R(n) })).filter((n) => n.box.t > innerHeight * 0.6);
  const images = [...document.querySelectorAll('[data-chat-scroller] img')].map((i) => R(i));
  const t = scroller ? txt(scroller) : '';
  return JSON.stringify({
    surface: 'thread', path: location.pathname, vw: innerWidth, vh: innerHeight,
    docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth,
    thread: thread ? R(thread) : null, header: header ? R(header) : null,
    list: list ? R(list) : null, scroller: scroller ? R(scroller) : null,
    msgs: msgs.length,
    content: {
      avatars: document.querySelectorAll('[data-chat-scroller] img').length,
      replyQuote: /Matías\\s*Confirmado/.test(t),
      reactions: document.querySelectorAll('[aria-label="Reacciones"]').length,
      media: images.length, sticker: /VAMOS/.test(t),
      moderation: /retirado por moderación/i.test(t),
      own: document.querySelectorAll('[data-chat-scroller] li [class*="bg-brand"], [data-chat-scroller] li [class*="bubble-own"]').length,
      longMessage: /café muy cerca de la plaza|buena onda y respeto/.test(t),
    },
    back: back ? R(back) : null, peopleBtns: people,
    composer: form ? R(form) : null, textarea: ta ? R(ta) : null,
    send: send ? R(send) : null, emoji: emoji ? R(emoji) : null, mediaBtn: media ? R(media) : null,
    bottomNav, composerOverlapsNav: form && bottomNav.length ? !(R(form).b <= bottomNav[0].box.t + 1 || R(form).t >= bottomNav[0].box.b) : null,
    composerAtBottom: form ? innerHeight - R(form).b : null,
    offenders: offenders(10),
  }, null, 1);
})()`;

const DRAWER_PROBE = `(() => { ${HELPERS}
  const dlg = document.querySelector('[role="dialog"], [aria-modal="true"], [data-drawer]');
  const box = dlg ? R(dlg) : null;
  const items = dlg ? [...dlg.querySelectorAll('li')].map((li) => ({ h: R(li).h, text: txt(li).slice(0, 70), link: li.querySelector('a') ? R(li.querySelector('a')) : null })) : [];
  return JSON.stringify({
    open: !!dlg, box, items: items.slice(0, 6), count: items.length,
    vw: innerWidth, vh: innerHeight,
    docW: document.documentElement.scrollWidth,
    offender: box && box.r > innerWidth + 1 ? box : null,
  }, null, 1);
})()`;

async function viewport(w, h) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 600, maxTouchPoints: 5 });
  await wait(700);
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const buf = Buffer.from(res.result.data, 'base64');
  writeFileSync(join(OUT, `${name}.png`), buf);
  log(`  📸 ${name}.png ${buf.length} B`);
}

async function v2To(path) {
  const q = new URLSearchParams({ embed: '1', path, audit: 'full', theme: 'light' });
  await send('Page.navigate', { url: `${V2}/__review?${q.toString()}` });
  for (let i = 0; i < 45; i++) { await wait(800); if (await evaluate(`document.querySelector('aside') ? 1 : 0`).catch(() => 0)) break; }
  await wait(1800);
  await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Ahora no/i.test(x.textContent||'')); if (b) b.click(); })()`);
  await wait(400);
  if (path.includes('/r0')) { for (let i = 0; i < 25; i++) { if (await evaluate(`document.querySelector('[data-chat-scroller] li') ? 1 : 0`).catch(() => 0)) break; await wait(600); } await wait(900); }
}

// ───────────────────────── V2 ─────────────────────────
log('\n########## V2 ##########');
const V2W = [[360, 800], [390, 844], [430, 932], [768, 1024], [1440, 900]];
for (const [w, h] of V2W) {
  await viewport(w, h);
  await v2To('/chat/salas');
  log(`\n=== V2 rooms ${w}x${h} ===`);
  log(await evaluate(ROOMS_PROBE));
  if (w === 390) await shot(`chat-v2-${w}-rooms`);
}
for (const [w, h] of V2W) {
  await viewport(w, h);
  await v2To('/chat/salas/r0');
  log(`\n=== V2 thread ${w}x${h} ===`);
  log(await evaluate(THREAD_PROBE));
  if (w === 430) await shot(`chat-v2-${w}-thread`);
  if (w === 1440) await shot(`chat-v2-${w}-thread`);
  if (w === 390) {
    const opened = await evaluate(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0).find((x) => /Personas|miembros|Particip/i.test((x.getAttribute('aria-label')||'') + ' ' + x.textContent)); if (!b) return 'no-btn'; b.click(); return 'ok'; })()`);
    await wait(900);
    log(`drawer ${opened}:`, await evaluate(DRAWER_PROBE));
    await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Cerrar|Close/i.test(x.getAttribute('aria-label')||'')); if (b) b.click(); })()`);
  }
}

// ───────────────────────── MAGIC ─────────────────────────
log('\n########## MAGIC ##########');
await viewport(1440, 900);
await send('Page.navigate', { url: `${MAGIC}/entrar` });
await wait(3000);
await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Aceptar todas|Sólo necesarias)$/.test((x.textContent||'').trim())); if (b) b.click(); })()`);
await wait(600);
await evaluate(`(() => {
  const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const inputs = [...document.querySelectorAll('input')];
  setVal(inputs[0], 'visualqa@chatactivo.cl'); setVal(inputs[1], 'qa-visual-2026');
  document.querySelector('form').requestSubmit();
})()`);
await wait(3500);
log('login →', await evaluate(`location.pathname`));
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas"]')]; if (a.length) a[a.length-1].click(); })()`);
await wait(2500);
log('chat →', await evaluate(`location.pathname`));

for (const [w, h] of V2W) {
  await viewport(w, h);
  await wait(900);
  log(`\n=== MAGIC rooms ${w}x${h} ===`);
  log(await evaluate(ROOMS_PROBE));
  if (w === 390) await shot(`chat-magic-${w}-rooms`);
}

// abrir Chat Principal por clic SPA
await viewport(1440, 900);
await evaluate(`(() => { const a = [...document.querySelectorAll('a[href="/chat/salas/principal"]')]; if (a.length) a[0].click(); })()`);
await wait(2500);
log('thread →', await evaluate(`location.pathname`));

for (const [w, h] of V2W) {
  await viewport(w, h);
  await wait(900);
  log(`\n=== MAGIC thread ${w}x${h} ===`);
  log(await evaluate(THREAD_PROBE));
  if (w === 430) await shot(`chat-magic-${w}-thread`);
  if (w === 1440) await shot(`chat-magic-${w}-thread`);
}

ws.close();
chrome.kill();

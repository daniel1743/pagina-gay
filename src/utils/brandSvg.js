/**
 * Chactivo brand geometry — single source of truth.
 * Traced from the master logo (flame + conversation bubble + three dots).
 * Geometry must never be redrawn per screen: every component and exported asset reads from here.
 */

export const BRAND_COLORS = {
  blue: '#1560EF',
  navy: '#172033',
  white: '#FFFFFF',
  green: '#22C55E',
  black: '#111827',
  muted: '#A3A9B4',
  mutedDots: '#6B7280'
};

export const SYMBOL_PALETTES = {
  primary: { flame: BRAND_COLORS.blue, bubble: BRAND_COLORS.white, dots: BRAND_COLORS.navy },
  inverse: { flame: BRAND_COLORS.white, bubble: BRAND_COLORS.blue, dots: BRAND_COLORS.white },
  dark: { flame: BRAND_COLORS.white, bubble: BRAND_COLORS.blue, dots: BRAND_COLORS.white },
  'mono-black': { flame: BRAND_COLORS.black, bubble: null, dots: BRAND_COLORS.black },
  'mono-white': { flame: BRAND_COLORS.white, bubble: null, dots: BRAND_COLORS.white },
  muted: { flame: BRAND_COLORS.muted, bubble: BRAND_COLORS.white, dots: BRAND_COLORS.mutedDots }
};

export const SYMBOL_BOX = { x: 290, y: 30, w: 920, h: 1290 };
export const SYMBOL_VIEWBOX = `${SYMBOL_BOX.x} ${SYMBOL_BOX.y} ${SYMBOL_BOX.w} ${SYMBOL_BOX.h}`;
export const SYMBOL_RATIO = SYMBOL_BOX.w / SYMBOL_BOX.h;

export const FLAME_PATH =
'M555 42 C820 80 1010 330 1018 610 C1045 520 1050 430 1030 340 C1140 470 1200 640 1193 830 C1190 1000 1130 1110 1035 1190 L1010 1210 C920 1275 830 1305 745 1303 C490 1303 305 1090 305 830 C305 660 430 470 425 320 C500 375 550 450 567 538 C650 420 690 210 555 42 Z';

export const BUBBLE_PATH = 'M988 1012 L1048 1240 L875 1102 A292 310 0 1 1 988 1012 Z';

export const DOTS = [
{ cx: 568, cy: 813, rx: 50, ry: 53 },
{ cx: 745, cy: 813, rx: 50, ry: 53 },
{ cx: 922, cy: 813, rx: 50, ry: 53 }];


export const BUBBLE_BOX = { x: 430, y: 495, w: 645, h: 770 };
export const BUBBLE_VIEWBOX = `${BUBBLE_BOX.x} ${BUBBLE_BOX.y} ${BUBBLE_BOX.w} ${BUBBLE_BOX.h}`;
export const BUBBLE_RATIO = BUBBLE_BOX.w / BUBBLE_BOX.h;


export const AVATAR_STYLES = {
  default: { bg: '#EBF2FE', content: 'bubble', bubbleFill: BRAND_COLORS.white, dots: BRAND_COLORS.blue },
  anonymous: { bg: BRAND_COLORS.navy, content: 'symbol', symbolVariant: 'mono-white' },
  deleted: { bg: '#EEF0F3', content: 'bubble', bubbleFill: 'none', bubbleStroke: BRAND_COLORS.muted, dots: null },
  system: { bg: BRAND_COLORS.white, border: '#E7E9ED', content: 'symbol', symbolVariant: 'primary' }
};

function symbolInner(variant, hideDots = false, id = 'c') {
  const p = SYMBOL_PALETTES[variant];
  const { x, y, w, h } = SYMBOL_BOX;
  const dots = hideDots ? '' : DOTS.map((d) => `<ellipse cx="${d.cx}" cy="${d.cy}" rx="${d.rx}" ry="${d.ry}" fill="${p.dots}"/>`).join('');
  return (
    `<defs><mask id="${id}m" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><path d="${BUBBLE_PATH}" fill="#000"/></mask>` +
    `<clipPath id="${id}c"><path d="${FLAME_PATH}"/></clipPath></defs>` +
    `<path d="${FLAME_PATH}" fill="${p.flame}" mask="url(#${id}m)"/>` + (
    p.bubble ? `<path d="${BUBBLE_PATH}" fill="${p.bubble}" clip-path="url(#${id}c)"/>` : '') +
    dots);

}

export function symbolSvg(variant = 'primary', hideDots = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${SYMBOL_VIEWBOX}" width="${SYMBOL_BOX.w}" height="${SYMBOL_BOX.h}">${symbolInner(variant, hideDots)}</svg>`;
}

export function lockupSvg(tone) {
  const inverse = tone === 'inverse';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 120" width="420" height="120">` + (
    inverse ? `<rect width="420" height="120" rx="24" fill="${BRAND_COLORS.blue}"/>` : '') +
    `<svg x="22" y="12" width="68" height="96" viewBox="${SYMBOL_VIEWBOX}">${symbolInner(inverse ? 'inverse' : 'primary')}</svg>` +
    `<text x="104" y="80" font-family="Inter, 'Helvetica Neue', Arial, sans-serif" font-weight="800" font-size="58" letter-spacing="-2" fill="${inverse ? BRAND_COLORS.white : BRAND_COLORS.navy}">Chactivo</text></svg>`);
}

export function avatarSvg(kind) {
  const s = AVATAR_STYLES[kind];
  let content = '';
  if (s.content === 'symbol' && s.symbolVariant) {
    const h = 148;
    const w = h * SYMBOL_RATIO;
    content = `<svg x="${(256 - w) / 2}" y="${(256 - h) / 2}" width="${w}" height="${h}" viewBox="${SYMBOL_VIEWBOX}">${symbolInner(s.symbolVariant)}</svg>`;
  } else {
    const h = 128;
    const w = h * BUBBLE_RATIO;
    const dots = s.dots ? DOTS.map((d) => `<ellipse cx="${d.cx}" cy="${d.cy}" rx="${d.rx}" ry="${d.ry}" fill="${s.dots}"/>`).join('') : '';
    content =
    `<svg x="${(256 - w) / 2 + 4}" y="${(256 - h) / 2 + 6}" width="${w}" height="${h}" viewBox="${BUBBLE_VIEWBOX}">` +
    `<path d="${BUBBLE_PATH}" fill="${s.bubbleFill}" ${s.bubbleStroke ? `stroke="${s.bubbleStroke}" stroke-width="40" stroke-linejoin="round"` : ''}/>${dots}</svg>`;
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">` +
    `<circle cx="128" cy="128" r="128" fill="${s.bg}"/>` + (
    s.border ? `<circle cx="128" cy="128" r="127" fill="none" stroke="${s.border}" stroke-width="2"/>` : '') +
    content +
    `</svg>`);
}

export function buildSvgAsset(kind) {
  switch (kind) {
    case 'lockup-primary':
      return lockupSvg('primary');
    case 'lockup-inverse':
      return lockupSvg('inverse');
    case 'symbol':
    case 'favicon':
      return symbolSvg('primary');
    case 'symbol-white':
      return symbolSvg('mono-white');
    case 'symbol-mono':
      return symbolSvg('mono-black');
    case 'avatar-default':
      return avatarSvg('default');
    case 'avatar-anonymous':
      return avatarSvg('anonymous');
    case 'avatar-deleted':
      return avatarSvg('deleted');
    case 'avatar-system':
      return avatarSvg('system');
  }
}

export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function renderSymbolPng(spec) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = spec.size;
      canvas.height = spec.size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas no disponible'));
      if (spec.background) {
        ctx.fillStyle = spec.background;
        ctx.fillRect(0, 0, spec.size, spec.size);
      }
      const h = spec.size * spec.scale;
      const w = h * SYMBOL_RATIO;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (spec.size - w) / 2, (spec.size - h) / 2, w, h);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = svgDataUrl(symbolSvg(spec.variant, spec.hideDots));
  });
}

/**
 * Review-only visual assets. These are deterministic inline SVGs so the
 * `audit=full` harness renders a photo-like surface without touching the
 * production photo contract, storage or network.
 */
const svgData = (svg: string) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;

const palette = [
  ['#2563eb', '#bfdbfe'],
  ['#db2777', '#fbcfe8'],
  ['#059669', '#a7f3d0'],
  ['#f59e0b', '#fde68a'],
  ['#7c3aed', '#ddd6fe'],
  ['#0891b2', '#a5f3fc'],
] as const;

export function demoAvatar(index: number, name: string) {
  const [primary, secondary] = palette[index % palette.length]!;
  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient></defs><rect width="96" height="96" rx="28" fill="url(#g)"/><circle cx="48" cy="39" r="17" fill="#fff" fill-opacity=".94"/><path d="M20 87c3-19 14-29 28-29s25 10 28 29" fill="#fff" fill-opacity=".94"/><text x="48" y="93" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="700" fill="${primary}">${initials}</text></svg>`);
}

export function demoOpinImage(index: number) {
  const [primary, secondary] = palette[(index + 2) % palette.length]!;
  const labels = ['Café de barrio', 'Panoramas', 'Ciudad', 'Aire libre', 'Música'];
  const label = labels[index % labels.length]!;
  return svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 320"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient></defs><rect width="720" height="320" fill="url(#g)"/><circle cx="120" cy="95" r="62" fill="#fff" fill-opacity=".2"/><circle cx="594" cy="232" r="104" fill="#fff" fill-opacity=".16"/><path d="M80 240c80-86 145-88 220-22 56 49 108 55 173 0 58-48 111-47 169-6v108H80z" fill="#fff" fill-opacity=".18"/><text x="44" y="58" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#fff" fill-opacity=".9">OPIN</text><text x="44" y="270" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="#fff">${label}</text></svg>`);
}

export function demoRoomImage(index: number) {
  const [primary, secondary] = palette[(index + 1) % palette.length]!;
  const labels = ['Café en la ciudad', 'Panorama del sábado', 'Buenas vibras', 'Datos para el finde'];
  const label = labels[index % labels.length]!;
  return svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${primary}"/><stop offset="1" stop-color="${secondary}"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="520" cy="96" r="80" fill="#fff" fill-opacity=".2"/><path d="M0 280c94-70 173-52 238-3 74 55 141 62 227 9 65-40 116-41 175-12v86H0z" fill="#fff" fill-opacity=".2"/><text x="34" y="52" font-family="Arial,sans-serif" font-size="20" font-weight="700" fill="#fff" fill-opacity=".9">SALA</text><text x="34" y="310" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#fff">${label}</text></svg>`);
}

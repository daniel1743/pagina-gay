import {
  ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, BeerIcon, CalendarHeartIcon, ClockIcon, CoffeeIcon, CrownIcon,
  Disc3Icon, DogIcon, DramaIcon, DumbbellIcon, EyeIcon, FlagIcon, FlameIcon, GemIcon, HandIcon,
  HeartHandshakeIcon, HeartIcon, LaughIcon, LeafIcon, MartiniIcon, MessageCircleHeartIcon, MoonIcon,
  MoonStarIcon, MusicIcon, NavigationIcon, PartyPopperIcon, PawPrintIcon, RainbowIcon, SofaIcon,
  SparklesIcon, StarIcon, ThumbsUpIcon, WavesIcon, ZapIcon, type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { BrandFire } from '@/components/v2/brand/BrandFire';
import { cn } from '@/lib/utils';

export type ReviewStickerTone = 'fire' | 'brand' | 'navy' | 'pink' | 'mint' | 'sun' | 'lilac' | 'bear' | 'night' | 'rainbow' | 'trans';
export type ReviewStickerDefinition = { id: string; label: string; text?: string; icon?: LucideIcon; tone: ReviewStickerTone; tilt?: number };

/** Exact Magic Chactivo sticker catalogue (46 entries), kept review-only. */
export const REVIEW_STICKERS: ReviewStickerDefinition[] = [
  { id: 'orgullo', label: 'Orgullo', text: 'Orgullo', icon: RainbowIcon, tone: 'rainbow', tilt: -4 },
  { id: 'corazon-arcoiris', label: 'Corazón arcoíris', icon: HeartIcon, tone: 'rainbow', tilt: 3 },
  { id: 'amor-es-amor', label: 'Amor es amor', text: 'Amor es amor', tone: 'rainbow', tilt: -2 },
  { id: 'marcha', label: 'A la marcha', text: 'A la marcha', icon: FlagIcon, tone: 'rainbow', tilt: 2 },
  { id: 'trans', label: 'Con orgullo', text: 'Con orgullo', icon: HeartIcon, tone: 'trans', tilt: -3 },
  { id: 'fuego', label: 'Fuego', text: 'Fuego', icon: FlameIcon, tone: 'fire', tilt: 4 },
  { id: 'uff', label: 'Uff', text: 'Uff', icon: FlameIcon, tone: 'pink', tilt: -5 },
  { id: 'hola', label: 'Hola', text: 'Hola', icon: HandIcon, tone: 'brand', tilt: -3 },
  { id: 'que-rico', label: 'Qué rico', text: 'Qué rico', icon: SparklesIcon, tone: 'pink', tilt: 3 },
  { id: 'vamos', label: 'Vamos', text: 'Vamos', icon: ZapIcon, tone: 'sun', tilt: -4 },
  { id: 'te-leo', label: 'Te leo', text: 'Te leo', icon: EyeIcon, tone: 'lilac', tilt: 2 },
  { id: 'me-gusta', label: 'Me gusta', text: 'Me gusta', icon: ThumbsUpIcon, tone: 'brand', tilt: 3 },
  { id: 'jajaja', label: 'Jajaja', text: 'Jajaja', icon: LaughIcon, tone: 'sun', tilt: -2 },
  { id: 'activo', label: 'Activo', text: 'Activo', icon: ArrowUpIcon, tone: 'navy', tilt: -3 },
  { id: 'pasivo', label: 'Pasivo', text: 'Pasivo', icon: ArrowDownIcon, tone: 'pink', tilt: 3 },
  { id: 'versatil', label: 'Versátil', text: 'Versátil', icon: ArrowUpDownIcon, tone: 'lilac', tilt: -2 },
  { id: 'ahora', label: 'Ahora', text: 'Ahora', icon: ClockIcon, tone: 'mint', tilt: 4 },
  { id: 'oso', label: 'Oso', text: 'Oso', icon: PawPrintIcon, tone: 'bear', tilt: -4 },
  { id: 'guino', label: 'Guiño', text: ';)', tone: 'sun', tilt: 5 },
  { id: 'beso', label: 'Beso', text: 'Muak', icon: HeartIcon, tone: 'pink', tilt: -3 },
  { id: 'coqueto', label: 'Coqueto', text: 'Coqueto', icon: SparklesIcon, tone: 'lilac', tilt: 3 },
  { id: 'drama', label: 'Drama', text: 'Drama', icon: DramaIcon, tone: 'night', tilt: -4 },
  { id: 'fiesta', label: 'Fiesta', text: 'Fiesta', icon: PartyPopperIcon, tone: 'pink', tilt: 4 },
  { id: 'cafe', label: 'Cafecito', text: 'Cafecito', icon: CoffeeIcon, tone: 'bear', tilt: -2 },
  { id: 'gym', label: 'Gym', text: 'Gym', icon: DumbbellIcon, tone: 'navy', tilt: 3 },
  { id: 'playa', label: 'Playa', text: 'Playa', icon: WavesIcon, tone: 'mint', tilt: -3 },
  { id: 'cita', label: 'Cita', text: 'Cita', icon: CalendarHeartIcon, tone: 'pink', tilt: 2 },
  { id: 'match', label: 'Match', text: 'Match', icon: HeartHandshakeIcon, tone: 'brand', tilt: -4 },
  { id: 'crush', label: 'Crush', text: 'Crush', icon: HeartIcon, tone: 'fire', tilt: 3 },
  { id: 'brillo', label: 'Brillo', text: 'Brillo', icon: SparklesIcon, tone: 'sun', tilt: -3 },
  { id: 'noche', label: 'Noche', text: 'Noche', icon: MoonStarIcon, tone: 'night', tilt: 2 },
  { id: 'after', label: 'After', text: 'After', icon: Disc3Icon, tone: 'lilac', tilt: -4 },
  { id: 'domingo', label: 'Domingo', text: 'Domingo', icon: SofaIcon, tone: 'mint', tilt: 3 },
  { id: 'slay', label: 'Slay', text: 'Slay', icon: CrownIcon, tone: 'sun', tilt: -3 },
  { id: 'diva', label: 'Diva', text: 'Diva', icon: GemIcon, tone: 'lilac', tilt: 4 },
  { id: 'ojitos', label: 'Ojitos', text: 'Ojitos', icon: EyeIcon, tone: 'pink', tilt: -2 },
  { id: 'escribeme', label: 'Escríbeme', text: 'Escríbeme', icon: MessageCircleHeartIcon, tone: 'brand', tilt: 3 },
  { id: 'en-camino', label: 'En camino', text: 'En camino', icon: NavigationIcon, tone: 'mint', tilt: -3 },
  { id: 'chao', label: 'Chao', text: 'Chao', icon: HandIcon, tone: 'lilac', tilt: 4 },
  { id: 'buenas-noches', label: 'Buenas noches', text: 'Buenas noches', icon: MoonIcon, tone: 'night', tilt: -2 },
  { id: 'chela', label: 'Una chela', text: 'Una chela', icon: BeerIcon, tone: 'sun', tilt: 3 },
  { id: 'salud', label: 'Salud', text: 'Salud', icon: MartiniIcon, tone: 'pink', tilt: -4 },
  { id: 'perrhijo', label: 'Perrhijo', text: 'Perrhijo', icon: DogIcon, tone: 'bear', tilt: 2 },
  { id: 'el-te', label: 'El té', text: 'El té', icon: LeafIcon, tone: 'mint', tilt: -3 },
  { id: 'que-guapo', label: 'Qué guapo', text: 'Qué guapo', icon: StarIcon, tone: 'fire', tilt: 3 },
  { id: 'te-extrano', label: 'Te extraño', text: 'Te extraño', icon: HeartIcon, tone: 'lilac', tilt: -2 },
  { id: 'temazo', label: 'Temazo', text: 'Temazo', icon: MusicIcon, tone: 'navy', tilt: 4 },
];

const TONES: Record<ReviewStickerTone, { bg: string; fg: string; stripes?: string[] }> = {
  fire: { bg: '#FF5A1F', fg: '#FFFFFF' }, brand: { bg: '#1762F0', fg: '#FFFFFF' }, navy: { bg: '#18202F', fg: '#FF6FB5' },
  pink: { bg: '#FF2D95', fg: '#FFFFFF' }, mint: { bg: '#2ED3A0', fg: '#0B3B2E' }, sun: { bg: '#FFC93C', fg: '#18202F' },
  lilac: { bg: '#8A5CFF', fg: '#FFFFFF' }, bear: { bg: '#8A5A3C', fg: '#FFE7CC' }, night: { bg: '#1B1F3B', fg: '#FFD84D' },
  rainbow: { bg: '#FFFFFF', fg: '#18202F', stripes: ['#E40303', '#FF8C00', '#FFED00', '#008026', '#004DFF', '#750787'] },
  trans: { bg: '#FFFFFF', fg: '#18202F', stripes: ['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA'] },
};

export function findReviewSticker(id: string) { return REVIEW_STICKERS.find((sticker) => sticker.id === id); }

export function ReviewSticker({ sticker, size = 124 }: { sticker: ReviewStickerDefinition; size?: number }) {
  const tone = TONES[sticker.tone];
  const Icon = sticker.icon;
  const striped = Boolean(tone.stripes);
  const huge = Boolean(sticker.text && sticker.text.length <= 3 && !Icon);
  const textSize = huge ? size * 0.42 : sticker.text && sticker.text.length > 9 ? size * 0.12 : size * 0.155;
  return (
    <span role="img" aria-label={`Sticker ${sticker.label}`} className="relative inline-flex select-none" style={{ width: size, height: size }}>
      <span className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[30%] border-white shadow-e2" style={{ background: tone.bg, color: tone.fg, transform: `rotate(${sticker.tilt ?? 0}deg)`, borderWidth: Math.max(2, Math.round(size * 0.04)), gap: size * 0.05 }}>
        {tone.stripes && <span className="absolute inset-0 flex flex-col" aria-hidden>{tone.stripes.map((color, index) => <span key={index} className="flex-1" style={{ background: color }} />)}</span>}
        {Icon && <span className={cn('relative flex items-center justify-center rounded-full', striped && 'bg-white')} style={{ width: size * (striped ? 0.4 : 0.44), height: size * (striped ? 0.4 : 0.44) }}><Icon strokeWidth={2.6} style={{ width: size * (striped ? 0.24 : 0.36), height: size * (striped ? 0.24 : 0.36) }} aria-hidden /></span>}
        {sticker.text && <span className={cn('relative max-w-[88%] text-center font-black uppercase leading-[0.95] tracking-tight', striped && 'rounded-md bg-white px-1.5 py-0.5')} style={{ fontSize: textSize }}>{sticker.text}</span>}
      </span>
    </span>
  );
}

export function ReviewStickerPicker({ onSelect }: { onSelect: (stickerId: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0">
      <button type="button" aria-label="Stickers Chactivo" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <BrandFire size={20} />
      </button>
      {open && <div role="dialog" aria-label="Stickers Chactivo" className="absolute bottom-[calc(100%+0.5rem)] left-0 z-30 max-h-[min(60svh,28rem)] w-[min(20rem,calc(100vw-1rem))] max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-line bg-surface-elevated p-2 shadow-e3">
        <div className="flex items-center justify-between px-2 pb-1.5 pt-1"><span className="text-[13px] font-bold text-fg">Stickers Chactivo</span><span className="text-[11px] text-fg-muted">{REVIEW_STICKERS.length}</span></div>
        <div className="grid max-h-[min(22rem,52vh)] grid-cols-4 gap-x-1 gap-y-2 overflow-y-auto overscroll-contain pb-1 sm:grid-cols-5">
          {REVIEW_STICKERS.map((sticker) => <button key={sticker.id} type="button" onClick={() => { onSelect(sticker.id); setOpen(false); }} aria-label={`Usar sticker ${sticker.label}`} className="flex min-h-11 flex-col items-center gap-1 rounded-2xl px-1 pb-1 pt-2 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ReviewSticker sticker={sticker} size={56} /><span className="w-full truncate text-center text-[10px] font-medium text-fg-muted">{sticker.label}</span></button>)}
        </div>
      </div>}
    </div>
  );
}

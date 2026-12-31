import { useEffect, useMemo, useRef, useState } from 'react';
import { FlameIcon, LockIcon, SparklesIcon, XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ChatStickerTier = 'free' | 'plus';

export type ChatStickerEntry = Readonly<{
  id: string;
  slug: string;
  category: string;
  assetPath: string;
  previewPath: string;
  status: string;
  sortOrder: number;
  altText: string;
  version: string;
  tier: ChatStickerTier;
}>;

export const CHAT_STICKERS_MANIFEST_PATH = '/stickers/v1/chat/chat-stickers-manifest.json';

function isValidStickerEntry(value: unknown): value is ChatStickerEntry {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r['id'] === 'string'
    && typeof r['assetPath'] === 'string'
    && r['assetPath'].startsWith('/stickers/v1/chat/')
    && (r['tier'] === 'free' || r['tier'] === 'plus')
    && r['status'] === 'approved'
  );
}

/**
 * Selector de stickers para el chat (Prototipo visual local).
 * - Lee la clasificación `tier` (`free` | `plus`) exclusivamente desde
 *   `chat-stickers-manifest.json` (nunca por número de archivo).
 * - Botón con ícono de llama Chactivo junto a emoticones.
 * - Pestañas separadas Gratis / Chactivo Plus (bloqueados con candado y aviso).
 */
export function ChatStickerPicker({
  onPickSticker,
  disabled = false,
  initialEntries,
}: {
  onPickSticker: (sticker: ChatStickerEntry) => void;
  disabled?: boolean;
  initialEntries?: readonly ChatStickerEntry[];
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ChatStickerTier>('free');
  const [entries, setEntries] = useState<readonly ChatStickerEntry[]>(initialEntries ?? []);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(() => new Set());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || entries.length > 0 || initialEntries) return;
    let alive = true;
    setLoading(true);
    setLoadError(false);
    void fetch(CHAT_STICKERS_MANIFEST_PATH)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP_' + res.status))))
      .then((json: unknown) => {
        if (!alive) return;
        const parsed = Array.isArray(json) ? json.filter(isValidStickerEntry) : [];
        setEntries(parsed);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [open, entries.length, initialEntries]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const visibleEntries = useMemo(
    () => entries.filter((entry) => !failedIds.has(entry.id)),
    [entries, failedIds],
  );
  const freeStickers = useMemo(
    () => visibleEntries.filter((entry) => entry.tier === 'free'),
    [visibleEntries],
  );
  const plusStickers = useMemo(
    () => visibleEntries.filter((entry) => entry.tier === 'plus'),
    [visibleEntries],
  );
  const activeList = tab === 'free' ? freeStickers : plusStickers;

  const handleSelect = (sticker: ChatStickerEntry) => {
    if (sticker.tier === 'plus') {
      setLockedNotice('Este sticker estará disponible en un plan superior próximamente.');
      return;
    }
    setLockedNotice(null);
    onPickSticker(sticker);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Abrir stickers"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          setLockedNotice(null);
          setOpen((prev) => !prev);
        }}
        className={cn(
          'flex h-11 w-10 items-center justify-center rounded-full text-brand transition-colors hover:bg-surface/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-50',
          open && 'bg-brand-soft text-brand',
        )}
      >
        <FlameIcon className="h-[21px] w-[21px]" aria-hidden />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Selector de stickers"
          data-chat-sticker-picker
          className="absolute bottom-13 left-0 z-30 flex w-[calc(100vw-24px)] max-w-[356px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-e2 sm:w-[356px]"
        >
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <div role="tablist" aria-label="Categorías de stickers" className="inline-flex gap-1 rounded-xl bg-surface-muted p-0.5">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'free'}
                onClick={() => { setTab('free'); setLockedNotice(null); }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  tab === 'free' ? 'bg-surface text-fg shadow-e1' : 'text-fg-muted hover:text-fg',
                )}
              >
                <FlameIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
                Gratis ({freeStickers.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'plus'}
                onClick={() => { setTab('plus'); setLockedNotice(null); }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                  tab === 'plus' ? 'bg-surface text-fg shadow-e1' : 'text-fg-muted hover:text-fg',
                )}
              >
                <LockIcon className="h-3 w-3 text-brand" aria-hidden />
                Chactivo Plus ({plusStickers.length})
              </button>
            </div>
            <button
              type="button"
              aria-label="Cerrar stickers"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
            >
              <XIcon className="h-4 w-4" aria-hidden />
            </button>
          </div>

          {lockedNotice && (
            <div
              role="status"
              data-sticker-plus-notice
              className="flex items-start gap-2 border-b border-brand/20 bg-brand-soft/65 px-3 py-2 text-left"
            >
              <SparklesIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold text-fg">Pack Chactivo Plus</p>
                <p className="text-[11.5px] leading-snug text-fg-muted">{lockedNotice}</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar aviso de plan"
                onClick={() => setLockedNotice(null)}
                className="rounded p-0.5 text-fg-muted hover:text-fg"
              >
                <XIcon className="h-3 w-3" aria-hidden />
              </button>
            </div>
          )}

          <div className="max-h-[42vh] overflow-y-auto p-2.5 sm:max-h-[300px]">
            {loading ? (
              <p className="py-8 text-center text-xs text-fg-muted">Cargando stickers…</p>
            ) : loadError ? (
              <p className="py-8 text-center text-xs text-fg-muted">No pudimos cargar el catálogo de stickers.</p>
            ) : activeList.length === 0 ? (
              <p className="py-8 text-center text-xs text-fg-muted">No hay stickers en esta categoría.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {activeList.map((sticker) => {
                  const isPlus = sticker.tier === 'plus';
                  return (
                    <button
                      key={sticker.id}
                      type="button"
                      aria-label={isPlus ? `${sticker.altText} (Plan Plus)` : sticker.altText}
                      aria-disabled={isPlus ? 'true' : undefined}
                      onClick={() => handleSelect(sticker)}
                      className={cn(
                        'group relative flex aspect-square items-center justify-center rounded-xl p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                        isPlus ? 'bg-surface-muted/45 hover:bg-brand-soft/45' : 'hover:bg-surface-muted',
                      )}
                    >
                      <img
                        src={sticker.previewPath || sticker.assetPath}
                        alt={sticker.altText}
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        onError={() => {
                          setFailedIds((prev) => {
                            const next = new Set(prev);
                            next.add(sticker.id);
                            return next;
                          });
                        }}
                        className={cn(
                          'h-14 w-14 select-none object-contain transition-transform duration-150 sm:h-16 sm:w-16',
                          isPlus ? 'opacity-80 group-hover:scale-105' : 'group-hover:scale-110 group-active:scale-95',
                        )}
                      />
                      {isPlus && (
                        <span
                          aria-hidden
                          className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy/85 text-white shadow-sm"
                        >
                          <LockIcon className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Burbuja de vista previa local de sticker en el chat (estilo WhatsApp).
 * - Transparencia pura sin fondo de burbuja.
 * - Tamaño equilibrado: 128×128px desktop / 112×112px móvil (aspect-square fijo).
 * - No persiste en servidor ni en localStorage (solo prototipo visual local).
 */
export function LocalStickerBubble({
  sticker,
  createdAt,
}: {
  sticker: ChatStickerEntry;
  createdAt: string;
}) {
  const time = new Date(createdAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  return (
    <li data-local-sticker-bubble={sticker.id} className="mt-2 flex flex-col items-end">
      <div className="relative inline-flex flex-col items-end">
        <div className="aspect-square h-28 w-28 bg-transparent sm:h-32 sm:w-32">
          <img
            src={sticker.assetPath}
            alt={sticker.altText}
            width={128}
            height={128}
            decoding="async"
            draggable={false}
            className="h-full w-full select-none border-0 bg-transparent object-contain"
          />
        </div>
        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-navy/65 px-2 py-0.5 text-[11px] font-medium text-white">
          <span>Vista previa local</span>
          <span aria-hidden>·</span>
          <time dateTime={createdAt}>{time}</time>
        </span>
      </div>
    </li>
  );
}

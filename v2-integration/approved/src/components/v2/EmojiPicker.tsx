import { useEffect, useRef, useState } from 'react';
import { SmileIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconButton } from './ui/IconButton';

/**
 * Frontend-only emoji picker: it inserts Unicode into the normal textarea, so
 * the payload stays the same `content` string. No sticker object, no media
 * reference, no new operation.
 */
const EMOJIS = [
  { emoji: '😀', label: 'sonriente' },
  { emoji: '😄', label: 'risa' },
  { emoji: '😁', label: 'sonrisa amplia' },
  { emoji: '😂', label: 'carcajada' },
  { emoji: '🙂', label: 'leve sonrisa' },
  { emoji: '😉', label: 'guiño' },
  { emoji: '😊', label: 'contento' },
  { emoji: '😍', label: 'enamorado' },
  { emoji: '😘', label: 'beso' },
  { emoji: '😎', label: 'con gafas de sol' },
  { emoji: '🤔', label: 'pensativo' },
  { emoji: '😅', label: 'risa nerviosa' },
  { emoji: '😢', label: 'triste' },
  { emoji: '😭', label: 'llanto' },
  { emoji: '😡', label: 'enfadado' },
  { emoji: '😴', label: 'durmiendo' },
  { emoji: '🤗', label: 'abrazo' },
  { emoji: '😮', label: 'sorprendido' },
  { emoji: '😱', label: 'asustado' },
  { emoji: '🥳', label: 'celebrando' },
  { emoji: '😇', label: 'inocente' },
  { emoji: '🙃', label: 'sonrisa invertida' },
  { emoji: '😬', label: 'incómodo' },
  { emoji: '🤩', label: 'fascinado' },
  { emoji: '🥰', label: 'cariño' },
  { emoji: '😋', label: 'saboreando' },
  { emoji: '🤤', label: 'babeando' },
  { emoji: '🙄', label: 'ojos en blanco' },
  { emoji: '😏', label: 'sonrisa pícara' },
  { emoji: '😐', label: 'neutral' },
  { emoji: '🤐', label: 'boca cerrada' },
  { emoji: '😷', label: 'mascarilla' },
  { emoji: '🤒', label: 'enfermo' },
  { emoji: '💪', label: 'fuerza' },
  { emoji: '👏', label: 'aplauso' },
  { emoji: '🙌', label: 'manos arriba' },
  { emoji: '👍', label: 'pulgar arriba' },
  { emoji: '👎', label: 'pulgar abajo' },
  { emoji: '❤️', label: 'corazón' },
  { emoji: '🔥', label: 'fuego' },
  { emoji: '✨', label: 'brillos' },
  { emoji: '🌈', label: 'arcoíris' },
  { emoji: '👋', label: 'saludo' },
] as const;

const COLUMNS = 8;

export function EmojiPicker({ onPick, disabled, align = 'end' }: { onPick: (emoji: string) => void; disabled?: boolean; align?: 'start' | 'end' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Escape closes and returns focus to the trigger; an outside press just closes.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panel.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    const focusFirst = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-emoji]')?.focus(), 20);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(focusFirst);
    };
  }, [open]);

  const buttons = () => Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('[data-emoji]') ?? []);

  const move = (delta: number) => {
    const nodes = buttons();
    if (!nodes.length) return;
    const current = nodes.indexOf(document.activeElement as HTMLButtonElement);
    const next = Math.max(0, Math.min(nodes.length - 1, (current < 0 ? 0 : current) + delta));
    nodes[next]?.focus();
    setActive(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: COLUMNS,
      ArrowUp: -COLUMNS,
      Home: -EMOJIS.length,
      End: EMOJIS.length,
    };
    const delta = map[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    move(delta);
  };

  return (
    <div className="relative shrink-0">
      <IconButton
        ref={trigger}
        label="Emojis"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        className="h-11 w-11"
        icon={<SmileIcon className="h-5 w-5" />}
        onClick={() => setOpen((o) => !o)}
      />
      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label="Emojis"
          onKeyDown={onKeyDown}
          className={cn('absolute bottom-full z-20 mb-2 w-[min(19rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface-elevated p-2 shadow-e3', align === 'start' ? 'left-0' : 'right-0')}
        >
          <div className="grid grid-cols-8 gap-0.5">
            {EMOJIS.map((item, i) => (
              <button
                key={item.emoji}
                type="button"
                data-emoji={item.emoji}
                aria-label={item.label}
                title={item.label}
                tabIndex={i === active ? 0 : -1}
                onFocus={() => setActive(i)}
                onClick={() => {
                  onPick(item.emoji);
                  setOpen(false);
                }}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg text-xl',
                  'hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                )}
              >
                <span aria-hidden>{item.emoji}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

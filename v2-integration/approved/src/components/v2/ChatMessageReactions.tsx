import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export const CHAT_REACTION_EMOJIS = ['🔥', '❤️', '😂', '😮', '👍', '😈'] as const;
export type ChatReactionEmoji = (typeof CHAT_REACTION_EMOJIS)[number];

const REACTION_LABEL: Record<ChatReactionEmoji, string> = {
  '🔥': 'Fuego',
  '❤️': 'Me encanta',
  '😂': 'Risa',
  '😮': 'Sorpresa',
  '👍': 'Me gusta',
  '😈': 'Pícaro',
};

/**
 * Píldora flotante de 6 reacciones rápidas estilo WhatsApp / Telegram.
 * - Desktop: se abre desde el botón `Reaccionar` en la barra hover.
 * - Móvil: se abre con long-press (~350ms) sobre la burbuja o tocando `Reaccionar`.
 * - Cierra al seleccionar un emoji, presionar Escape o tocar fuera.
 */
export function ReactionBarPopover({
  open,
  align,
  activeReaction,
  onSelect,
  onClose,
}: {
  open: boolean;
  align: 'start' | 'end';
  activeReaction: ChatReactionEmoji | null;
  onSelect: (emoji: ChatReactionEmoji) => void;
  onClose: () => void;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label="Reacciones rápidas"
      data-chat-reaction-bar
      className={cn(
        'absolute bottom-full z-30 mb-1.5 inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2 py-1 shadow-e2 backdrop-blur-sm',
        align === 'end' ? 'right-0' : 'left-0',
      )}
    >
      {CHAT_REACTION_EMOJIS.map((emoji) => {
        const selected = activeReaction === emoji;
        return (
          <button
            key={emoji}
            type="button"
            aria-label={`Reaccionar con ${REACTION_LABEL[emoji]}`}
            aria-pressed={selected}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(emoji);
              onClose();
            }}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full text-[18px] leading-none transition-transform duration-150 hover:scale-125 active:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
              selected ? 'bg-brand-soft ring-1 ring-brand/40' : 'hover:bg-surface-muted',
            )}
          >
            <span aria-hidden>{emoji}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Píldoras compactas de reacciones debajo de la burbuja del mensaje.
 * Regla tipo WhatsApp: 1 reacción activa por usuario por mensaje (toggle en 1 clic).
 */
export function ReactionPills({
  reaction,
  align,
  onToggle,
}: {
  reaction: ChatReactionEmoji | null;
  align: 'start' | 'end';
  onToggle: (emoji: ChatReactionEmoji) => void;
}) {
  if (!reaction) return null;
  return (
    <div
      data-chat-reaction-pills
      className={cn('relative z-[2] -mt-1.5 flex flex-wrap gap-1 px-1', align === 'end' ? 'justify-end' : 'justify-start')}
    >
      <button
        type="button"
        aria-label={`Quitar reacción ${REACTION_LABEL[reaction]}`}
        aria-pressed="true"
        onClick={(e) => {
          e.stopPropagation();
          onToggle(reaction);
        }}
        className="inline-flex h-6 items-center gap-1 rounded-full border border-brand/35 bg-brand-soft px-2 text-[12px] font-semibold text-fg shadow-xs transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span aria-hidden className="text-[13px] leading-none">{reaction}</span>
        <span className="tabular-nums text-[11px] font-bold text-brand">1</span>
      </button>
    </div>
  );
}

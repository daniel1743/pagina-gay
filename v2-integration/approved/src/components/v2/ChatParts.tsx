import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode, type Ref } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  CameraIcon,
  CheckIcon,
  CopyIcon,
  FlagIcon,
  ImageOffIcon,
  ImagePlusIcon,
  InfoIcon,
  MapPinIcon,
  MoreHorizontalIcon,
  ReplyIcon,
  SendHorizontalIcon,
  SmilePlusIcon,
  StarIcon,
  TagIcon,
  XIcon,
} from 'lucide-react';
import type { AuthorVM, Failure, MessageVM, PhotoPresentation, ProfileVM } from '@/contracts/models';
import { isPhotoRequiredFailure, PHOTO_REQUIRED_NOTICE, type PhotoRequiredNoticeContent } from '@/v2/temporary-avatar';
import { newMutationId, ports, useApp, useOp } from '@/v2/runtime';
import { displayComunaName } from '@/v2/comunas-chile';
import { useEntryProfile } from '@/v2/entry-profile';
import { RoleStickerBadge } from './RoleStickerBadge';
import { resolvePreferenceLabels, resolveProfileTags } from './ProfileDetailsSections';
import {
  ReactionBarPopover,
  ReactionPills,
  type ChatReactionEmoji,
} from './ChatMessageReactions';
import { cn } from '@/lib/utils';
import { authorNameTone, formatClock } from './chat-format';
import { groupMessages } from './chat-grouping';
import { messageNotice, NOTICE_TEXT, type MessageNoticeKind } from './chat-notices';
import { replyPreview } from './chat-reply-selection';
import { prefersReducedMotion } from './chat-scroll';
import { useSwipeReply } from './chat-swipe';
import { Avatar } from './ui/Avatar';
import { ReportDialog } from './SafetyActions';
import { IconButton } from './ui/IconButton';
import { Menu, type MenuItem } from './ui/Menu';
import { EmojiPicker } from './EmojiPicker';
import { Modal } from './ui/Modal';

const RECEIPT: Record<MessageVM['receipt'], string> = {
  sent: 'Enviado',
  delivered: 'Entregado',
  read: 'Leído',
  unknown: 'Sin confirmación',
};

const CHAT_AVATAR_SIZE = { sm: '[&>span:first-child]:h-9 [&>span:first-child]:w-9', md: '' } as const;

// V2.1 / DEFERRED TO POST-MVP:
// Preserved tab definitions for V2.1:
//   { to: '/chat/privados', label: 'Privados', key: 'privados' },
//   { to: '/chat/solicitudes', label: 'Solicitudes', key: 'solicitudes' },
// MVP V2.0 renders only active rooms ('salas'):
const TABS: ReadonlyArray<{ to: '/chat/salas' | '/chat/privados' | '/chat/solicitudes'; label: string; key: 'salas' | 'privados' | 'solicitudes' }> = [
  { to: '/chat/salas', label: 'Salas', key: 'salas' },
];

/**
 * Section navigation. Plain links styled as a segmented control: `aria-current`
 * marks the section, so no fake tab roles and no `aria-pressed` button set.
 * The badge slot carries a real count supplied by the caller (never a state
 * derived from anything but a read): when the read is not available the slot
 * stays empty instead of showing a zero.
 */
export function ChatTabs({ badges }: { badges?: Partial<Record<'privados' | 'solicitudes', ReactNode>> }) {
  const { pathname } = useLocation();
  const badge = (key: (typeof TABS)[number]['key']) => (key === 'salas' ? undefined : badges?.[key]);
  return (
    <nav aria-label="Secciones de chat" className="flex border-b border-line px-2 md:px-3">
      {TABS.map((t) => {
        const active = pathname.startsWith(t.to);
        const slot = badge(t.key);
        return (
          <Link
            key={t.to}
            to={t.to}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap text-[14.5px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
              active ? 'text-fg' : 'text-fg-muted hover:text-fg',
            )}
          >
            {t.label}
            {slot != null && (
              <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-strong px-1 text-[11px] font-bold leading-[18px] text-white">
                {slot}
              </span>
            )}
            {active && <span aria-hidden className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-brand" />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Thread chrome. The back affordance is mobile-only: on desktop the list stays
 * visible next to the thread, so returning is a click away in the sidebar.
 * On mount the title takes focus so keyboard and screen-reader users land in
 * the newly opened conversation instead of the page top.
 */
export function ThreadHeader({
  title,
  subtitle,
  back,
  hideBack = false,
  leading,
  actions,
}: {
  title: ReactNode;
  /** Sólo datos reales (p. ej. la descripción de la sala); nunca un texto inventado. */
  subtitle?: ReactNode;
  back: '/chat/salas' | '/chat/privados';
  hideBack?: boolean;
  leading?: ReactNode;
  actions?: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <header data-chat-header className="pt-safe shrink-0 border-b border-line bg-surface">
      <div className="flex h-14 items-center gap-2 px-2 sm:px-3">
      {!hideBack && (
        <Link
          to={back}
          aria-label="Volver"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-muted hover:text-fg md:hidden"
        >
          <ArrowLeftIcon className="h-5 w-5" aria-hidden />
        </Link>
      )}
      {leading && <span className="mr-0.5 inline-flex shrink-0 md:ml-1.5">{leading}</span>}
      <div className="min-w-0 flex-1 py-1">
        <h1 ref={heading} tabIndex={-1} className="truncate text-[16px] font-bold leading-tight text-fg focus:outline-none">
          {title}
        </h1>
        {subtitle != null && <div className="truncate text-[12.5px] leading-tight text-fg-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
    </header>
  );
}

/**
 * System spine. Rendered as a centred pill in the thread, never as an authored
 * bubble: the screen reader hears "Aviso del sistema" before the text, so a
 * notice is never mistaken for something a person wrote.
 */
export function SystemNotice({
  kind,
  messageId,
  receivedId,
}: {
  kind: MessageNoticeKind;
  messageId?: string;
  receivedId?: string;
}) {
  return (
    <li
      data-message-id={messageId}
      data-received-id={receivedId}
      data-system-notice={kind}
      tabIndex={messageId ? -1 : undefined}
      className="my-2 flex justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <p className="flex max-w-[92%] items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-center text-[12px] font-medium text-fg-muted">
        <InfoIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span>
          <span className="sr-only">Aviso del sistema: </span>
          {NOTICE_TEXT[kind]}
        </span>
      </p>
    </li>
  );
}

/**
 * Marca de persona del chat (burbuja, fila de lista, encabezado del hilo).
 *
 * Regla de foto: sólo se leen bytes **desenfocados** (`photo.readBlurred`) con la
 * presentación que ya trae el contrato. Nunca se pide el original, nunca se
 * aplica `blur` por CSS sobre una foto nítida: si la lectura falla o no hay
 * presentación, el hueco se resuelve con iniciales decorativas — nunca un panel
 * de error dentro de una burbuja ni de una fila navegable.
 */
export function ChatAvatar({ photo, name, size = 'md' }: { photo: PhotoPresentation; name: string; size?: 'sm' | 'md' }) {
  return photo.kind === 'blurred'
    ? <BlurredChatAvatar alt={photo.alt} name={name} size={size} presentationHandle={photo.presentationHandle} photoVersion={photo.photoVersion} />
    : <Avatar name={name} size={size} className={CHAT_AVATAR_SIZE[size]} />;
}

function BlurredChatAvatar({ alt, name, size, presentationHandle, photoVersion }: { alt: string; name: string; size: 'sm' | 'md'; presentationHandle: string; photoVersion: string }) {
  const blob = useOp('photo.readBlurred', { presentationHandle, photoVersion }, [presentationHandle, photoVersion]);
  const url = useChatBlobUrl(blob.data, `${photoVersion}:${presentationHandle}`);
  // Sin bytes (cargando o error) el avatar es el hueco de iniciales: nunca un
  // panel de error dentro de una burbuja, y nunca un `<img>` con el original.
  if (!url) return <Avatar name={name} size={size} className={CHAT_AVATAR_SIZE[size]} />;
  return (
    <span role="img" aria-label={alt || name}>
      <Avatar src={url} name={name} size={size} className={CHAT_AVATAR_SIZE[size]} />
    </span>
  );
}

/** Blob URL local de la lectura desenfocada; se revoca al desmontar o cambiar versión. */
function useChatBlobUrl(blob: Blob | null, identity: string) {
  const [state, setState] = useState<{ identity: string; url: string } | null>(null);
  useEffect(() => {
    if (!blob || typeof URL.createObjectURL !== 'function') {
      setState(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setState({ identity, url });
    return () => URL.revokeObjectURL(url);
  }, [blob, identity]);
  return state?.identity === identity && blob ? state.url : null;
}

/**
 * Vista rápida de perfil desde la conversación.
 * Consume el fragmento del autor y enriquece en vivo con `profile.get` cuando
 * el drawer se abre, mostrando el sticker de rol +50% más grande (54px desktop /
 * 48px móvil), comuna, extracto de Sobre mí y hasta 2 preferencias / 2 etiquetas
 * reales sin inventar datos.
 */
export function ChatQuickProfile({ author, onClose }: { author: AuthorVM | null; onClose: () => void }) {
  const profileId = author?.authorProfileId ?? null;
  const canOpen = Boolean(author?.canOpenAuthorProfile && profileId);
  const { scopeRevision } = useApp();
  const [loaded, setLoaded] = useState<{ profileId: string; data: ProfileVM } | null>(null);
  const [ownId, setOwnId] = useState<string | null>(null);

  useEffect(() => {
    if (!author || !profileId || !canOpen) {
      setLoaded(null);
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    void ports.invoke('profile.get', { profileId }, { scopeRevision, signal: controller.signal }).then((res) => {
      if (!cancelled && res.ok) setLoaded({ profileId, data: res.data });
    });
    void ports.invoke('profile.getOwn', undefined as never, { scopeRevision, signal: controller.signal }).then((res) => {
      if (!cancelled && res.ok) setOwnId(res.data.id);
    });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [author, profileId, canOpen, scopeRevision]);

  const detail = loaded && loaded.profileId === profileId ? loaded.data : null;
  const isSelf = Boolean(profileId && ownId && ownId === profileId);
  const localEntry = useEntryProfile(isSelf ? profileId : null);

  const displayName = detail?.displayName ?? author?.authorDisplayName ?? '';
  const photo = detail?.photo ?? author?.authorAvatarPresentation ?? { kind: 'none' as const, alt: displayName, photoVersion: null };
  const resolvedRole = detail?.roleBadge ?? author?.roleBadge ?? (localEntry?.shareRoleBadge ? localEntry.role : null);
  const comuna = displayComunaName(detail?.city);
  const cleanBio = typeof detail?.bio === 'string' ? detail.bio.trim() : '';
  const allPreferences = resolvePreferenceLabels(localEntry?.practices);
  const previewPreferences = allPreferences.slice(0, 2);
  const allTags = resolveProfileTags({
    presence: detail?.presence,
    isNew: detail?.isNew,
    city: detail?.city,
    selectedTags: localEntry?.tags,
    entryProfile: localEntry
      ? {
          role: localEntry.role,
          practices: [...localEntry.practices],
          orientation: localEntry.orientation,
          genderIdentity: localEntry.genderIdentity,
          shareRoleBadge: localEntry.shareRoleBadge,
        }
      : null,
  });
  const previewTags = allTags.slice(0, 2);

  return (
    <Modal open={Boolean(author)} onClose={onClose} title="Vista rápida" variant="drawer">
      {author && (
        <div data-chat-quick-profile data-profile-id={profileId ?? undefined} className="space-y-4 pb-2">
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <ChatAvatar photo={photo} name={displayName} size="md" />
              {detail?.presence === 'online' && (
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-success" aria-label="En línea" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[20px] font-extrabold leading-tight text-fg">{displayName}</p>
              {comuna ? (
                <p className="mt-1 flex items-center gap-1 text-[13px] text-fg-muted">
                  <MapPinIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{comuna}</span>
                </p>
              ) : (
                <p className="mt-1 text-[13px] text-fg-muted">Perfil desde esta conversación</p>
              )}
            </div>
          </div>

          {resolvedRole && (
            <div
              data-quick-profile-role-card
              className="flex items-center justify-between rounded-2xl border border-line bg-surface-muted/45 px-4 py-3"
            >
              <RoleStickerBadge role={resolvedRole} size="quickView" />
            </div>
          )}

          {cleanBio && (
            <blockquote
              data-quick-profile-bio
              className="line-clamp-2 rounded-r-xl border-l-[3px] border-brand/55 bg-brand-soft/25 px-3.5 py-2.5 font-serif text-[15px] italic leading-relaxed text-fg"
            >
              {cleanBio}
            </blockquote>
          )}

          {previewPreferences.length > 0 && (
            <div className="space-y-1.5" data-quick-profile-preferences>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-fg-muted">
                <StarIcon className="h-3.5 w-3.5" aria-hidden />
                Preferencias
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {previewPreferences.map((label) => (
                  <li key={label} className="inline-flex items-center rounded-full border border-brand/15 bg-brand-soft/75 px-2.5 py-0.5 text-xs font-medium text-fg">
                    {label}
                  </li>
                ))}
                {allPreferences.length > 2 && (
                  <li className="inline-flex items-center rounded-full border border-line bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-fg-muted">
                    +{allPreferences.length - 2}
                  </li>
                )}
              </ul>
            </div>
          )}

          {previewTags.length > 0 && (
            <div className="space-y-1.5" data-quick-profile-tags>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-fg-muted">
                <TagIcon className="h-3.5 w-3.5" aria-hidden />
                Etiquetas
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {previewTags.map((tag) => (
                  <li key={tag.key} className="inline-flex items-center rounded-full border border-brand/15 bg-brand-soft/65 px-2.5 py-0.5 text-xs font-medium text-fg">
                    {tag.label}
                  </li>
                ))}
                {allTags.length > 2 && (
                  <li className="inline-flex items-center rounded-full border border-line bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-fg-muted">
                    +{allTags.length - 2}
                  </li>
                )}
              </ul>
            </div>
          )}

          {canOpen && (
            <Link
              to="/u/$personId"
              params={{ personId: profileId! }}
              onClick={onClose}
              className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Ver perfil completo
            </Link>
          )}
        </div>
      )}
    </Modal>
  );
}

/**
 * One message. Swipe-to-reply is an accelerator only: the reply button stays
 * the labelled, keyboard-reachable path. The menu collects the actions the
 * contract actually supports; nothing else is offered.
 *
 * Composición visual: columna de avatar, nombre y hora del primer mensaje del
 * grupo fuera de la burbuja, hora y acuse sólo para los propios. No hay
 * "escribiendo…", ni reacciones, ni estados de entrega inventados: el acuse es
 * `m.receipt`, la hora es `m.createdAt`.
 */
export function MessageBubble({
  m,
  receivedId,
  onReply,
  onProfile,
  groupStart = true,
  showAuthor = groupStart,
}: {
  m: MessageVM;
  receivedId?: string;
  onReply?: (message: MessageVM) => void;
  onProfile?: (author: AuthorVM) => void;
  groupStart?: boolean;
  /** @deprecated groupEnd ya no cambia la forma de la burbuja; se mantiene por compatibilidad de llamadas. */
  groupEnd?: boolean;
  showAuthor?: boolean;
}) {
  const time = formatClock(m.createdAt);
  const scope: 'room' | 'private' = m.roomId ? 'room' : 'private';
  const [reportOpen, setReportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reactionBarOpen, setReactionBarOpen] = useState(false);
  const [myReaction, setMyReaction] = useState<ChatReactionEmoji | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);
  const swipe = useSwipeReply({
    enabled: Boolean(onReply),
    direction: 1,
    onTrigger: () => onReply?.(m),
  });

  const cancelLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    touchStartPos.current = null;
  };

  useEffect(() => () => cancelLongPress(), []);

  const toggleReaction = (emoji: ChatReactionEmoji) => {
    setMyReaction((prev) => (prev === emoji ? null : emoji));
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLLIElement>) => {
    swipe.onTouchStart(e);
    if (e.touches.length !== 1) return;
    const t = e.touches[0]!;
    touchStartPos.current = { x: t.clientX, y: t.clientY };
    cancelLongPress();
    longPressTimer.current = window.setTimeout(() => {
      setReactionBarOpen(true);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(12); } catch { /* noop */ }
      }
      longPressTimer.current = null;
    }, 360);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLLIElement>) => {
    swipe.onTouchMove(e);
    if (!touchStartPos.current || e.touches.length !== 1) {
      cancelLongPress();
      return;
    }
    const t = e.touches[0]!;
    if (Math.abs(t.clientX - touchStartPos.current.x) > 10 || Math.abs(t.clientY - touchStartPos.current.y) > 10) {
      cancelLongPress();
    }
  };

  const handleTouchEnd = () => {
    cancelLongPress();
    swipe.onTouchEnd();
  };

  const handleTouchCancel = () => {
    cancelLongPress();
    swipe.onTouchCancel();
  };

  const canCopy =
    Boolean(m.content) &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function';

  const copyText = async () => {
    if (!m.content) return;
    try {
      await navigator.clipboard.writeText(m.content);
      setCopied(true);
    } catch {
      /* Clipboard refused: no confirmation is shown. */
    }
  };

  const items: Array<MenuItem | 'separator'> = [];
  if (onReply) items.push({ label: 'Responder', icon: ReplyIcon, onSelect: () => onReply(m) });
  if (canCopy) {
    items.push({
      label: copied ? 'Texto copiado' : 'Copiar texto',
      icon: copied ? CheckIcon : CopyIcon,
      onSelect: () => void copyText(),
    });
  }
  if (m.canReport) {
    if (items.length) items.push('separator');
    items.push({ label: 'Denunciar', icon: FlagIcon, tone: 'danger', onSelect: () => setReportOpen(true) });
  }

  const transition = swipe.dragging ? 'none' : prefersReducedMotion() ? undefined : 'transform 150ms ease-out';

  return (
    <li
      data-message-id={m.id}
      data-received-id={receivedId}
      data-own={m.isOwn ? 'true' : 'false'}
      data-scope={m.roomId ? 'room' : 'private'}
      tabIndex={-1}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      style={{ touchAction: 'pan-y' }}
      className={cn(
        'group relative flex gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        m.isOwn ? 'flex-row-reverse' : 'flex-row',
        groupStart ? 'mt-2.5' : 'mt-[3px]',
        groupStart && 'first:mt-0',
      )}
    >
      {!m.isOwn && <div className="w-9 shrink-0 pt-0.5">
        {showAuthor && (onProfile && m.author.canOpenAuthorProfile && m.author.authorProfileId
          ? <button type="button" aria-label={`Vista rápida de ${m.author.authorDisplayName}`} onClick={() => onProfile(m.author)} className="flex h-9 w-9 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ChatAvatar photo={m.author.authorAvatarPresentation} name={m.author.authorDisplayName} size="sm" /></button>
          : <ChatAvatar photo={m.author.authorAvatarPresentation} name={m.author.authorDisplayName} size="sm" />)}
      </div>}

      {onReply && swipe.offset !== 0 && (
        <span
          aria-hidden
          className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-fg-muted', m.isOwn ? 'right-1' : 'left-10', swipe.armed && 'text-brand')}
        >
          <ReplyIcon className="h-5 w-5" />
        </span>
      )}

      <div className={cn('relative flex min-w-0 flex-col', m.isOwn ? 'max-w-[86%] items-end sm:max-w-[72%]' : 'max-w-[calc(86%_-_46px)] items-start sm:max-w-[calc(72%_-_46px)]')}>
        <div className="relative inline-flex max-w-full items-center">
          <ReactionBarPopover
            open={reactionBarOpen}
            align={m.isOwn ? 'end' : 'start'}
            activeReaction={myReaction}
            onSelect={toggleReaction}
            onClose={() => setReactionBarOpen(false)}
          />
          <div
            data-chat-bubble
            style={{ transform: swipe.offset ? `translateX(${swipe.offset}px)` : undefined, transition }}
            className={cn(
              'relative min-w-[72px] max-w-full overflow-hidden rounded-[18px] text-[15px] leading-[1.38] transition-shadow',
              m.isOwn ? 'rounded-br-[6px] bg-brand text-primary-foreground' : 'rounded-bl-[6px] bg-surface text-fg shadow-e1',
              !groupStart && (m.isOwn ? 'rounded-tr-[6px]' : 'rounded-tl-[6px]'),
              !m.content && 'pb-2',
              reactionBarOpen && 'ring-2 ring-brand/45',
            )}
          >
          {showAuthor && scope === 'room' && (() => {
            const roleBadge = m.author.roleBadge ?? null;
            if (m.isOwn) {
              return roleBadge ? (
                <p className="flex items-center gap-1.5 px-3 pt-1.5 text-[12px] font-semibold text-primary-foreground/90">
                  <span>{m.author.authorDisplayName}</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10.5px] font-semibold">{roleBadge}</span>
                </p>
              ) : null;
            }
            const nameContent = (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="break-words">{m.author.authorDisplayName}</span>
                {roleBadge && (
                  <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-brand">
                    {roleBadge}
                  </span>
                )}
              </span>
            );
            return onProfile && m.author.canOpenAuthorProfile && m.author.authorProfileId
              ? <button type="button" onClick={(event) => { event.stopPropagation(); onProfile(m.author); }} className={cn('block px-3 pt-1.5 text-left text-[13.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand', authorNameTone(m.author.authorProfileId))}>{nameContent}</button>
              : <p className={cn('px-3 pt-1.5 text-[13.5px] font-semibold', authorNameTone(m.author.authorProfileId ?? m.author.authorDisplayName))}>{nameContent}</p>;
          })()}
          {m.reply && (
            <div className={cn('mx-1 mt-1 flex flex-col overflow-hidden rounded-[12px] border-l-[3px] py-1 pl-2 pr-2.5 text-[13px]', m.isOwn ? 'border-primary-foreground/70 bg-primary-foreground/5 text-primary-foreground' : 'border-brand bg-surface-muted text-fg-muted')}>
              <p className="break-words font-semibold">{m.reply.authorName}</p>
              <p className="line-clamp-1 break-words">{m.reply.unavailable ? 'Mensaje no disponible' : m.reply.preview}</p>
            </div>
          )}
          {m.media && (
            <div className={cn('mx-2 mt-2 flex items-center gap-2 rounded-lg border border-dashed px-2.5 py-1.5 text-[13px]', m.isOwn ? 'border-primary-foreground/40 text-primary-foreground' : 'border-line text-fg-muted')}>
              <ImageOffIcon className="h-4 w-4 shrink-0" aria-hidden />
              <span>La imagen no se puede mostrar todavía.</span>
            </div>
          )}
          {m.content && <p className={cn('whitespace-pre-wrap break-words', scope === 'room' ? cn('px-3 pb-[7px]', showAuthor && !m.isOwn ? 'pt-0.5' : 'pt-1.5') : 'px-3.5 py-2')}>
            {m.content}
            {scope === 'room' && <span aria-hidden className={cn('inline-block', m.isOwn ? 'w-[60px]' : 'w-[40px]')} />}
          </p>}
          {scope === 'room' && <div className={cn('absolute bottom-[6px] right-2.5 flex items-center gap-1 text-[11px] leading-none', m.isOwn ? 'text-primary-foreground' : 'text-fg-muted')}>
            {time && <time dateTime={m.createdAt}>{time}</time>}
            {m.isOwn && <span title={RECEIPT[m.receipt]}><span className="sr-only">{RECEIPT[m.receipt]}</span>{m.receipt !== 'unknown' && <CheckIcon className="h-3 w-3" aria-hidden />}</span>}
          </div>}
        </div>

          <div
            data-chat-bubble-actions
            className={cn(
              'absolute top-1/2 z-20 flex -translate-y-1/2 items-center gap-0.5 rounded-full border border-line/80 bg-surface/95 px-1 py-0.5 shadow-e1 backdrop-blur-xs transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:none)]:hidden',
              reactionBarOpen && '[@media(hover:hover)]:opacity-100',
              m.isOwn ? 'right-full mr-1.5' : 'left-full ml-1.5',
            )}
          >
            <IconButton
              label="Reaccionar al mensaje"
              size="sm"
              className="h-7 w-7"
              aria-expanded={reactionBarOpen}
              icon={<SmilePlusIcon className="h-4 w-4" />}
              onClick={() => setReactionBarOpen((prev) => !prev)}
            />
            {onReply && (
              <IconButton
                label="Responder al mensaje"
                size="sm"
                className="h-7 w-7"
                icon={<ReplyIcon className="h-4 w-4" />}
                onClick={() => onReply(m)}
              />
            )}
            {items.length > 0 && (
              <Menu
                label="Acciones del mensaje"
                items={items}
                align={m.isOwn ? 'end' : 'start'}
                trigger={({ onClick, 'aria-expanded': expanded }) => (
                  <IconButton
                    label="Acciones del mensaje"
                    size="sm"
                    className="h-7 w-7"
                    aria-haspopup="menu"
                    aria-expanded={expanded}
                    icon={<MoreHorizontalIcon className="h-4 w-4" />}
                    onClick={onClick}
                  />
                )}
              />
            )}
          </div>
        </div>

        <ReactionPills
          reaction={myReaction}
          align={m.isOwn ? 'end' : 'start'}
          onToggle={toggleReaction}
        />

        {m.isOwn && scope === 'private' && (
          <p className="mt-1 flex items-center gap-1 px-1 text-[11px] text-fg-muted">
            {time && <time dateTime={m.createdAt}>{time}</time>}
            <span>{RECEIPT[m.receipt]}</span>
          </p>
        )}
        {!m.isOwn && scope === 'private' && showAuthor && time && (
          <p className="mt-1 px-1 text-[11px] text-fg-muted"><time dateTime={m.createdAt}>{time}</time></p>
        )}
      </div>

      {m.canReport && (
        <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="message" targetId={m.id} />
      )}
    </li>
  );
}

/**
 * Ordered thread body: day separators and bubble grouping come from existing
 * fields only. `listRef` is exposed so delivery/read observers keep measuring
 * the real list element.
 */
export function MessageList({
  messages,
  onReply,
  receivedIds,
  listRef,
  now,
  trailingItems,
}: {
  messages: MessageVM[];
  onReply?: (message: MessageVM) => void;
  receivedIds?: string[];
  listRef?: Ref<HTMLUListElement>;
  now?: Date;
  trailingItems?: ReactNode;
}) {
  const groups = groupMessages(messages, now);
  const [profileAuthor, setProfileAuthor] = useState<AuthorVM | null>(null);
  return (
    <>
      <ul ref={listRef} aria-label="Mensajes" data-chat-messages className="mx-auto flex min-h-full max-w-3xl flex-col justify-end px-2 pb-3 pt-1 sm:px-4">
        {groups.map(({ m, groupStart, dayLabel }) => {
          const notice = messageNotice(m);
          const receivedId = receivedIds?.includes(m.id) ? m.id : undefined;
          return (
            <Fragment key={m.id}>
              {dayLabel && (
                <li role="separator" aria-label={dayLabel} className="relative z-[1] my-3 flex shrink-0 justify-center">
                  <span className="rounded-full bg-navy/65 px-2.5 py-[3px] text-[12px] font-medium text-white">{dayLabel}</span>
                </li>
              )}
              {notice === 'unavailable' ? (
                <SystemNotice kind="unavailable" messageId={m.id} receivedId={receivedId} />
              ) : (
                <MessageBubble m={m} groupStart={groupStart} onReply={onReply} onProfile={setProfileAuthor} receivedId={receivedId} />
              )}
              {notice === 'edited' && <SystemNotice kind="edited" />}
            </Fragment>
          );
        })}
        {trailingItems}
      </ul>
      <ChatQuickProfile author={profileAuthor} onClose={() => setProfileAuthor(null)} />
    </>
  );
}

/** Local nudge for messages that arrived while the reader was above. Not a backend unread count. */
export function JumpToLatest({ count, onJump }: { count: number; onJump: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
      <button
        type="button"
        data-jump-latest
        onClick={onJump}
        className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface-elevated px-3 py-1.5 text-[13px] font-semibold text-fg shadow-e2 hover:bg-surface-muted"
      >
        {count > 0 ? `${count} ${count === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}` : 'Bajar al final'}
        <ArrowDownIcon className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/**
 * Composer keeps its draft on failure and reuses clientId/clientMutationId on
 * retry. Enter envía y Mayús+Enter abre una línea: es la UX aprobada, y la
 * acción sigue siendo exactamente una llamada a la operación real del hilo.
 */
export function Composer({ onSend, disabled, reply, onCancelReply, placeholder = 'Mensaje', stickerPicker, photoRequiredNotice }: { onSend: (input: { content: string; clientId: string; clientMutationId: string; replyToMessageId: string | null }) => Promise<Failure | null>; disabled?: boolean; reply?: MessageVM | null; onCancelReply?: () => void; placeholder?: string; stickerPicker?: ReactNode; photoRequiredNotice?: PhotoRequiredNoticeContent | null }) {
  const [text, setText] = useState('');
  const [ids, setIds] = useState<{ key: string; clientId: string; clientMutationId: string } | null>(null);
  const [error, setError] = useState<Failure | null>(null);
  const [blockedAttempt, setBlockedAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  /** Last caret seen in the textarea: the picker button steals focus before inserting. */
  const caret = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const activePhotoNotice = photoRequiredNotice ?? (isPhotoRequiredFailure(error) ? PHOTO_REQUIRED_NOTICE : null);

  // Al reactivarse con foto real READY, limpiar automáticamente el aviso y el error previo.
  useEffect(() => {
    if (!photoRequiredNotice) {
      setBlockedAttempt(0);
      setError((current) => (isPhotoRequiredFailure(current) ? null : current));
    }
  }, [photoRequiredNotice]);

  // El aviso de notificaciones es `fixed` y no sabe dónde acaba el compositor.
  // Publica aquí su altura MEDIDA (crece con el borrador hasta 120 px) para que
  // el aviso se quede encima y no tape ni el compositor ni el último mensaje.
  // Fuera del chat la variable no existe y el aviso conserva su posición.
  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty('--chat-composer-h', `${el.offsetHeight}px`);
    publish();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    if (observer) observer.observe(el);
    return () => {
      observer?.disconnect();
      root.style.removeProperty('--chat-composer-h');
    };
  }, []);

  // Grows with the draft up to a fixed max; the layout never pushes the thread.
  useEffect(() => {
    const el = area.current;
    if (!el || !el.scrollHeight) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  // Emoji are plain Unicode inserted at the caret; the payload below is untouched.
  const insertEmoji = (emoji: string) => {
    const el = area.current;
    const raw = caret.current ?? el?.selectionStart ?? text.length;
    const start = Math.min(Math.max(raw, 0), text.length);
    const selectionEnd = el?.selectionStart === start ? (el.selectionEnd ?? start) : start;
    const end = Math.min(Math.max(selectionEnd, start), text.length);
    const next = text.slice(0, start) + emoji + text.slice(end);
    setText(next);
    const nextCaret = start + emoji.length;
    caret.current = nextCaret;
    const place = () => {
      if (!area.current) return;
      area.current.focus();
      area.current.setSelectionRange(nextCaret, nextCaret);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(place);
    else place();
  };

  const send = async () => {
    if (activePhotoNotice) {
      setBlockedAttempt((n) => n + 1);
      return;
    }
    const content = text.trim();
    if (!content || busy || disabled) return;
    const replyToMessageId = reply?.id ?? null;
    const key = JSON.stringify([content, replyToMessageId]);
    const current = ids && ids.key === key ? ids : { key, clientId: newMutationId(), clientMutationId: newMutationId() };
    setIds(current);
    setBusy(true);
    const f = await onSend({ content, clientId: current.clientId, clientMutationId: current.clientMutationId, replyToMessageId });
    setBusy(false);
    setError(f);
    if (isPhotoRequiredFailure(f)) setBlockedAttempt((n) => n + 1);
    if (!f) { setText(''); setIds(null); caret.current = null; onCancelReply?.(); }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send();
  };

  const handleBlockedInteraction = () => {
    if (!activePhotoNotice) return;
    setBlockedAttempt((n) => n + 1);
  };

  const errorId = 'composer-error';
  const hintId = 'composer-hint';
  const photoNoticeId = 'composer-photo-required';
  const isDisabled = Boolean(disabled || activePhotoNotice);
  return (
    <form ref={formRef} data-chat-composer onSubmit={submit} className="pb-safe shrink-0 border-t border-line bg-surface">
      <div className="mx-auto max-w-3xl px-2 py-2">
        {activePhotoNotice && (
          <div
            id={photoNoticeId}
            data-photo-required-notice
            data-photo-error-code={activePhotoNotice.code}
            data-blocked-attempts={blockedAttempt}
            role={blockedAttempt > 0 ? 'alert' : 'status'}
            className={cn(
              'mb-2 flex flex-col gap-2.5 rounded-2xl border border-brand/30 bg-brand-soft px-3.5 py-3 text-fg sm:flex-row sm:items-center sm:justify-between',
              blockedAttempt > 0 && 'ring-2 ring-brand/40',
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold leading-snug text-fg">{activePhotoNotice.title}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-fg-muted">{activePhotoNotice.description}</p>
            </div>
            <Link
              to={activePhotoNotice.ctaTo}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <CameraIcon className="h-3.5 w-3.5" aria-hidden />
              {activePhotoNotice.ctaLabel}
            </Link>
          </div>
        )}
        {reply && (
          <div className="mb-2 flex items-center gap-2 rounded-xl bg-surface-muted px-3 py-2">
            <div className="min-w-0 flex-1 border-l-2 border-brand pl-2.5 text-[13px]">
              <p className="font-semibold text-fg">Respondiendo a {reply.author.authorDisplayName}</p>
              <p className="truncate text-fg-muted">{replyPreview(reply)}</p>
            </div>
            <IconButton label="Cancelar respuesta" size="sm" icon={<XIcon className="h-4 w-4" />} onClick={onCancelReply} />
          </div>
        )}
        {error && !activePhotoNotice && (
          <p id={errorId} role="alert" className="mb-1.5 px-1 text-[13px] text-danger">
            {error.code === 'BACKEND_NOT_READY' ? 'Enviar aún no está habilitado. Tu mensaje no se envió.' : error.message}
          </p>
        )}
        <div className="flex items-end gap-1.5">
          <div
            data-composer-capsule
            onClick={handleBlockedInteraction}
            className="flex min-h-[44px] min-w-0 flex-1 items-end rounded-[22px] bg-surface-muted transition-shadow duration-150 focus-within:ring-2 focus-within:ring-brand/30"
          >
          <EmojiPicker onPick={insertEmoji} disabled={isDisabled} align="start" />
          {stickerPicker}
          {/* Media upload has no certified operation: the control is visibly disabled
              and explains itself, rather than pretending to attach anything. */}
          <label htmlFor="composer" className="sr-only">Mensaje</label>
          <textarea id="composer" ref={area} rows={1} value={text}
            onChange={(e) => {
              if (activePhotoNotice) {
                handleBlockedInteraction();
                return;
              }
              caret.current = e.target.selectionStart ?? e.target.value.length;
              setText(e.target.value);
            }}
            onSelect={(e) => { caret.current = e.currentTarget.selectionStart; }}
            onKeyDown={(e) => {
              if (activePhotoNotice) {
                if (e.key !== 'Tab') {
                  e.preventDefault();
                  handleBlockedInteraction();
                }
                return;
              }
              // Enter envía; Mayús+Enter abre línea. Nunca mientras el IME compone.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            disabled={isDisabled} placeholder={placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={[activePhotoNotice ? photoNoticeId : null, error && !activePhotoNotice ? errorId : null, hintId].filter(Boolean).join(' ')}
            className="max-h-[120px] min-h-11 flex-1 resize-none min-w-0 bg-transparent py-[11px] text-[16px] leading-[22px] text-fg placeholder:text-fg-muted focus:outline-none disabled:opacity-60" />
          <span id={hintId} className="sr-only">Pulsa Enter para enviar y Mayús más Enter para escribir una línea nueva.</span>
          <span title="Adjuntar imágenes no está disponible todavía." className="shrink-0">
            <IconButton label="Adjuntar imagen" disabled aria-describedby="composer-attach-hint" icon={<ImagePlusIcon className="h-[22px] w-[22px]" />} className="h-11 w-11" />
          </span>
          <span id="composer-attach-hint" className="sr-only">Adjuntar imágenes no está disponible todavía.</span>
          </div>
          <button
            type="submit"
            aria-label="Enviar"
            disabled={busy || !text.trim() || isDisabled}
            onClick={activePhotoNotice ? handleBlockedInteraction : undefined}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-primary-foreground transition-colors active:scale-90 disabled:bg-surface-muted disabled:text-fg-subtle"
          >
            <SendHorizontalIcon className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </form>
  );
}

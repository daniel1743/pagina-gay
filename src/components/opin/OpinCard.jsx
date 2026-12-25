import { HugeiconsIcon } from '@hugeicons/react';
/**
 * OpinCard - Tarjeta de nota OPIN
 *
 * Apariencia: espejo de `nuevo estilo magic patterns/src/components/opin/OpinCard.tsx`.
 *   - Foto primero (aspect-[16/10]) con el badge de estado encima.
 *   - Cuerpo con alias, tiempo, Tag de categoría y texto a 2 líneas.
 *   - Pie anclado abajo (mt-auto) para que la rejilla quede alineada.
 *   - Un ÚNICO tinte de marca: el prototipo prohíbe un color por categoría.
 *
 * Lógica: intacta y propia de Chactivo (Baúl, Buzón, reacciones, contacto seguro,
 * comentarios en línea, contador de vistas). El prototipo es referencia de
 * apariencia, nunca sustituto de la lógica.
 */

import React, { useState, useEffect, useRef, forwardRef } from 'react';
import {
  Comment01Icon,
  MoreHorizontalIcon,
  Delete02Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  LockPasswordIcon,
  CrownIcon,
  FireIcon,
  UserGroupIcon,
  Note01Icon,
  Diamond01Icon,
  StarIcon,
  WhatsappIcon,
  SmartPhone01Icon,
  Location01Icon
} from '@hugeicons/core-free-icons';
import { deleteOpinPost, getReplyPreview, incrementViewCount, getOpinStatusMeta, toggleReaction, getUserReactions } from '@/services/opinService';
import { sendPrivateChatRequestFromOpin } from '@/services/socialService';
import { obtenerTarjeta } from '@/services/tarjetaService';
import MensajeTarjetaModal from '@/components/baul/MensajeTarjetaModal';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/components/ui/use-toast';
import { track, getSessionId } from '@/services/eventTrackingService';
import { sanitizeOpinPublicText } from '@/services/opinSafetyService';
import { getSafeAvatarSrc, handleAvatarImageError } from '@/utils/avatar';

const COMMENTS_INLINE_LIMIT = 16;

const OpinCard = forwardRef(({
  post,
  onCommentsClick,
  onPostDeleted,
  isReadOnlyMode = false,
  isFollowed = false,
  onToggleFollow = null,
  hasNewActivity = false,
  onOpenMailbox = null,
  mailboxOptions = [],
}, ref) => {
  const { user, userProfile } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [cardImageFailed, setCardImageFailed] = useState(false);

  // Estados para Baúl
  const [showBaulModal, setShowBaulModal] = useState(false);
  const [baulTarjeta, setBaulTarjeta] = useState(null);
  const [loadingBaul, setLoadingBaul] = useState(false);

  // Estados para preview de respuestas
  const [previewReplies, setPreviewReplies] = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [commentsExpanded, setCommentsExpanded] = useState(false);
  const [invitingTargetId, setInvitingTargetId] = useState(null);
  const [showMailboxOptions, setShowMailboxOptions] = useState(false);
  const [localReactionCounts, setLocalReactionCounts] = useState(post.reactionCounts || {});
  const [myActiveReactions, setMyActiveReactions] = useState([]);
  const cardRef = useRef(null);

  const isOwner = user && (user.id === post.userId || user.uid === post.userId);
  const isLoggedIn = user && !user.isAnonymous && !user.isGuest;
  const currentUserId = user?.uid || user?.id || null;
  const totalReplies = post.commentCount || 0;
  const statusMeta = getOpinStatusMeta(post.status);
  const authorDisplayName = userProfile?.username && isOwner
    ? userProfile.username
    : post.username || 'Perfil';
  const authorAvatar = userProfile?.avatar && isOwner
    ? userProfile.avatar
    : post.avatar || '';
  const authorInitial = authorDisplayName?.charAt(0)?.toUpperCase() || '?';
  // La foto de la tarjeta, como en el prototipo (`author.photos[0]`).
  // Chactivo añade la foto propia de la publicación: si existe, manda; si no,
  // se usa la foto de PERFIL del autor. El estado vacío «Sin foto de perfil»
  // queda reservado para quien no tiene ninguna de las dos — antes se mostraba
  // siempre, porque solo se miraba la foto de la publicación.
  const cardImage = post.imageUrl || authorAvatar;
  // El prototipo atenúa la foto cuando la publicación está pausada o vieja.
  const isDimmed = post.status === 'pausado' || post.status === 'cerrado';
  const commentsLabel = totalReplies > 0 ? `Comentarios (${totalReplies})` : 'Nuevo';
  const safePostText = sanitizeOpinPublicText(post.text || '');

  const setRefs = (node) => {
    cardRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref) {
      ref.current = node;
    }
  };

  // ✅ Trackear vista real (una vez por sesión)
  useEffect(() => {
    if (!post?.id) return;
    if (!cardRef.current) return;

    const sessionId = getSessionId();
    const viewKey = `opin_viewed:${post.id}:${sessionId}`;
    if (sessionStorage.getItem(viewKey) === '1') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
          sessionStorage.setItem(viewKey, '1');
          incrementViewCount(post.id).catch(() => {});
          track('opin_view', { post_id: post.id, author_id: post.userId }, { user }).catch(() => {});
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(cardRef.current);

    return () => observer.disconnect();
  }, [post?.id, post?.userId, user]);

  // La tarjeta se reutiliza al reciclar la lista: si la foto anterior falló,
  // el marcador no debe arrastrarse a la publicación siguiente.
  useEffect(() => {
    setCardImageFailed(false);
  }, [cardImage]);

  useEffect(() => {
    setShowMailboxOptions(false);
    setLocalReactionCounts(post.reactionCounts || {});
    if (user) {
      setMyActiveReactions(getUserReactions(post));
    } else {
      setMyActiveReactions([]);
    }
  }, [post, user]);

  // Cargar preview de respuestas al desplegar el bloque de comentarios
  useEffect(() => {
    const loadPreviewReplies = async () => {
      if (!commentsExpanded) return;
      if (totalReplies <= 0) {
        setPreviewReplies([]);
        return;
      }

      setLoadingReplies(true);
      try {
        const dynamicLimit = Math.min(totalReplies, COMMENTS_INLINE_LIMIT);
        const replies = await getReplyPreview(post.id, dynamicLimit);
        setPreviewReplies(replies);
      } catch (error) {
        console.warn('[OPIN] Error cargando preview:', error);
      } finally {
        setLoadingReplies(false);
      }
    };
    loadPreviewReplies();
  }, [post.id, totalReplies, commentsExpanded]);

  // Etiqueta de categoría: la MISMA piel de marca para todas (regla del prototipo).

  // Formatear tiempo - siempre mostrar tiempo transcurrido, nunca "Expirado"
  const formatTime = () => {
    if (post.isStable) return 'Fijado';

    // Siempre mostrar tiempo desde que se creó
    if (post.createdAt) {
      const created = post.createdAt.toDate ? post.createdAt.toDate() : new Date(post.createdAt);
      const now = new Date();
      const diffMs = now - created;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'ahora';
      if (diffMins < 60) return `hace ${diffMins}m`;
      if (diffHours < 24) return `hace ${diffHours}h`;
      if (diffDays < 7) return `hace ${diffDays}d`;
      if (diffDays < 30) return `hace ${Math.floor(diffDays / 7)}sem`;
      return `hace ${Math.floor(diffDays / 30)}mes`;
    }

    return 'reciente';
  };

  // Texto truncado
  const MAX_CHARS = 120;
  const isLongText = safePostText.length > MAX_CHARS;
  const displayText = expanded ? safePostText : safePostText.slice(0, MAX_CHARS);

  // Click en autor → abrir Baúl
  const handleAuthorClick = async (e) => {
    e.stopPropagation();
    if (isOwner) return;
    if (isReadOnlyMode) {
      toast({
        title: 'Crea tu cuenta',
        description: 'Regístrate para ver perfiles',
      });
      return;
    }
    if (loadingBaul) return;
    setLoadingBaul(true);

    try {
      const tarjeta = await obtenerTarjeta(post.userId);
      if (tarjeta) {
        setBaulTarjeta(tarjeta);
        setShowBaulModal(true);
      } else {
        toast({ description: 'Este usuario no tiene perfil en el Baúl' });
      }
    } catch (error) {
      toast({ description: 'No se pudo cargar el perfil', variant: 'destructive' });
    } finally {
      setLoadingBaul(false);
    }
  };

  // Responder
  const handleReplyClick = (e) => {
    e.stopPropagation();
    setCommentsExpanded((prev) => !prev);
  };

  const handleOpenCommentsModal = (e) => {
    e.stopPropagation();
    if (isReadOnlyMode) {
      toast({ description: 'Regístrate para comentar' });
      return;
    }
    if (onCommentsClick) onCommentsClick(post);
  };

  const handleViewIntentClick = (e) => {
    e.stopPropagation();
    if (onCommentsClick) {
      onCommentsClick(post);
      return;
    }
    setCommentsExpanded((prev) => !prev);
  };

  const handleToggleFollow = (e) => {
    e.stopPropagation();
    if (typeof onToggleFollow === 'function') {
      onToggleFollow(post);
    }
  };

  const getInviteErrorMessage = (error) => {
    switch (error?.message) {
      case 'BLOCKED':
        return 'No puedes invitar a este usuario a chat privado.';
      case 'REQUEST_ALREADY_PENDING':
        return 'Ya tienes una invitación pendiente con este usuario.';
      case 'OPIN_PRIVATE_REQUEST_RATE_LIMIT':
        return 'Límite alcanzado: intenta nuevamente en un rato.';
      case 'OPIN_PRIVATE_REQUEST_RECIPIENT_COOLDOWN':
        return 'Espera unos minutos antes de volver a invitar a este usuario.';
      case 'SELF_REQUEST_NOT_ALLOWED':
        return 'No puedes invitarte a ti mismo.';
      case 'AUTH_REQUIRED':
        return 'Tu sesion expiro. Vuelve a iniciar sesion.';
      default:
        return 'No se pudo enviar la invitación privada.';
    }
  };

  const handleInviteToPrivateChat = async (e, targetUserId, targetUsername, metadata = {}) => {
    e.stopPropagation();
    if (!isLoggedIn || isReadOnlyMode) {
      toast({ description: 'Regístrate para invitar a chat privado' });
      return;
    }

    if (!currentUserId || !targetUserId || currentUserId === targetUserId) return;
    if (invitingTargetId) return;

    setInvitingTargetId(targetUserId);
    try {
      await sendPrivateChatRequestFromOpin(currentUserId, targetUserId, metadata);
      toast({
        title: 'Invitación enviada',
        description: `Invitaste a ${targetUsername || 'este usuario'} a chat privado.`,
      });
    } catch (error) {
      toast({
        title: 'No se pudo invitar',
        description: getInviteErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setInvitingTargetId(null);
    }
  };

  // Eliminar
  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirm('¿Eliminar esta nota?')) return;

    setIsDeleting(true);
    try {
      await deleteOpinPost(post.id);
      toast({ description: 'Nota eliminada' });
      if (onPostDeleted) onPostDeleted(post.id);
    } catch (error) {
      toast({ description: error.message, variant: 'destructive' });
    } finally {
      setIsDeleting(false);
      setShowMenu(false);
    }
  };

  const handleMailboxToggle = (e) => {
    e.stopPropagation();
    setShowMailboxOptions((prev) => !prev);
  };

  const handleMailboxOption = (e, option) => {
    e.stopPropagation();
    setShowMailboxOptions(false);
    onOpenMailbox?.(post, option);
  };

  const handleVote = async (e, emoji) => {
    e.stopPropagation();
    if (!isLoggedIn || isReadOnlyMode) {
      toast({ description: 'Regístrate para votar por esta persona' });
      return;
    }

    const alreadyVoted = myActiveReactions.includes(emoji);

    setMyActiveReactions((prev) =>
      alreadyVoted ? prev.filter((x) => x !== emoji) : [...prev, emoji]
    );

    setLocalReactionCounts((prev) => {
      const current = prev[emoji] || 0;
      const nextCount = alreadyVoted ? Math.max(0, current - 1) : current + 1;
      const nextCounts = { ...prev };
      if (nextCount > 0) {
        nextCounts[emoji] = nextCount;
      } else {
        delete nextCounts[emoji];
      }
      return nextCounts;
    });

    try {
      await toggleReaction(post.id, emoji);
    } catch (error) {
      toast({ description: error.message || 'Error al votar', variant: 'destructive' });
      // Revertir
      if (user) {
        setMyActiveReactions(getUserReactions(post));
      }
      setLocalReactionCounts(post.reactionCounts || {});
    }
  };

  // Etiqueta de categoría: la MISMA piel de marca para todas (regla del prototipo).
  // Lo que cambia entre categorías es el icono y el texto, nunca el color.
  const getCategoryMeta = () => {
    switch (post.type) {
      case 'crush':
        return { Icon: CrownIcon, label: 'Crush' };
      case 'encuentro':
        return { Icon: FireIcon, label: 'Cita / Encuentro' };
      case 'amistad':
        return { Icon: UserGroupIcon, label: 'Amistad' };
      default:
        return { Icon: Note01Icon, label: 'Nota' };
    }
  };

  const categoryMeta = getCategoryMeta();

  // Badge de estado sobre la foto: variantes canónicas (Badge.tsx del prototipo).
  const STATUS_BADGE_CLASS = {
    buscando: 'bg-active text-white',
    hablando: 'bg-canvas text-ink-muted border border-line',
    quiero_mas: 'bg-primary text-white',
    pausado: 'bg-ink/75 text-white',
    cerrado: 'bg-canvas text-ink-muted border border-line',
  };
  const statusBadgeClass = STATUS_BADGE_CLASS[post.status] || STATUS_BADGE_CLASS.cerrado;

  // Piezas reutilizables del pie (medidas del prototipo).
  const pillClass = 'inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
  const pillActiveClass = 'inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-primary-ink bg-primary-soft transition-colors duration-150';
  const btnPrimary = 'inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
  const btnSecondary = 'inline-flex h-9 items-center gap-1.5 rounded-control border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  const REACTIONS = [
    { emoji: '💎', Icon: Diamond01Icon, label: 'Apoyo' },
    { emoji: '🔥', Icon: FireIcon, label: 'Química' },
    { emoji: '⭐', Icon: StarIcon, label: 'Favorito' },
  ];

  return (
    <>
      <article
        ref={setRefs}
        className={`group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-card ${post.isStable ? 'ring-1 ring-primary/30' : ''}`}
      >
        {/* ── Media: foto primero, 16/10, como el prototipo ── */}
        <button
          type="button"
          onClick={handleViewIntentClick}
          aria-label={`Ver publicación de ${authorDisplayName}`}
          className="relative block aspect-[16/10] w-full overflow-hidden bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
        >
          {cardImage && !cardImageFailed ? (
            <img
              src={getSafeAvatarSrc(cardImage)}
              alt=""
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] ${isDimmed ? 'saturate-[0.6]' : ''}`}
              onError={() => setCardImageFailed(true)}
            />
          ) : (
            /* Estado vacío del prototipo: avatar grande centrado + leyenda.
               Ahora solo aparece cuando el autor no tiene NINGUNA foto, así que
               ya no se contradice con el avatar que se veía encima. */
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <span className="inline-flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft">
                <span className="text-2xl font-semibold text-primary-ink">{authorInitial}</span>
              </span>
              <span className="text-[13px] font-medium text-ink-subtle">Sin foto de perfil</span>
            </div>
          )}

          <span className={`absolute left-3 top-3 inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap shadow-sm ${statusBadgeClass}`}>
            {post.isStable && <HugeiconsIcon icon={Note01Icon} size={12} color="currentColor" />}
            {post.isStable ? 'Fijado' : statusMeta.shortLabel}
          </span>
        </button>

        {/* ── Cuerpo ── */}
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="flex items-center gap-1.5 text-[17px] font-bold leading-tight text-ink">
                <button
                  type="button"
                  onClick={handleAuthorClick}
                  className="truncate rounded text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {authorDisplayName}{post.age ? `, ${post.age}` : ''}
                </button>
                {hasNewActivity && (
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-active-dot" aria-label="Actividad nueva" />
                )}
              </h3>
              {/* Espejo del prototipo: ubicación · tiempo. La comuna solo
                  aparece si el perfil la tiene; el tiempo va siempre. */}
              <p className="mt-1 flex items-center gap-1 text-[13px] text-ink-subtle">
                {post.comuna && (
                  <>
                    <HugeiconsIcon icon={Location01Icon} size={14} color="currentColor" className="shrink-0" />
                    <span className="truncate">{post.comuna}</span>
                    <span aria-hidden>·</span>
                  </>
                )}
                <span className="shrink-0">{formatTime()}</span>
              </p>
            </div>
            {isOwner && !post.isStable && (
              <div className="relative -mr-2 -mt-1.5">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
                  aria-label="Más opciones"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <HugeiconsIcon icon={MoreHorizontalIcon} size={18} color="currentColor" />
                </button>

                {showMenu && (
                  <div className="absolute right-0 top-10 z-20 min-w-[140px] rounded-control border border-line bg-surface py-1 shadow-pop">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm font-medium text-danger hover:bg-danger-soft disabled:opacity-60"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={14} color="currentColor" />
                      {isDeleting ? 'Eliminando...' : 'Eliminar'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="mt-3 inline-flex h-7 items-center gap-1.5 self-start whitespace-nowrap rounded-full bg-primary-soft px-3 text-[13px] font-semibold text-primary-ink">
            <HugeiconsIcon icon={categoryMeta.Icon} size={14} color="currentColor" />
            {categoryMeta.label}
          </span>

          <p className={`mt-2.5 text-[15px] leading-relaxed text-ink ${expanded ? '' : 'line-clamp-2'}`}>
            {displayText}
            {isLongText && !expanded && '...'}
          </p>

          {isLongText && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
              className="mt-1 inline-flex items-center gap-0.5 self-start text-xs font-medium text-primary hover:text-primary-ink"
            >
              {expanded ? (
                <>Ver menos <HugeiconsIcon icon={ArrowUp01Icon} size={12} color="currentColor" /></>
              ) : (
                <>Ver más <HugeiconsIcon icon={ArrowDown01Icon} size={12} color="currentColor" /></>
              )}
            </button>
          )}

          {/* ── Pie (prototipo): reacciones + comentarios + acciones principales ── */}
          <div className="mt-auto flex items-center gap-1 pt-4">
            {REACTIONS.map(({ emoji, Icon, label }, index) => {
              const active = myActiveReactions.includes(emoji);
              const count = localReactionCounts[emoji] || 0;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={(e) => handleVote(e, emoji)}
                  title={`Marcar ${label.toLowerCase()}`}
                  aria-label={`${label}${count > 0 ? ` (${count})` : ''}`}
                  aria-pressed={active}
                  /* Solo la primera lleva -ml-2: alinea el icono con el borde
                     del texto, como el prototipo. En todas solaparían. */
                  className={`${active ? pillActiveClass : pillClass} ${index === 0 ? '-ml-2' : ''}`}
                >
                  <HugeiconsIcon icon={Icon} size={18} color="currentColor" />
                  {count > 0 && <span>{count}</span>}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleReplyClick}
              aria-label={commentsLabel}
              className={pillClass}
            >
              <HugeiconsIcon icon={Comment01Icon} size={18} color="currentColor" />
              {totalReplies > 0 && <span>{totalReplies}</span>}
            </button>

            <div className="ml-auto flex items-center gap-2">
              {isOwner ? (
                <button type="button" onClick={handleOpenCommentsModal} className={btnSecondary}>
                  Ver respuestas
                </button>
              ) : (
                <>
                  <button type="button" onClick={handleAuthorClick} className={btnSecondary}>
                    Ver perfil
                  </button>
                  {isLoggedIn && !post.contactMethod && (
                    <button
                      type="button"
                      onClick={(e) => handleInviteToPrivateChat(e, post.userId, post.username, { postId: post.id })}
                      disabled={invitingTargetId === post.userId}
                      className={btnPrimary}
                    >
                      {invitingTargetId === post.userId ? 'Enviando...' : 'Escribir'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ── Acciones propias de Chactivo, repintadas a la paleta canónica ── */}
          {!isOwner && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
              {mailboxOptions.length > 0 && (
                <button
                  type="button"
                  onClick={handleMailboxToggle}
                  className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink"
                >
                  Buzón
                </button>
              )}
              <button
                type="button"
                onClick={handleViewIntentClick}
                className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                Ver
              </button>
              <button
                type="button"
                onClick={handleToggleFollow}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  isFollowed
                    ? 'bg-primary-soft text-primary-ink'
                    : 'border border-line bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {isFollowed ? 'Siguiendo' : 'Seguir'}
              </button>

              {/* Pasarela de Contacto Seguro */}
              {post.contactMethod === 'whatsapp' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isReadOnlyMode) {
                      toast({ description: 'Regístrate para contactar por WhatsApp' });
                      return;
                    }
                    if (!post.contactValue) return;
                    const cleanNum = post.contactValue.replace(/\D/g, '');
                    window.open(`https://wa.me/${cleanNum}?text=Hola! Te vi en Opin de Chactivo...`, '_blank');
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-active px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:opacity-90"
                >
                  <HugeiconsIcon icon={WhatsappIcon} size={14} color="currentColor" />
                  <span>WhatsApp</span>
                </button>
              ) : post.contactMethod === 'sms' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isReadOnlyMode) {
                      toast({ description: 'Regístrate para contactar por SMS' });
                      return;
                    }
                    if (!post.contactValue) return;
                    const cleanNum = post.contactValue.replace(/\D/g, '');
                    window.open(`sms:${cleanNum}`, '_blank');
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-primary-hover"
                >
                  <HugeiconsIcon icon={SmartPhone01Icon} size={14} color="currentColor" />
                  <span>SMS</span>
                </button>
              ) : null}
            </div>
          )}

          {!isOwner && mailboxOptions.length > 0 && showMailboxOptions && (
            <div className="mt-3 rounded-control border border-line bg-canvas p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                Dejar nota rápida
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {mailboxOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={(e) => handleMailboxOption(e, option)}
                    className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-canvas"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comentarios desplegables */}
          {commentsExpanded && (
            <div className="mt-3 overflow-hidden rounded-control border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <p className="text-xs font-semibold text-ink">Comentarios</p>
                {totalReplies > 0 && (
                  <span className="text-[11px] text-ink-subtle">
                    Mostrando {Math.min(totalReplies, COMMENTS_INLINE_LIMIT)} de {totalReplies}
                  </span>
                )}
              </div>

              <div className="px-3 py-3">
                {loadingReplies ? (
                  <div className="flex items-center gap-2 text-xs text-ink-subtle">
                    <div className="h-3 w-3 animate-spin rounded-full border border-primary border-t-transparent" />
                    <span>Cargando comentarios...</span>
                  </div>
                ) : totalReplies <= 0 ? (
                  <p className="text-xs text-ink-subtle">No hay información aquí</p>
                ) : (
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {previewReplies.map((reply) => (
                      <div key={reply.id} className="flex items-start gap-2">
                        {reply.avatar ? (
                          <img
                            src={getSafeAvatarSrc(reply.avatar)}
                            alt={reply.username}
                            onError={handleAvatarImageError}
                            className="h-5 w-5 flex-shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                            {reply.username?.charAt(0)?.toUpperCase() || '?'}
                          </div>
                        )}
                        <p className="flex-1 text-xs leading-relaxed text-ink">
                          <span className="font-semibold">{reply.username}</span>
                          {' '}
                          {sanitizeOpinPublicText(reply.comment || '')}
                        </p>
                        {isLoggedIn && reply.userId && reply.userId !== currentUserId && (
                          <button
                            type="button"
                            onClick={(e) => handleInviteToPrivateChat(
                              e,
                              reply.userId,
                              reply.username,
                              { postId: post.id, commentId: reply.id }
                            )}
                            disabled={invitingTargetId === reply.userId}
                            className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-ink transition-colors hover:bg-primary-50 disabled:opacity-60"
                          >
                            {invitingTargetId === reply.userId ? '...' : 'Privado'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line px-3 py-2">
                <button
                  type="button"
                  onClick={handleOpenCommentsModal}
                  className="text-xs font-semibold text-primary transition-colors hover:text-primary-ink"
                >
                  Ver todo y comentar
                </button>
                {!isLoggedIn && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
                    <HugeiconsIcon icon={LockPasswordIcon} size={12} color="currentColor" />
                    Registro para responder
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Stats para el dueño */}
          {isOwner && (post.viewCount || 0) > 0 && (
            <p className="mt-2 text-xs text-ink-subtle">
              {post.viewCount} {post.viewCount === 1 ? 'persona te vio' : 'personas te vieron'}
            </p>
          )}
        </div>
      </article>

      {/* Modal Baúl */}
      {showBaulModal && baulTarjeta && (
        <MensajeTarjetaModal
          isOpen={showBaulModal}
          onClose={() => { setShowBaulModal(false); setBaulTarjeta(null); }}
          tarjeta={baulTarjeta}
          miUserId={user?.id || user?.uid || ''}
          miUsername={userProfile?.username || user?.displayName || 'Usuario'}
        />
      )}
    </>
  );
});

OpinCard.displayName = 'OpinCard';

export default OpinCard;

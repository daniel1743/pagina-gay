/**
 * SIMULACIÓN LOCAL DE OPIN MÍNIMO (SOLO ENTORNO LOCAL / PRUEBAS).
 *
 * - Identificado explícitamente como `mode: 'local_simulation'`.
 * - Prohibido en producción y sin dependencia de Firebase.
 * - Valida:
 *   1. Usuario A (elegible) crea publicación de texto y persiste.
 *   2. Usuario B visualiza publicaciones reales en orden cronológico.
 *   3. Contenido prohibido bloqueado por `evaluateMessageSafety` (no se almacena).
 *   4. Usuario no autorizado/no elegible no puede publicar (`FORBIDDEN`).
 *   5. Bloqueos mutuos ocultan publicaciones entre usuarios bloqueados.
 *   6. Denuncia de contenido registrada con recibo.
 */
import type { OpinPostVM } from '@/contracts/models';
import { evaluateMessageSafety, type ContextualMessageEntry } from '@/server/moderation/index';

export type SimOpinUser = Readonly<{
  id: string;
  displayName: string;
  eligible: boolean;
}>;

export type SimOpinResult<T> =
  | { ok: true; mode: 'local_simulation'; data: T }
  | { ok: false; mode: 'local_simulation'; code: 'FORBIDDEN' | 'MODERATION_BLOCKED' | 'INVALID_INPUT' | 'NOT_FOUND'; message: string };

export class LocalOpinMinimumSimulator {
  readonly mode = 'local_simulation' as const;
  private readonly users = new Map<string, SimOpinUser>();
  private readonly blocks = new Set<string>();
  private readonly posts: OpinPostVM[] = [];
  private readonly reports: Array<{ id: string; reporterId: string; postId: string; reason: string; createdAt: string }> = [];
  private seq = 0;

  registerUser(user: SimOpinUser): void {
    this.users.set(user.id, user);
  }

  blockUser(blockerId: string, blockedId: string): void {
    this.blocks.add(`${blockerId}->${blockedId}`);
  }

  private isBlockedBetween(a: string, b: string): boolean {
    return this.blocks.has(`${a}->${b}`) || this.blocks.has(`${b}->${a}`);
  }

  listPosts(viewerId: string): SimOpinResult<OpinPostVM[]> {
    const viewer = this.users.get(viewerId);
    if (!viewer || !viewer.eligible) {
      return { ok: false, mode: this.mode, code: 'FORBIDDEN', message: 'Usuario no autorizado para ver OPIN.' };
    }
    const visible = this.posts
      .filter((p) => !p.authorProfileId || !this.isBlockedBetween(viewerId, p.authorProfileId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
    return { ok: true, mode: this.mode, data: visible };
  }

  createPost(authorId: string, content: string): SimOpinResult<OpinPostVM> {
    const author = this.users.get(authorId);
    if (!author || !author.eligible) {
      return { ok: false, mode: this.mode, code: 'FORBIDDEN', message: 'Completa tu incorporación antes de publicar en OPIN.' };
    }
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > 1000) {
      return { ok: false, mode: this.mode, code: 'INVALID_INPUT', message: 'Escribe entre 1 y 1000 caracteres.' };
    }

    const recentMessages: ContextualMessageEntry[] = this.posts
      .filter((p) => p.authorProfileId === authorId)
      .slice(0, 6)
      .map((p) => ({
        userId: authorId,
        roomId: 'opin:feed',
        text: p.content,
        createdAtMs: Date.parse(p.createdAt) || Date.now(),
      }));

    const moderation = evaluateMessageSafety({
      text: trimmed,
      userId: authorId,
      roomId: 'opin:feed',
      nowMs: Date.now(),
      recentMessages,
    });

    if (moderation.decision === 'block') {
      return {
        ok: false,
        mode: this.mode,
        code: 'MODERATION_BLOCKED',
        message: moderation.userWarning ?? 'Tu publicación no cumple las normas de seguridad.',
      };
    }

    const id = `sim-opin-${++this.seq}`;
    const createdAt = new Date(Date.now() + this.seq * 1000).toISOString();
    const post: OpinPostVM = {
      id,
      attribution: 'canonical',
      authorProfileId: author.id,
      authorDisplayName: author.displayName,
      authorAvatarPresentation: { kind: 'none', alt: '', photoVersion: null },
      canOpenAuthorProfile: true,
      canRequestPrivateChat: false,
      canStartPrivateChat: false,
      content: trimmed,
      createdAt,
      editedAt: null,
      isHistorical: false,
      displayState: 'live',
      discussionState: 'open',
      discussionActivityAt: null,
      canComment: false,
      canReact: false,
      canLike: false,
      canFavorite: false,
      canShare: false,
      canEdit: false,
      canRemove: false,
      canReport: true,
      isFavorited: false,
      myLike: false,
      myReactions: [],
      likeSummary: { currentCount: 0, historicalCount: null, historicalCountVerified: false },
      reactionSummary: [],
      commentSummary: { visibleCount: 0, hasMore: false },
    };

    this.posts.unshift(post);
    return { ok: true, mode: this.mode, data: post };
  }

  reportPost(reporterId: string, postId: string, reason: string): SimOpinResult<{ receiptId: string }> {
    const reporter = this.users.get(reporterId);
    if (!reporter || !reporter.eligible) {
      return { ok: false, mode: this.mode, code: 'FORBIDDEN', message: 'No autorizado para denunciar.' };
    }
    const exists = this.posts.some((p) => p.id === postId);
    if (!exists) {
      return { ok: false, mode: this.mode, code: 'NOT_FOUND', message: 'Publicación no encontrada.' };
    }
    const receiptId = `sim-rep-${++this.seq}`;
    this.reports.push({ id: receiptId, reporterId, postId, reason, createdAt: new Date().toISOString() });
    return { ok: true, mode: this.mode, data: { receiptId } };
  }

  get totalStoredPosts(): number {
    return this.posts.length;
  }
}

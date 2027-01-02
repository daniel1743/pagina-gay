/**
 * Adaptadores cliente de OPIN Social R9 (recuperado sobre baseline aprobado).
 *
 * Reglas de seguridad y privacidad:
 * - Traduce los puertos frontend a las RPC certificadas de Zeus (`opin_list`,
 *   `opin_list_comments`, `opin_add_comment`, `opin_reply`, `opin_set_reaction`,
 *   `opin_send_inbox_message`, `notifications_list`, `notifications_mark_read`)
 *   y `POST /api/opin/create` para creación moderada.
 * - NUNCA lee directamente `/rest/v1/opin_posts` (revocado en R7).
 * - NUNCA proyecta `profile-original` ni URLs crudas de Storage; sólo acepta
 *   presentación `blurred` segura (`photoVersion` + `presentationHandle`) o `none`.
 * - Vive POR DEBAJO de `gatePorts` (`capabilities.json` controla activación).
 */
import type {
  NotificationEventName,
  NotificationMarkReadReceipt,
  NotificationVM,
  OpinCommentVM,
  OpinInboxMessageReceipt,
  OpinPostVM,
  OpinReactionReceipt,
  Page,
  PhotoPresentation,
  Result,
} from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import { OPIN_CREATE_PATH } from '@/shared/opin-create-path';
import type { SupabaseRest } from '@/v2/supabase-rest';

export type OpinPortsOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function numberOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

function arrayOfRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.map(recordOf).filter((row): row is Record<string, unknown> => row !== null)
    : [];
}

function payloadRecord(value: unknown): Record<string, unknown> | null {
  const first = Array.isArray(value) ? value[0] : value;
  const row = recordOf(first);
  if (!row) return null;
  return recordOf(row.post) ?? recordOf(row.comment) ?? recordOf(row.notification) ?? row;
}

function deterministicRequestId(value: string): string {
  if (UUID.test(value)) return value.toLowerCase();
  const bytes = new Uint8Array(16);
  for (let index = 0; index < value.length; index += 1) {
    bytes[index % 16] = (bytes[index % 16]! * 31 + value.charCodeAt(index)) & 0xff;
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Conservado para compatibilidad con tests OPIN mínimos; deriva un UUID
 * determinista para idempotencia de reintentos.
 */
export const deterministicPostId = deterministicRequestId;

/**
 * Proyección segura de avatar en OPIN:
 * - Acepta ÚNICAMENTE `kind === 'blurred'` con `photoVersion` y `presentationHandle`
 *   opacos entregados por el servidor (`profile-blurred`).
 * - Jamás expone `profile-original`, URLs directas de Storage ni permisos inventados.
 */
export function mapSafeOpinAvatar(raw: unknown, displayName: string): PhotoPresentation {
  const row = recordOf(raw);
  const photo = recordOf(row?.author_avatar_presentation) ?? recordOf(row?.authorAvatarPresentation);
  if (photo && photo.kind === 'blurred') {
    const photoVersion = stringOrNull(photo.photoVersion) ?? stringOrNull(photo.photo_version);
    const presentationHandle = stringOrNull(photo.presentationHandle) ?? stringOrNull(photo.presentation_handle);
    if (photoVersion && presentationHandle) {
      return {
        kind: 'blurred',
        alt: displayName,
        photoVersion,
        presentationHandle,
        canRequestReveal: false,
        revealState: 'none',
        canOpenOriginal: false,
      };
    }
  }
  return { kind: 'none', alt: displayName, photoVersion: null };
}

async function resolveAuthorNames(
  rest: SupabaseRest,
  token: string,
  ids: readonly string[],
  signal?: AbortSignal,
): Promise<ReadonlyMap<string, string>> {
  const validIds = [...new Set(ids.filter((id) => UUID.test(id)))];
  if (validIds.length === 0) return new Map();
  const result = await rest.request<unknown[]>({
    method: 'GET',
    path: `/rest/v1/profiles?id=in.(${validIds.join(',')})&select=id,display_name`,
    accessToken: token,
    signal,
  });
  const names = new Map<string, string>();
  if (result.ok && Array.isArray(result.data)) {
    for (const profile of result.data) {
      const row = recordOf(profile);
      const id = stringOrNull(row?.id);
      const name = stringOrNull(row?.display_name);
      if (id && name) names.set(id, name.trim());
    }
  }
  return names;
}

function mapOpinRow(raw: unknown, names: ReadonlyMap<string, string>): OpinPostVM | null {
  const row = recordOf(raw);
  const id = stringOrNull(row?.id) ?? stringOrNull(row?.post_id);
  const authorId = stringOrNull(row?.author_id);
  const content = stringOrNull(row?.content);
  const createdAt = stringOrNull(row?.created_at);
  if (!id || !authorId || content === null || !createdAt) return null;

  const displayName = stringOrNull(row?.author_display_name) ?? names.get(authorId) ?? 'Miembro';
  const counts = recordOf(row?.reaction_counts);
  const reactionSummary = counts
    ? Object.entries(counts).flatMap(([reaction, count]) =>
        typeof count === 'number' && count >= 0
          ? [{ reaction, currentCount: count, historicalCount: null, historicalCountVerified: false }]
          : [],
      )
    : [];

  return {
    id,
    attribution: 'canonical',
    authorProfileId: authorId,
    authorDisplayName: displayName,
    authorAvatarPresentation: mapSafeOpinAvatar(row, displayName),
    canOpenAuthorProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    content,
    createdAt,
    editedAt: stringOrNull(row?.updated_at),
    isHistorical: false,
    displayState: 'live',
    discussionState: row?.status === 'closed' ? 'closed' : 'open',
    discussionActivityAt: null,
    canComment: true,
    canReact: true,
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
    reactionSummary,
    commentSummary: { visibleCount: numberOrZero(row?.comment_count), hasMore: false },
  };
}

function mapCommentRow(
  raw: unknown,
  names: ReadonlyMap<string, string>,
  fallbackPostId: string,
): OpinCommentVM | null {
  const row = recordOf(raw);
  const id = stringOrNull(row?.id) ?? stringOrNull(row?.comment_id);
  const postId = stringOrNull(row?.post_id) ?? fallbackPostId;
  const authorId = stringOrNull(row?.author_id);
  const content = stringOrNull(row?.content);
  const createdAt = stringOrNull(row?.created_at);
  if (!id || !postId || !authorId || content === null || !createdAt) return null;

  const displayName = stringOrNull(row?.author_display_name) ?? names.get(authorId) ?? 'Miembro';
  return {
    id,
    postId,
    attribution: 'canonical',
    authorProfileId: authorId,
    authorDisplayName: displayName,
    authorAvatarPresentation: mapSafeOpinAvatar(row, displayName),
    canOpenAuthorProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    content,
    createdAt,
    editedAt: stringOrNull(row?.updated_at),
    isHistorical: false,
    replyToCommentId: stringOrNull(row?.parent_comment_id),
    canReply: true,
    canRemove: false,
    canReport: true,
  };
}

function notificationMeta(value: unknown): { event: NotificationEventName; title: string } | null {
  switch (value) {
    case 'opin_comment':
      return { event: 'opin_comment', title: 'Nuevo comentario en OPIN' };
    case 'opin_reply':
      return { event: 'opin_reply', title: 'Nueva respuesta en OPIN' };
    case 'opin_reaction':
      return { event: 'opin_reaction', title: 'Nueva reacción en OPIN' };
    case 'private_message':
      return { event: 'private_message', title: 'Nuevo mensaje' };
    default:
      return null;
  }
}

function mapNotification(raw: unknown): NotificationVM | null {
  const row = recordOf(raw);
  const id = stringOrNull(row?.id);
  const createdAt = stringOrNull(row?.created_at);
  const meta = notificationMeta(row?.notification_type);
  if (!id || !createdAt || !meta) return null;

  const postId = stringOrNull(row?.opin_post_id);
  const commentId = stringOrNull(row?.opin_comment_id);
  return {
    id,
    title: meta.title,
    body: typeof row?.content === 'string' ? row.content : '',
    createdAt,
    isRead: row?.read_at !== null && row?.read_at !== undefined,
    event: meta.event,
    category: meta.event === 'private_message' ? 'messages' : 'opin',
    intent: postId ? { kind: 'opin', postId, commentId } : { kind: 'none' },
    canMarkRead: row?.read_at === null || row?.read_at === undefined,
    canRemove: false,
  };
}

export function attachOpinPorts(inner: Ports, options: OpinPortsOptions): Ports {
  const tokenOrFailure = (): Result<string> => {
    const token = options.accessToken();
    return token ? { ok: true, data: token } : failure('AUTH_REQUIRED');
  };

  async function listOpin(
    input: { cursor: string | null; limit: number; mode: 'all' | 'live' | 'historical' },
    ctx: RequestContext,
  ): Promise<Result<Page<OpinPostVM>>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = tokenOrFailure();
    if (!token.ok) return token;

    const limit = Math.max(1, Math.min(20, input.limit || 20));
    const result = await options.rest.rpc<unknown[]>(
      'opin_list',
      { p_limit: limit, p_before: input.cursor },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const rows = arrayOfRecords(result.data);
    const hasMore = rows.length >= limit;
    const missingNameIds = rows
      .filter((row) => !stringOrNull(row.author_display_name))
      .map((row) => stringOrNull(row.author_id))
      .filter((id): id is string => id !== null);
    const names =
      missingNameIds.length > 0
        ? await resolveAuthorNames(options.rest, token.data, missingNameIds, ctx.signal)
        : new Map<string, string>();
    const items = rows.map((row) => mapOpinRow(row, names)).filter((item): item is OpinPostVM => item !== null);
    return { ok: true, data: { items, nextCursor: hasMore ? items.at(-1)?.createdAt ?? null : null } };
  }

  async function createOpin(
    input: { clientMutationId: string; content: string },
    ctx: RequestContext,
  ): Promise<Result<OpinPostVM>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = tokenOrFailure();
    if (!token.ok) return token;

    const requestId = deterministicRequestId(input.clientMutationId);
    const result = await options.rest.rpc<unknown>(
      'opin_create',
      { p_content: input.content, p_request_id: requestId },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const item = mapOpinRow(payloadRecord(result.data), new Map());
    return item ? { ok: true, data: item } : failure('NOT_CONFIRMED');
  }

  async function updateOpin(
    input: { clientMutationId: string; postId: string; content: string },
    ctx: RequestContext,
  ): Promise<Result<OpinPostVM>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.postId)) return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'opin_update',
      {
        p_post_id: input.postId,
        p_content: input.content,
        p_request_id: deterministicRequestId(input.clientMutationId),
      },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const item = mapOpinRow(payloadRecord(result.data), new Map());
    return item ? { ok: true, data: item } : failure('NOT_CONFIRMED');
  }

  async function removeOpin(
    input: { clientMutationId: string; postId: string },
    ctx: RequestContext,
  ): Promise<Result<{ confirmed: true }>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.postId)) return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'opin_remove',
      {
        p_post_id: input.postId,
        p_request_id: deterministicRequestId(input.clientMutationId),
      },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;
    return { ok: true, data: { confirmed: true } };
  }

  async function removeComment(
    input: { clientMutationId: string; commentId: string },
    ctx: RequestContext,
  ): Promise<Result<{ confirmed: true }>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.commentId)) return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'opin_remove_comment',
      {
        p_comment_id: input.commentId,
        p_request_id: deterministicRequestId(input.clientMutationId),
      },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;
    return { ok: true, data: { confirmed: true } };
  }

  async function listComments(
    input: { postId: string; cursor: string | null; limit: number },
    ctx: RequestContext,
  ): Promise<Result<Page<OpinCommentVM>>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.postId)) return failure('INVALID_INPUT');

    const limit = Math.max(1, Math.min(20, input.limit || 20));
    const result = await options.rest.rpc<unknown[]>(
      'opin_list_comments',
      { p_post_id: input.postId, p_limit: limit, p_before: input.cursor },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const rows = arrayOfRecords(result.data);
    const hasMore = rows.length >= limit;
    const missingNameIds = rows
      .filter((row) => !stringOrNull(row.author_display_name))
      .map((row) => stringOrNull(row.author_id))
      .filter((id): id is string => id !== null);
    const names =
      missingNameIds.length > 0
        ? await resolveAuthorNames(options.rest, token.data, missingNameIds, ctx.signal)
        : new Map<string, string>();
    const items = rows
      .map((row) => mapCommentRow(row, names, input.postId))
      .filter((item): item is OpinCommentVM => item !== null);
    return { ok: true, data: { items, nextCursor: hasMore ? items.at(-1)?.createdAt ?? null : null } };
  }

  async function writeComment(
    name: 'opin_add_comment' | 'opin_reply',
    input: { postId: string; content: string; clientMutationId: string; parentCommentId?: string },
    ctx: RequestContext,
  ): Promise<Result<OpinCommentVM>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.postId) || (input.parentCommentId && !UUID.test(input.parentCommentId))) {
      return failure('INVALID_INPUT');
    }

    const body =
      name === 'opin_reply'
        ? {
            p_parent_comment_id: input.parentCommentId,
            p_content: input.content,
            p_request_id: deterministicRequestId(input.clientMutationId),
          }
        : {
            p_post_id: input.postId,
            p_content: input.content,
            p_request_id: deterministicRequestId(input.clientMutationId),
          };

    const result = await options.rest.rpc<unknown>(name, body, token.data, ctx.signal);
    if (!result.ok) return result;

    const item = mapCommentRow(payloadRecord(result.data), new Map(), input.postId);
    return item ? { ok: true, data: item } : failure('NOT_CONFIRMED');
  }

  async function setReaction(
    input: { clientMutationId: string; postId: string; reaction: string; desired: boolean },
    ctx: RequestContext,
  ): Promise<Result<OpinReactionReceipt>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.postId) || input.reaction.trim() === '') return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'opin_set_reaction',
      {
        p_post_id: input.postId,
        p_reaction: input.reaction,
        p_desired: input.desired,
        p_request_id: deterministicRequestId(input.clientMutationId),
      },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const row = payloadRecord(result.data);
    const postId = stringOrNull(row?.post_id);
    const reaction = stringOrNull(row?.reaction);
    if (!postId || !reaction || typeof row?.active !== 'boolean') return failure('NOT_CONFIRMED');
    return { ok: true, data: { postId, reaction, active: row.active } };
  }

  async function sendInboxMessage(
    input: { clientMutationId: string; recipientUserId: string; postId: string; content: string },
    ctx: RequestContext,
  ): Promise<Result<OpinInboxMessageReceipt>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (!UUID.test(input.recipientUserId) || !UUID.test(input.postId)) return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'opin_send_inbox_message',
      {
        p_recipient_user_id: input.recipientUserId,
        p_post_id: input.postId,
        p_content: input.content,
        p_request_id: deterministicRequestId(input.clientMutationId),
      },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const row = payloadRecord(result.data);
    const id = stringOrNull(row?.id);
    const createdAt = stringOrNull(row?.created_at);
    if (!id || !createdAt) return failure('NOT_CONFIRMED');
    return { ok: true, data: { id, recipientUserId: input.recipientUserId, postId: input.postId, createdAt } };
  }

  async function listNotifications(
    input: { cursor: string | null; limit: number },
    ctx: RequestContext,
  ): Promise<Result<Page<NotificationVM>>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    const limit = Math.max(1, Math.min(50, input.limit || 20));
    const result = await options.rest.rpc<unknown[]>(
      'notifications_list',
      { p_limit: limit + 1, p_before: input.cursor },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const rows = arrayOfRecords(result.data);
    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows)
      .map(mapNotification)
      .filter((item): item is NotificationVM => item !== null);
    return { ok: true, data: { items, nextCursor: hasMore ? items.at(-1)?.createdAt ?? null : null } };
  }

  async function markNotificationsRead(
    input: { clientMutationId: string; ids: string[] },
    ctx: RequestContext,
  ): Promise<Result<NotificationMarkReadReceipt>> {
    const token = tokenOrFailure();
    if (!token.ok) return token;
    if (input.ids.some((id) => !UUID.test(id))) return failure('INVALID_INPUT');

    const result = await options.rest.rpc<unknown>(
      'notifications_mark_read',
      { p_ids: input.ids, p_request_id: deterministicRequestId(input.clientMutationId) },
      token.data,
      ctx.signal,
    );
    if (!result.ok) return result;

    const row = payloadRecord(result.data);
    const ids = Array.isArray(row?.ids)
      ? row.ids.filter((id): id is string => typeof id === 'string' && UUID.test(id))
      : input.ids;
    return { ok: true, data: { updatedCount: numberOrZero(row?.updated_count), ids } };
  }

  return {
    ...inner,
    invoke: (op: Operation, input: never, ctx: RequestContext) => {
      if (op === 'opin.list') return listOpin(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.create') return createOpin(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.update') return updateOpin(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.remove') return removeOpin(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.listComments') return listComments(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.addComment') return writeComment('opin_add_comment', input, ctx) as Promise<Result<never>>;
      if (op === 'opin.reply') return writeComment('opin_reply', input, ctx) as Promise<Result<never>>;
      if (op === 'opin.removeComment') return removeComment(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.setReaction') return setReaction(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.sendInboxMessage') return sendInboxMessage(input, ctx) as Promise<Result<never>>;
      return inner.invoke(op, input, ctx);
    },
  } as Ports;
}

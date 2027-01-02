/**
 * Puertos de la sala Principal sobre el sustrato real de QA/Production V2.
 *
 * Fuente de verdad:
 *   - `public.rooms`: sólo salas `is_active = true` y `is_public = true`.
 *   - `public.messages`: la RLS ya exige `is_eligible(auth.uid())` para
 *     INSERT y limita la lectura a mensajes no borrados de salas públicas
 *     activas. Este adaptador añade la comprobación de elegibilidad antes de
 *     las tres operaciones, para que la audiencia sea la del contrato y no la
 *     de la tabla.
 *   - `public.person_card(uuid)`: única proyección pública del autor. Nunca se
 *     leen `email`, rutas de Storage ni columnas internas.
 *
 * Idempotencia de `rooms.send`: el sustrato de `messages` no tiene columna
 * `client_mutation_id`. El contrato ya entrega un `clientId` UUID estable por
 * borrador (se reutiliza en cada reintento), así que ese identificador es la
 * clave primaria del mensaje. Un segundo envío con el mismo `clientId` choca
 * con la PK; el adaptador relee la fila y sólo la confirma si pertenece al
 * mismo actor, sala y contenido. Un `clientId` ajeno nunca se devuelve.
 *
 * Un resultado con forma inesperada es `NOT_CONFIRMED`, nunca un éxito vacío.
 */
import type {
  AuthorVM,
  MessageVM,
  Page,
  Result,
  RoomVM,
} from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import { decodeJwtPayload } from '@/shared/runtime-environment';
import { mapPersonCard } from '@/v2/profile-people-safety-ports';
import { mapRestFailure, type SupabaseRest } from '@/v2/supabase-rest';

export type RoomsPortsOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
  /** Inyectable only for tests; production uses the same-origin endpoint. */
  fetchImpl?: typeof fetch;
}>;

type Row = Record<string, unknown>;
type PageInput = { cursor?: unknown; limit?: unknown };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HARD_LIMIT_MAX = 100;
const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_SELECT = [
  'id',
  'room_id',
  'author_id',
  'content',
  'message_type',
  'media_path',
  'created_at',
  'deleted_at',
  'reply_to_id',
  'legacy_source',
  'historical_author',
].join(',');

function recordOf(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Row) : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function publicHistoricalName(value: unknown): string | null {
  const name = stringOrNull(value);
  return name && !EMAIL_LIKE.test(name.trim()) ? name : null;
}

function tokenOf(accessToken: () => string | null): string | null {
  const token = accessToken();
  return typeof token === 'string' && token.length > 0 ? token : null;
}

function uidOf(token: string): string | null {
  const claims = decodeJwtPayload(token);
  const sub = claims?.sub;
  return typeof sub === 'string' && UUID.test(sub) ? sub : null;
}

function pageLimitOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1 && value <= HARD_LIMIT_MAX
    ? value
    : null;
}

function mutationIdOf(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length >= 8 ? value.trim() : null;
}

function messageCursorOf(value: unknown): { createdAt: string; id: string } | null | 'invalid' {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) return 'invalid';
  const separator = value.lastIndexOf('|');
  if (separator <= 0) return 'invalid';
  const createdAt = value.slice(0, separator);
  const id = value.slice(separator + 1);
  if (!UUID.test(id) || !Number.isFinite(Date.parse(createdAt))) return 'invalid';
  return { createdAt, id };
}

function roomCursorOf(value: unknown): string | null | 'invalid' {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string' || value.length === 0 || value.length > 120) return 'invalid';
  return value;
}

function photoNone(alt: string): AuthorVM['authorAvatarPresentation'] {
  return { kind: 'none', alt, photoVersion: null };
}

function historicalAuthor(value: unknown): AuthorVM | null {
  const snapshot = recordOf(value);
  if (snapshot === null) return null;
  const name =
    publicHistoricalName(snapshot['username']) ??
    publicHistoricalName(snapshot['display_name']) ??
    publicHistoricalName(snapshot['displayName']) ??
    'Anónimo histórico';
  return {
    authorDisplayName: name,
    authorAvatarPresentation: photoNone(name),
    authorProfileId: null,
    attribution: 'historical_snapshot',
    canOpenAuthorProfile: false,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    roleBadge: null,
  };
}

function canonicalAuthor(person: NonNullable<ReturnType<typeof mapPersonCard>>): AuthorVM {
  return {
    authorDisplayName: person.displayName,
    authorAvatarPresentation: person.photo,
    authorProfileId: person.id,
    attribution: 'canonical',
    canOpenAuthorProfile: person.canOpenProfile,
    // El chat privado y las solicitudes siguen sin certificar: el autor no
    // promete una puerta que no existe.
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    roleBadge: person.roleBadge ?? null,
  };
}

export function attachRoomsPorts(base: Ports, options: RoomsPortsOptions): Ports {
  const { rest, accessToken } = options;
  const doFetch = options.fetchImpl ?? globalThis.fetch;

  async function eligible(token: string, uid: string, signal?: AbortSignal): Promise<Result<true>> {
    const result = await rest.rpc<unknown>('is_eligible', { p_uid: uid }, token, signal);
    if (!result.ok) return result;
    return result.data === true ? { ok: true, data: true } : failure('ONBOARDING_REQUIRED');
  }

  async function activeRoom(token: string, roomId: string, signal?: AbortSignal): Promise<Result<Row>> {
    const query = new URLSearchParams({
      select: 'id,name,is_active,is_public',
      id: `eq.${roomId}`,
      is_active: 'eq.true',
      is_public: 'eq.true',
      limit: '1',
    });
    const result = await rest.request<unknown>({
      method: 'GET',
      path: `/rest/v1/rooms?${query.toString()}`,
      accessToken: token,
      signal,
    });
    if (!result.ok) return result;
    if (!Array.isArray(result.data) || result.data.length !== 1) return failure('NOT_FOUND');
    const room = recordOf(result.data[0]);
    if (room === null || room['id'] !== roomId) return failure('NOT_FOUND');
    return { ok: true, data: room };
  }

  async function list(token: string, input: PageInput | undefined, signal?: AbortSignal): Promise<Result<Page<RoomVM>>> {
    const uid = uidOf(token);
    if (uid === null) return failure('AUTH_REQUIRED');
    const gate = await eligible(token, uid, signal);
    if (!gate.ok) return gate;

    const limit = pageLimitOf(input?.limit);
    if (limit === null) return failure('INVALID_INPUT');
    const cursor = roomCursorOf(input?.cursor);
    if (cursor === 'invalid') return failure('INVALID_INPUT');

    const query = new URLSearchParams({
      select: 'id,name,is_active,is_public',
      is_active: 'eq.true',
      is_public: 'eq.true',
      order: 'id.asc',
      limit: String(limit + 1),
    });
    if (cursor !== null) query.set('id', `gt.${cursor}`);

    const result = await rest.request<unknown>({
      method: 'GET',
      path: `/rest/v1/rooms?${query.toString()}`,
      accessToken: token,
      signal,
    });
    if (!result.ok) return result;
    if (!Array.isArray(result.data)) return failure('NOT_CONFIRMED');

    const rows = result.data.map(recordOf);
    if (rows.some((row) => row === null)) return failure('NOT_CONFIRMED');

    const items: RoomVM[] = [];
    for (const row of rows.slice(0, limit) as Row[]) {
      const id = stringOrNull(row['id']);
      const name = stringOrNull(row['name']);
      if (id === null || name === null || row['is_active'] !== true || row['is_public'] !== true) {
        return failure('NOT_CONFIRMED');
      }
      items.push({ id, title: name, description: null, canRead: true, canSend: true });
    }
    const hasMore = (rows.length as number) > limit;
    const last = items[items.length - 1];
    return { ok: true, data: { items, nextCursor: hasMore && last ? last.id : null } };
  }

  async function authorFor(
    token: string,
    row: Row,
    cache: Map<string, AuthorVM>,
    signal?: AbortSignal,
  ): Promise<AuthorVM | null> {
    const authorId = stringOrNull(row['author_id']);
    if (authorId === null) return historicalAuthor(row['historical_author']);

    const cached = cache.get(authorId);
    if (cached !== undefined) return cached;

    const card = await rest.rpc<unknown>('person_card', { p_profile_id: authorId }, token, signal);
    if (!card.ok) return null;
    const person = mapPersonCard(card.data);
    if (person === null) return null;
    const author = canonicalAuthor(person);
    cache.set(authorId, author);
    return author;
  }

  async function replyFor(
    token: string,
    row: Row,
    cache: Map<string, AuthorVM>,
    signal?: AbortSignal,
  ): Promise<MessageVM['reply'] | 'invalid'> {
    const replyId = stringOrNull(row['reply_to_id']);
    if (replyId === null) return null;
    const query = new URLSearchParams({
      select: MESSAGE_SELECT,
      id: `eq.${replyId}`,
      deleted_at: 'is.null',
      limit: '1',
    });
    const result = await rest.request<unknown>({
      method: 'GET',
      path: `/rest/v1/messages?${query.toString()}`,
      accessToken: token,
      signal,
    });
    if (!result.ok) return 'invalid';
    if (!Array.isArray(result.data) || result.data.length !== 1) {
      return { messageId: replyId, authorName: 'Mensaje no disponible', preview: null, unavailable: true };
    }
    const target = recordOf(result.data[0]);
    if (target === null) return 'invalid';
    const author = await authorFor(token, target, cache, signal);
    if (author === null) return 'invalid';
    const content = typeof target['content'] === 'string' ? target['content'] : null;
    return {
      messageId: replyId,
      authorName: author.authorDisplayName,
      preview: content === null ? null : content.slice(0, 140),
      unavailable: false,
    };
  }

  async function mapMessage(
    token: string,
    viewer: string,
    row: Row,
    cache: Map<string, AuthorVM>,
    signal?: AbortSignal,
  ): Promise<MessageVM | null> {
    const id = stringOrNull(row['id']);
    const roomId = stringOrNull(row['room_id']);
    const createdAt = stringOrNull(row['created_at']);
    if (id === null || roomId === null || createdAt === null) return null;

    // El sustrato de imagen pública no está certificado en este gate; devolver
    // una presentación inventada sería peor que fallar cerrado.
    if (row['message_type'] !== 'text' || stringOrNull(row['media_path']) !== null) return null;
    const content = typeof row['content'] === 'string' ? row['content'] : null;
    if (content === null || content.length === 0) return null;

    const author = await authorFor(token, row, cache, signal);
    if (author === null) return null;
    const isOwn = author.authorProfileId === viewer;
    const reply = await replyFor(token, row, cache, signal);
    if (reply === 'invalid') return null;

    return {
      id,
      clientId: isOwn && stringOrNull(row['legacy_source']) === null ? id : null,
      conversationId: null,
      roomId,
      author,
      content,
      media: null,
      createdAt,
      editedAt: null,
      isOwn,
      canRemove: false,
      canReport: !isOwn && author.authorProfileId !== null,
      reply,
      receipt: isOwn ? 'sent' : 'unknown',
    };
  }

  async function listMessages(
    token: string,
    input: PageInput & { roomId?: unknown },
    signal?: AbortSignal,
  ): Promise<Result<Page<MessageVM>>> {
    const viewer = uidOf(token);
    if (viewer === null) return failure('AUTH_REQUIRED');
    const gate = await eligible(token, viewer, signal);
    if (!gate.ok) return gate;

    const roomId = stringOrNull(input?.roomId);
    if (roomId === null || roomId.length > 120) return failure('INVALID_INPUT');
    const room = await activeRoom(token, roomId, signal);
    if (!room.ok) return room;

    const limit = pageLimitOf(input?.limit);
    if (limit === null) return failure('INVALID_INPUT');
    const cursor = messageCursorOf(input?.cursor);
    if (cursor === 'invalid') return failure('INVALID_INPUT');

    const query = new URLSearchParams({
      select: MESSAGE_SELECT,
      room_id: `eq.${roomId}`,
      deleted_at: 'is.null',
      order: 'created_at.desc,id.desc',
      limit: String(limit + 1),
    });
    if (cursor !== null) {
      const time = cursor.createdAt.replace(/"/g, '');
      const id = cursor.id;
      query.set(
        'or',
        `(created_at.lt."${time}",and(created_at.eq."${time}",id.lt."${id}"))`,
      );
    }

    const result = await rest.request<unknown>({
      method: 'GET',
      path: `/rest/v1/messages?${query.toString()}`,
      accessToken: token,
      signal,
    });
    if (!result.ok) return result;
    if (!Array.isArray(result.data)) return failure('NOT_CONFIRMED');

    const rows = result.data.map(recordOf);
    if (rows.some((row) => row === null)) return failure('NOT_CONFIRMED');

    const cache = new Map<string, AuthorVM>();
    const items: MessageVM[] = [];
    const pageRows = (rows as Row[]).slice(0, limit).reverse();
    for (const row of pageRows) {
      const message = await mapMessage(token, viewer, row, cache, signal);
      if (message === null) return failure('NOT_CONFIRMED');
      items.push(message);
    }
    const hasMore = (rows.length as number) > limit;
    const oldest = items[0];
    return {
      ok: true,
      data: {
        items,
        nextCursor: hasMore && oldest ? `${oldest.createdAt}|${oldest.id}` : null,
      },
    };
  }

  async function send(
    token: string,
    input: {
      roomId?: unknown;
      content?: unknown;
      clientId?: unknown;
      clientMutationId?: unknown;
      mediaObjectId?: unknown;
      replyToMessageId?: unknown;
    } | undefined,
    signal?: AbortSignal,
  ): Promise<Result<MessageVM>> {
    const viewer = uidOf(token);
    if (viewer === null) return failure('AUTH_REQUIRED');
    const gate = await eligible(token, viewer, signal);
    if (!gate.ok) return gate;

    if (input === undefined) return failure('INVALID_INPUT');
    const allowed = new Set(['roomId', 'content', 'clientId', 'clientMutationId', 'mediaObjectId', 'replyToMessageId']);
    if (Object.keys(input).some((key) => !allowed.has(key))) return failure('INVALID_INPUT');

    const roomId = stringOrNull(input.roomId);
    if (roomId === null || roomId.length > 120) return failure('INVALID_INPUT');
    const clientId = typeof input.clientId === 'string' && UUID.test(input.clientId) ? input.clientId : null;
    if (clientId === null) return failure('INVALID_INPUT');
    if (mutationIdOf(input.clientMutationId) === null) return failure('INVALID_INPUT');
    if (input.mediaObjectId !== null && input.mediaObjectId !== undefined) return failure('INVALID_INPUT');

    const content = typeof input.content === 'string' ? input.content : null;
    if (content === null || content.trim().length === 0 || content.length > 2000) return failure('INVALID_INPUT');

    const replyToMessageId =
      input.replyToMessageId === null || input.replyToMessageId === undefined
        ? null
        : typeof input.replyToMessageId === 'string' && UUID.test(input.replyToMessageId)
          ? input.replyToMessageId
          : undefined;
    if (replyToMessageId === undefined) return failure('INVALID_INPUT');

    const room = await activeRoom(token, roomId, signal);
    if (!room.ok) return room;

    if (replyToMessageId !== null) {
      const replyQuery = new URLSearchParams({
        select: 'id',
        id: `eq.${replyToMessageId}`,
        room_id: `eq.${roomId}`,
        deleted_at: 'is.null',
        limit: '1',
      });
      const reply = await rest.request<unknown>({
        method: 'GET',
        path: `/rest/v1/messages?${replyQuery.toString()}`,
        accessToken: token,
        signal,
      });
      if (!reply.ok) return reply;
      if (!Array.isArray(reply.data) || reply.data.length !== 1) return failure('INVALID_INPUT');
    }

    let inserted: Result<unknown>;
    try {
      const response = await doFetch('/api/rooms/send', {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          roomId,
          content,
          clientId,
          clientMutationId: input.clientMutationId,
          mediaObjectId: null,
          replyToMessageId,
        }),
        signal,
      });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) inserted = mapRestFailure(response.status, payload);
      else if (recordOf(payload)?.['ok'] !== true) inserted = failure('NOT_CONFIRMED');
      else inserted = { ok: true, data: recordOf(payload)?.['data'] ?? null };
    } catch {
      inserted = signal?.aborted ? failure('SESSION_CHANGED') : failure('SERVICE_ERROR', true);
    }

    if (!inserted.ok) {
      // Reintento: la PK ya existe. Sólo se confirma si la fila es la misma
      // del actor, sala, contenido y respuesta. Nunca se devuelve la fila de
      // otro actor.
      if (inserted.code !== 'CONFLICT') return inserted;
      const existingQuery = new URLSearchParams({
        select: MESSAGE_SELECT,
        id: `eq.${clientId}`,
        room_id: `eq.${roomId}`,
        author_id: `eq.${viewer}`,
        limit: '1',
      });
      const existing = await rest.request<unknown>({
        method: 'GET',
        path: `/rest/v1/messages?${existingQuery.toString()}`,
        accessToken: token,
        signal,
      });
      if (!existing.ok) return failure('CONFLICT');
      if (!Array.isArray(existing.data) || existing.data.length !== 1) return failure('CONFLICT');
      const row = recordOf(existing.data[0]);
      if (row === null) return failure('CONFLICT');
      if (row['content'] !== content || (row['reply_to_id'] ?? null) !== replyToMessageId) {
        return failure('CONFLICT');
      }
      const message = await mapMessage(token, viewer, row, new Map(), signal);
      return message === null ? failure('NOT_CONFIRMED') : { ok: true, data: message };
    }

    const rawRow = Array.isArray(inserted.data)
      ? inserted.data.length === 1
        ? inserted.data[0]
        : null
      : inserted.data;
    const row = recordOf(rawRow);
    if (row === null) return failure('NOT_CONFIRMED');
    const message = await mapMessage(token, viewer, row, new Map(), signal);
    return message === null ? failure('NOT_CONFIRMED') : { ok: true, data: message };
  }

  async function deleteMessage(
    token: string,
    input: unknown,
    signal?: AbortSignal,
  ): Promise<Result<{ confirmed: true }>> {
    const raw = recordOf(input);
    const messageId = stringOrNull(raw?.['messageId']);
    if (messageId === null || !UUID.test(messageId)) return failure('INVALID_INPUT');

    const result = await rest.rpc<unknown>(
      'room_delete_message',
      { p_message_id: messageId },
      token,
      signal,
    );
    if (!result.ok) return result;
    return { ok: true, data: { confirmed: true } };
  }

  return {
    subscribe: base.subscribe,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      // El adaptador sólo es dueño de las operaciones de sala. Cualquier otra
      // se delega intacta: exigir bearer aquí cortaría `auth.signIn` y
      // `auth.signUp`, que precisamente existen para obtenerlo.
      if (
        operation !== 'rooms.list' &&
        operation !== 'rooms.listMessages' &&
        operation !== 'rooms.send' &&
        operation !== 'rooms.deleteMessage'
      ) {
        return base.invoke(operation, input, context);
      }
      if (context?.signal?.aborted) return failure('SESSION_CHANGED');
      const token = tokenOf(accessToken);
      if (token === null) return failure('AUTH_REQUIRED');

      switch (operation) {
        case 'rooms.list':
          return list(token, input as PageInput | undefined, context.signal);
        case 'rooms.listMessages':
          return listMessages(token, input as PageInput & { roomId?: unknown }, context.signal);
        case 'rooms.send':
          return send(token, input, context.signal);
        case 'rooms.deleteMessage':
          return deleteMessage(token, input, context.signal);
      }
    },
  } as Ports;
}

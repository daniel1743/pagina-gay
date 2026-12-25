/**
 * Adaptadores cliente de OPIN mínimo (`opin.list` y `opin.create`).
 *
 * Reglas de seguridad:
 * - `opin.list` lee únicamente filas autorizadas por RLS (activas, no borradas,
 *   sin autores bloqueados) y proyecta `OpinPostVM` sin inventar contadores.
 * - `opin.create` NUNCA escribe directamente en `/rest/v1/opin_posts`: toda
 *   creación pasa por `POST /api/opin/create` (moderación server-side + lease
 *   atómico + idempotencia por `postId` UUID).
 * - Vive POR DEBAJO de `gatePorts` (`capabilities.json` controla activación).
 */
import type { OpinPostVM, Page, Result } from '@/contracts/models';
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

/**
 * Deriva un UUID v4-compatible determinista a partir de `clientMutationId` si
 * éste no es ya un UUID, garantizando idempotencia en reintentos del mismo envío.
 */
export function deterministicPostId(clientMutationId: string): string {
  if (UUID.test(clientMutationId)) return clientMutationId.toLowerCase();
  const hex = new Uint8Array(16);
  for (let i = 0; i < clientMutationId.length; i += 1) {
    hex[i % 16] = (hex[i % 16]! * 31 + clientMutationId.charCodeAt(i)) & 0xff;
  }
  hex[6] = (hex[6]! & 0x0f) | 0x40;
  hex[8] = (hex[8]! & 0x3f) | 0x80;
  const h = [...hex].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

function mapOpinRow(raw: unknown, authorNames: ReadonlyMap<string, string>): OpinPostVM | null {
  const row = recordOf(raw);
  if (!row) return null;
  const id = typeof row.id === 'string' ? row.id : null;
  const authorId = typeof row.author_id === 'string' ? row.author_id : null;
  const content = typeof row.content === 'string' ? row.content : null;
  const createdAt = typeof row.created_at === 'string' ? row.created_at : null;
  if (!id || !authorId || content === null || !createdAt) return null;

  const displayName = authorNames.get(authorId) ?? 'Miembro';

  return {
    id,
    attribution: 'canonical',
    authorProfileId: authorId,
    authorDisplayName: displayName,
    authorAvatarPresentation: { kind: 'none', alt: displayName, photoVersion: null },
    canOpenAuthorProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    content,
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
}

export function attachOpinPorts(inner: Ports, options: OpinPortsOptions): Ports {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = (options.baseUrl ?? '').replace(/\/$/, '');

  async function listOpin(
    input: { cursor: string | null; limit: number; mode: 'all' | 'live' | 'historical' },
    ctx: RequestContext,
  ): Promise<Result<Page<OpinPostVM>>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = options.accessToken();
    if (!token) return failure('AUTH_REQUIRED');

    const limit = Math.max(1, Math.min(50, input.limit || 20));
    const params = new URLSearchParams({
      select: 'id,author_id,content,status,is_active,created_at',
      deleted_at: 'is.null',
      is_active: 'eq.true',
      order: 'created_at.desc',
      limit: String(limit + 1),
    });
    if (input.cursor) {
      params.set('created_at', `lt.${input.cursor}`);
    }

    const res = await options.rest.request<unknown[]>({
      method: 'GET',
      path: `/rest/v1/opin_posts?${params.toString()}`,
      accessToken: token,
      signal: ctx.signal,
    });
    if (!res.ok) return res;
    if (!Array.isArray(res.data)) return failure('SERVICE_ERROR');

    const hasMore = res.data.length > limit;
    const slice = hasMore ? res.data.slice(0, limit) : res.data;

    // Resolver nombres visibles desde public.profiles para los autores presentes
    const authorIds = [...new Set(slice.map((r) => recordOf(r)?.author_id).filter((id): id is string => typeof id === 'string' && UUID.test(id)))];
    const authorNames = new Map<string, string>();
    if (authorIds.length > 0) {
      const profilesRes = await options.rest.request<unknown[]>({
        method: 'GET',
        path: `/rest/v1/profiles?id=in.(${authorIds.join(',')})&select=id,display_name`,
        accessToken: token,
        signal: ctx.signal,
      });
      if (profilesRes.ok && Array.isArray(profilesRes.data)) {
        for (const p of profilesRes.data) {
          const rec = recordOf(p);
          if (typeof rec?.id === 'string' && typeof rec?.display_name === 'string' && rec.display_name.trim()) {
            authorNames.set(rec.id, rec.display_name.trim());
          }
        }
      }
    }

    const items = slice
      .map((row) => mapOpinRow(row, authorNames))
      .filter((item): item is OpinPostVM => item !== null);
    const nextCursor = hasMore ? items.at(-1)?.createdAt ?? null : null;

    return { ok: true, data: { items, nextCursor } };
  }

  async function createOpin(
    input: { clientMutationId: string; content: string },
    ctx: RequestContext,
  ): Promise<Result<OpinPostVM>> {
    if (ctx.signal?.aborted) return failure('SESSION_CHANGED');
    const token = options.accessToken();
    if (!token) return failure('AUTH_REQUIRED');

    const postId = deterministicPostId(input.clientMutationId);
    try {
      const response = await fetchImpl(`${baseUrl}${OPIN_CREATE_PATH}`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          postId,
          content: input.content,
          clientMutationId: input.clientMutationId,
        }),
        signal: ctx.signal,
      });

      const body = recordOf(await response.json().catch(() => null));
      if (!response.ok || body?.ok !== true) {
        const msg = typeof body?.message === 'string' ? body.message : 'No pudimos publicar en OPIN.';
        if (response.status === 401) return { ...failure('AUTH_REQUIRED', false), message: msg };
        if (response.status === 403) return { ...failure('FORBIDDEN', false), message: msg };
        if (response.status === 422 || response.status === 400) return { ...failure('INVALID_INPUT', false), message: msg };
        if (response.status === 429) return { ...failure('RATE_LIMITED', true), message: msg };
        if (response.status === 409) return { ...failure('CONFLICT', true), message: msg };
        return { ...failure('SERVICE_ERROR', true), message: msg };
      }

      const mapped = mapOpinRow(body.post, new Map());
      if (!mapped) return failure('NOT_CONFIRMED', false);
      return { ok: true, data: mapped };
    } catch {
      return failure('SERVICE_ERROR', true);
    }
  }

  return {
    ...inner,
    invoke: (op: Operation, input: never, ctx: RequestContext) => {
      if (op === 'opin.list') return listOpin(input, ctx) as Promise<Result<never>>;
      if (op === 'opin.create') return createOpin(input, ctx) as Promise<Result<never>>;
      return inner.invoke(op, input, ctx);
    },
  } as Ports;
}

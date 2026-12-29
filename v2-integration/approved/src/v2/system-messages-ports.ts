import type { InboxItem, Result } from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import type { SupabaseRest } from '@/v2/supabase-rest';

type Row = Record<string, unknown>;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function recordOf(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Row : null;
}

function textOf(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function nullableTextOf(value: unknown): string | null {
  return value === null || value === undefined ? null : textOf(value);
}

const VERIFIED_CTA_PATHS = new Set([
  '/ahora',
  '/legal/normas',
  '/personas',
  '/perfil',
  '/seguridad',
  '/centro-de-confianza',
]);

function internalPathOf(value: unknown): string | null {
  const path = nullableTextOf(value);
  if (path === null || !path.startsWith('/') || path.startsWith('//') || path.includes('://')) return null;
  if (path === '/centro-de-seguridad') return null;
  if (VERIFIED_CTA_PATHS.has(path) || /^\/chat\/salas\/[A-Za-z0-9_-]+$/.test(path)) return path;
  return null;
}

function mapSystemMessage(value: unknown): InboxItem | null {
  const row = recordOf(value);
  if (row === null) return null;
  const id = textOf(row['id']);
  const title = textOf(row['title']);
  const preview = textOf(row['preview']);
  const createdAt = textOf(row['created_at']);
  if (id === null || !UUID.test(id) || title === null || preview === null || createdAt === null || Number.isNaN(Date.parse(createdAt))) {
    return null;
  }
  const body = nullableTextOf(row['body']);
  const rawCtaPath = row['cta_path'];
  const ctaPathWasProvided = rawCtaPath !== null && rawCtaPath !== undefined;
  const privacyCta = rawCtaPath === '/centro-de-seguridad';
  const ctaPath = privacyCta ? null : internalPathOf(rawCtaPath);
  if (ctaPathWasProvided && !privacyCta && ctaPath === null) return null;
  const ctaLabel = ctaPath === null ? null : nullableTextOf(row['cta_label']);
  if (row['is_read'] !== undefined && typeof row['is_read'] !== 'boolean') return null;
  return {
    id,
    source: 'system',
    kind: 'official',
    title,
    preview,
    ...(body === null ? {} : { body }),
    ctaLabel,
    ctaPath,
    actor: null,
    createdAt,
    isRead: row['is_read'] === true,
  };
}

export type SystemMessagesOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
}>;

function tokenOf(accessToken: () => string | null): Result<string> {
  const token = accessToken();
  return typeof token === 'string' && token.length > 0 ? { ok: true, data: token } : failure('AUTH_REQUIRED');
}

export function attachSystemMessagesPorts(base: Ports, { rest, accessToken }: SystemMessagesOptions): Ports {
  return {
    ...base,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      if (context?.signal?.aborted) return failure('SESSION_CHANGED');
      if (operation === 'systemMessages.list') {
        const values = input as { cursor?: unknown; limit?: unknown } | undefined;
        const limit = values?.limit;
        if (values?.cursor !== null && values?.cursor !== undefined) return failure('INVALID_INPUT');
        if (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return failure('INVALID_INPUT');
        const token = tokenOf(accessToken);
        if (!token.ok) return token;
        const result = await rest.rpc<unknown>('list_system_messages_mvp', { target_limit: limit }, token.data, context.signal);
        if (!result.ok) return result as Result<never>;
        if (!Array.isArray(result.data)) return failure('NOT_CONFIRMED');
        const items: InboxItem[] = [];
        for (const row of result.data) {
          const mapped = mapSystemMessage(row);
          if (mapped === null) return failure('NOT_CONFIRMED');
          items.push(mapped);
        }
        return { ok: true, data: { items, nextCursor: null } } as Result<never>;
      }
      if (operation === 'systemMessages.markRead') {
        const id = (input as { id?: unknown } | undefined)?.id;
        if (typeof id !== 'string' || !UUID.test(id)) return failure('INVALID_INPUT');
        const token = tokenOf(accessToken);
        if (!token.ok) return token;
        const result = await rest.rpc<unknown>('mark_system_message_read_mvp', { target_message_id: id }, token.data, context.signal);
        if (!result.ok) return result as Result<never>;
        return { ok: true, data: { id, isRead: true as const } } as Result<never>;
      }
      return base.invoke(operation, input, context);
    },
  };
}

export { mapSystemMessage };

import type { Result } from '@/contracts/models';
import type { PhotoPresentation } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import { decodeJwtPayload } from '@/shared/runtime-environment';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { TEMPORARY_AVATAR_VARIANTS } from '@/v2/temporary-avatar';
import type {
  EssenceDTO,
  EssenceFilter,
  EssenceType,
  EssencesPorts,
} from '@/proposals/essences';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Row = Record<string, unknown>;

function recordOf(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Row
    : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function booleanOf(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function safePhotoOf(value: unknown, fallbackAlt: string): PhotoPresentation | null {
  const photo = recordOf(value);
  if (photo === null) return null;
  if (photo['kind'] === 'none') return null;
  if (photo['kind'] !== 'blurred') return null;
  const photoVersion = stringOf(photo['photoVersion']);
  const presentationHandle = stringOf(photo['presentationHandle']);
  if (photoVersion === null || presentationHandle === null) return null;
  return {
    kind: 'blurred',
    alt: stringOf(photo['alt']) ?? fallbackAlt,
    photoVersion,
    presentationHandle,
    canRequestReveal: false,
    revealState: 'none',
    canOpenOriginal: false,
  };
}

function temporaryAvatarVariantOf(value: unknown): number | null {
  const candidate = recordOf(value)?.['variant'] ?? value;
  return typeof candidate === 'number' && Number.isInteger(candidate) && candidate >= 1 && candidate <= TEMPORARY_AVATAR_VARIANTS
    ? candidate
    : null;
}

function viewerIdOf(token: string): string | null {
  const sub = decodeJwtPayload(token)?.sub;
  return typeof sub === 'string' && UUID.test(sub) ? sub : null;
}

function cursorBeforeOf(cursor: string | null): string | null | 'invalid' {
  if (cursor === null) return null;
  if (typeof cursor !== 'string' || cursor.length === 0 || cursor.length > 220) return 'invalid';
  const separator = cursor.lastIndexOf('|');
  if (separator <= 0) return 'invalid';
  const createdAt = cursor.slice(0, separator);
  const id = cursor.slice(separator + 1);
  return Number.isFinite(Date.parse(createdAt)) && UUID.test(id) ? createdAt : 'invalid';
}

function mapRow(row: unknown, viewerId: string, fallbackAuthor: boolean): EssenceDTO | null {
  const value = recordOf(row);
  if (value === null) return null;
  const id = stringOf(value['id']);
  const userId = stringOf(value['user_id']);
  const message = stringOf(value['message']);
  const createdAt = stringOf(value['created_at']);
  const expiresAt = stringOf(value['expires_at']);
  if (
    id === null || !UUID.test(id) || userId === null || !UUID.test(userId) ||
    message === null || createdAt === null || expiresAt === null ||
    !Number.isFinite(Date.parse(createdAt))
  ) return null;

  const own = userId === viewerId;
  const displayName = fallbackAuthor ? 'Tú' : stringOf(value['author_display_name']);
  const canOpenProfile = fallbackAuthor ? false : booleanOf(value['author_can_open_profile']);
  if (displayName === null || canOpenProfile === null) return null;
  const photo = fallbackAuthor ? null : safePhotoOf(value['author_photo'], displayName);
  const temporaryAvatarVariant = fallbackAuthor ? null : temporaryAvatarVariantOf(value['author_temporary_avatar']);
  const isNew72h = !fallbackAuthor && value['author_is_new_72h'] === true;

  return {
    id,
    type: 'essence',
    author: {
      id: userId,
      displayName,
      canOpenProfile,
      ...(photo ? { photo } : {}),
      ...(temporaryAvatarVariant ? { temporaryAvatarVariant } : {}),
      ...(isNew72h ? { isNew72h: true } : {}),
    },
    content: message,
    createdAt,
    likeCount: 0,
    replyCount: 0,
    repostCount: 0,
    myLike: false,
    myRepost: false,
    mySave: false,
    repostOf: null,
    canReply: false,
    canLike: false,
    canRepost: false,
    canSave: false,
    canShare: false,
    canReport: !own,
    canRemove: value['can_remove'] === true,
  };
}

export type EssencesMvpPortsOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
}>;

export function createEssencesMvpPorts({ rest, accessToken }: EssencesMvpPortsOptions): EssencesPorts {
  const tokenOf = (): Result<string> => {
    const token = accessToken();
    return typeof token === 'string' && token.length > 0
      ? { ok: true, data: token }
      : failure('AUTH_REQUIRED');
  };

  async function listEssences(input: { filter: EssenceFilter; cursor: string | null; limit: number }) {
    if (input.filter === 'topics') return failure('UNSUPPORTED');
    if (!Number.isSafeInteger(input.limit) || input.limit < 1) return failure('INVALID_INPUT');
    const before = cursorBeforeOf(input.cursor);
    if (before === 'invalid') return failure('INVALID_INPUT');
    const token = tokenOf();
    if (!token.ok) return token;
    const result = await rest.rpc<unknown>('list_esencias_mvp', {
      target_before: before,
      target_limit: input.limit,
    }, token.data);
    if (!result.ok) return result;
    if (!Array.isArray(result.data)) return failure('NOT_CONFIRMED');
    const viewerId = viewerIdOf(token.data);
    if (viewerId === null) return failure('AUTH_REQUIRED');
    const items: EssenceDTO[] = [];
    for (const row of result.data) {
      const mapped = mapRow(row, viewerId, false);
      if (mapped === null) return failure('NOT_CONFIRMED');
      items.push(mapped);
    }
    const last = items.at(-1);
    return {
      ok: true as const,
      data: {
        items,
        nextCursor: last ? `${last.createdAt}|${last.id}` : null,
      },
    };
  }

  async function createEssence(input: { clientMutationId: string; type: EssenceType; content: string }) {
    if (input.type !== 'essence') return failure('UNSUPPORTED');
    if (typeof input.clientMutationId !== 'string' || input.clientMutationId.trim().length < 8) return failure('INVALID_INPUT');
    if (typeof input.content !== 'string') return failure('INVALID_INPUT');
    const token = tokenOf();
    if (!token.ok) return token;
    const result = await rest.rpc<unknown>('create_esencia_mvp', {
      target_client_mutation_id: input.clientMutationId,
      target_message: input.content,
    }, token.data);
    if (!result.ok) return result;
    const viewerId = viewerIdOf(token.data);
    if (viewerId === null) return failure('AUTH_REQUIRED');
    const row = Array.isArray(result.data) ? result.data[0] : result.data;
    const mapped = mapRow(row, viewerId, true);
    return mapped === null ? failure('NOT_CONFIRMED') : { ok: true as const, data: mapped };
  }

  async function reportEssence(input: { clientMutationId: string; essenceId: string; category: string; details: string }) {
    if (!UUID.test(input.essenceId) || typeof input.category !== 'string' || input.category.trim().length === 0) {
      return failure('INVALID_INPUT');
    }
    const token = tokenOf();
    if (!token.ok) return token;
    const result = await rest.rpc<unknown>('report_esencia_mvp', {
      target_essence_id: input.essenceId,
      target_category: input.category,
      target_details: input.details,
    }, token.data);
    if (!result.ok) return result;
    const row = recordOf(Array.isArray(result.data) ? result.data[0] : result.data);
    const id = stringOf(row?.['report_id']);
    const status = row?.['status'];
    if (id === null || !UUID.test(id) || (status !== 'open' && status !== 'reviewing' && status !== 'closed')) {
      return failure('NOT_CONFIRMED');
    }
    const confirmedStatus: 'open' | 'reviewing' | 'closed' = status;
    return { ok: true as const, data: { id, status: confirmedStatus } };
  }

  const unavailable = <T,>(): Promise<Result<T>> => Promise.resolve(failure('UNSUPPORTED'));
  return {
    listEssences,
    getEssence: () => unavailable(),
    listEssenceReplies: () => unavailable(),
    createEssence,
    replyEssence: () => unavailable(),
    setEssenceLike: () => unavailable(),
    repostEssence: () => unavailable(),
    removeRepost: () => unavailable(),
    saveEssence: () => unavailable(),
    unsaveEssence: () => unavailable(),
    reportEssence,
    deleteOwnEssence: () => unavailable(),
    subscribeEssences: () => failure('UNSUPPORTED'),
  };
}

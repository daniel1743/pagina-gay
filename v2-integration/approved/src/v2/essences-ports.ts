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

function forbiddenAvatarReference(value: string): boolean {
  return /profile-original|original_bucket|original_path|storage\/v1|signedurl|supabase\.co/i.test(value);
}

const SAFE_BLUR_REFERENCE_BASE = 'https://chactivo.invalid';
const SAFE_BLUR_PATH = '/api/photo/blur';

function safeBlurReferenceOf(value: unknown): { photoVersion: string; presentationHandle: string } | null {
  const ref = stringOf(value);
  if (ref === null || forbiddenAvatarReference(ref)) return null;

  // Zeus projects a relative, already-formed blur URL. Parse it into the
  // existing photo port contract instead of sending the whole URL as both h/v.
  try {
    const parsed = new URL(ref, SAFE_BLUR_REFERENCE_BASE);
    if (parsed.origin !== SAFE_BLUR_REFERENCE_BASE || parsed.pathname !== SAFE_BLUR_PATH) return null;
    const handle = parsed.searchParams.get('h');
    const version = parsed.searchParams.get('v');
    if (handle === null || version === null || !/^pv:[0-9a-f-]+$/i.test(handle) || !UUID.test(version)) return null;
    if (handle.slice(3).toLowerCase() !== version.toLowerCase()) return null;
    return { photoVersion: version, presentationHandle: handle };
  } catch {
    return null;
  }
}

function safeBlurredPhotoOf(refValue: unknown, fallbackAlt: string): PhotoPresentation | null {
  const ref = recordOf(refValue);
  const photoVersion = stringOf(ref?.['photoVersion']);
  const presentationHandle = stringOf(ref?.['presentationHandle']);
  if (photoVersion !== null && presentationHandle !== null && UUID.test(photoVersion) && /^pv:[0-9a-f-]+$/i.test(presentationHandle)) {
    if (presentationHandle.slice(3).toLowerCase() !== photoVersion.toLowerCase()) return null;
    return {
      kind: 'blurred',
      alt: stringOf(ref?.['alt']) ?? fallbackAlt,
      photoVersion,
      presentationHandle,
      canRequestReveal: false,
      revealState: 'none',
      canOpenOriginal: false,
    };
  }

  const parsed = safeBlurReferenceOf(refValue);
  if (parsed === null) return null;
  return {
    kind: 'blurred',
    alt: fallbackAlt,
    photoVersion: parsed.photoVersion,
    presentationHandle: parsed.presentationHandle,
    canRequestReveal: false,
    revealState: 'none',
    canOpenOriginal: false,
  };
}

function temporaryAvatarVariantOf(value: unknown): number | null {
  const record = recordOf(value);
  const candidate = record?.['variant'] ?? value;
  const fromNamedRef = typeof candidate === 'string'
    ? /^(?:\/temporary-avatars\/)?avatar-temporal-(\d{1,3})(?:\.webp)?$/i.exec(candidate.trim())?.[1]
    : null;
  const normalized = fromNamedRef ?? candidate;
  return typeof normalized === 'number' && Number.isInteger(normalized) && normalized >= 1 && normalized <= TEMPORARY_AVATAR_VARIANTS
    ? normalized
    : typeof normalized === 'string' && /^\d+$/.test(normalized) && Number(normalized) >= 1 && Number(normalized) <= TEMPORARY_AVATAR_VARIANTS
      ? Number(normalized)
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
  const avatarKind = fallbackAuthor ? null : stringOf(value['author_avatar_kind']);
  const avatarRef = fallbackAuthor ? null : value['author_avatar_ref'] ?? value['author_avatar_url'];
  const photo = avatarKind === 'profile-blurred' ? safeBlurredPhotoOf(avatarRef, displayName) : null;
  const temporaryAvatarVariant = avatarKind === 'temporary-avatar' ? temporaryAvatarVariantOf(avatarRef) : null;
  const isNew72h = !fallbackAuthor && value['is_new'] === true;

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
    canRemove: value['can_remove'] === true || own,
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

  async function deleteOwnEssence(input: { clientMutationId: string; essenceId: string }) {
    if (!UUID.test(input.essenceId)) return failure('INVALID_INPUT');
    const token = tokenOf();
    if (!token.ok) return token;
    const result = await rest.rpc<unknown>('delete_esencia_mvp', {
      target_essence_id: input.essenceId,
    }, token.data);
    if (!result.ok) return result;
    return { ok: true as const, data: { confirmed: true as const } };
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
    deleteOwnEssence,
    subscribeEssences: () => failure('UNSUPPORTED'),
  };
}

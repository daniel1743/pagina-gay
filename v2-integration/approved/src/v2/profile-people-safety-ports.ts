/**
 * Puertos de perfil, Personas y seguridad mínima sobre el sustrato real.
 *
 * Fuentes de verdad:
 *   - `public.person_card(uuid)` es la ÚNICA proyección de `PersonVM`; ya
 *     excluye email, rutas de Storage, recibos y metadatos internos.
 *   - `public.profiles` con el bearer del actor para `updateOwn`; la RLS sólo
 *     permite `id = auth.uid()`, y este adaptador sólo envía los campos del
 *     contrato (`display_name`, `bio`, `city`).
 *   - `GET /api/people/list` para el descubrimiento: el servidor exige
 *     elegibilidad, aplica privacidad y bloqueo, y proyecta con `person_card`.
 *   - `safety_block`, `safety_unblock` y `safety_report` para las mutaciones;
 *     el reporter y el blocker salen de `auth.uid()`, nunca del body.
 *
 * Un resultado con forma inesperada es `NOT_CONFIRMED`, no un éxito vacío.
 */
import type {
  EntryProfileVM,
  Failure,
  OnboardingState,
  OwnProfileVM,
  Page,
  PersonVM,
  PhotoPresentation,
  PreferencesVM,
  ProfileVM,
  ReportReceipt,
  Result,
} from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import { PEOPLE_LIST_PATH } from '@/shared/people-list-path';
import { PROFILE_UPDATE_PATH } from '@/shared/profile-update-path';
import { decodeJwtPayload } from '@/shared/runtime-environment';
import { mapOnboardingState } from '@/v2/onboarding-ports';
import type { SupabaseRest } from '@/v2/supabase-rest';

export type ProfilePeopleSafetyOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
  /** Origen del endpoint de Personas. Cadena vacía = mismo origen. */
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}>;

const PRESENCE: ReadonlySet<string> = new Set(['online', 'offline', 'hidden', 'unknown']);
const REPORT_STATUSES: ReadonlySet<string> = new Set(['received', 'reviewing', 'closed']);
const TARGET_TYPES: ReadonlySet<string> = new Set(['profile', 'opin', 'comment', 'message']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TIMEOUT_MS = 15_000;

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function publicDisplayName(value: unknown): string | null {
  const name = stringOrNull(value);
  if (name === null) return null;
  return EMAIL_LIKE.test(name.trim()) ? 'Usuario' : name;
}

function mapPhoto(value: unknown, fallbackAlt: string): PhotoPresentation | null {
  const photo = recordOf(value);
  if (photo === null) return null;
  const alt = typeof photo['alt'] === 'string' && photo['alt'].length > 0 ? photo['alt'] : fallbackAlt;
  if (photo['kind'] === 'none') return { kind: 'none', alt, photoVersion: null };
  if (photo['kind'] !== 'blurred') return null;
  const photoVersion = stringOrNull(photo['photoVersion']);
  const presentationHandle = stringOrNull(photo['presentationHandle']);
  if (photoVersion === null || presentationHandle === null) return null;
  // La revelación tiene su propio contrato y sus propias operaciones: esta
  // proyección no inventa permisos ni estados de revelado.
  return {
    kind: 'blurred',
    alt,
    photoVersion,
    presentationHandle,
    canRequestReveal: false,
    revealState: 'none',
    canOpenOriginal: false,
  };
}

/** Proyección estricta de `person_card()`. */
export function mapPersonCard(value: unknown): ProfileVM | null {
  const card = recordOf(value);
  if (card === null) return null;

  const id = stringOrNull(card['id']);
  if (id === null || !UUID.test(id)) return null;
  const displayName = publicDisplayName(card['displayName']);
  if (displayName === null) return null;
  const bio = card['bio'];
  const city = card['city'];
  if (bio !== null && typeof bio !== 'string') return null;
  if (city !== null && typeof city !== 'string') return null;

  const presence = card['presence'];
  if (typeof presence !== 'string' || !PRESENCE.has(presence)) return null;

  const photo = mapPhoto(card['photo'], displayName);
  if (photo === null) return null;
  const roleBadge = card['roleBadge'];
  if (roleBadge !== null && roleBadge !== undefined && (typeof roleBadge !== 'string' || roleBadge.length > 40)) return null;
  const isNew = card['isNew'];
  if (isNew !== null && isNew !== undefined && typeof isNew !== 'boolean') return null;

  const flags = ['canOpenProfile', 'canRequestPrivateChat', 'canStartPrivateChat', 'canBlock', 'canReport'] as const;
  const values: Record<string, boolean> = {};
  for (const flag of flags) {
    if (typeof card[flag] !== 'boolean') return null;
    values[flag] = card[flag] as boolean;
  }

  return {
    id,
    displayName,
    bio: bio as string | null,
    city: city as string | null,
    photo,
    presence: presence as ProfileVM['presence'],
    canOpenProfile: values['canOpenProfile']!,
    canRequestPrivateChat: values['canRequestPrivateChat']!,
    canStartPrivateChat: values['canStartPrivateChat']!,
    canBlock: values['canBlock']!,
    canReport: values['canReport']!,
    ...(typeof isNew === 'boolean' ? { isNew } : {}),
    roleBadge: typeof roleBadge === 'string' ? roleBadge : null,
  };
}

/** Private own-profile projection; malformed or absent optional backend data stays absent. */
function mapEntryProfile(value: unknown): EntryProfileVM | null {
  const record = recordOf(value);
  if (record === null) return null;
  const role = record['role'];
  const practices = record['practices'];
  const orientation = record['orientation'];
  const genderIdentity = record['genderIdentity'];
  if (role !== null && typeof role !== 'string') return null;
  if (!Array.isArray(practices) || practices.some((item) => typeof item !== 'string')) return null;
  if (orientation !== null && typeof orientation !== 'string') return null;
  if (genderIdentity !== null && typeof genderIdentity !== 'string') return null;
  if (typeof record['shareRoleBadge'] !== 'boolean') return null;
  return {
    role: role as string | null,
    practices: practices as string[],
    orientation: orientation as string | null,
    genderIdentity: genderIdentity as string | null,
    shareRoleBadge: record['shareRoleBadge'] as boolean,
  };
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

function emailOf(token: string): string | null {
  const claims = decodeJwtPayload(token) as Record<string, unknown> | null;
  const raw = claims?.['email'];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return trimmed.includes('@') && trimmed.length <= 254 ? trimmed : null;
}

function mapPreferences(raw: unknown): PreferencesVM | null {
  const row = recordOf(Array.isArray(raw) ? raw[0] : raw);
  if (!row) return null;
  const hiddenFromDiscovery = row['hiddenFromDiscovery'] ?? row['hidden_from_discovery'];
  const showOnlineStatus = row['showOnlineStatus'] ?? row['show_online_status'];
  const allowPrivateRequests = row['allowPrivateRequests'] ?? row['allow_private_requests'];
  if (
    typeof hiddenFromDiscovery !== 'boolean' ||
    typeof showOnlineStatus !== 'boolean' ||
    typeof allowPrivateRequests !== 'boolean'
  ) {
    return null;
  }
  const themeRaw = row['theme'];
  const theme: PreferencesVM['theme'] =
    themeRaw === 'light' || themeRaw === 'dark' || themeRaw === 'system' ? themeRaw : 'system';
  const languageRaw = row['language'] ?? row['locale'];
  const language = typeof languageRaw === 'string' && languageRaw.trim().length > 0 ? languageRaw.trim() : 'es';
  return { theme, language, hiddenFromDiscovery, showOnlineStatus, allowPrivateRequests };
}

function mutationIdOf(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length >= 8 ? value.trim() : null;
}

function profileIdOf(value: unknown): string | null {
  return typeof value === 'string' && UUID.test(value) ? value : null;
}

function endpointFailure(status: number, body: unknown): Failure {
  const record = recordOf(body);
  const code = typeof record?.['code'] === 'string' ? record['code'] : null;
  if (code === 'AUTH_REQUIRED') return failure('AUTH_REQUIRED');
  if (code === 'ONBOARDING_REQUIRED') return failure('ONBOARDING_REQUIRED');
  if (code === 'FORBIDDEN') return failure('FORBIDDEN');
  if (code === 'NOT_FOUND') return failure('NOT_FOUND');
  if (code === 'INVALID_INPUT') return failure('INVALID_INPUT');
  if (code === 'BACKEND_NOT_READY') return failure('BACKEND_NOT_READY');
  if (status === 401) return failure('AUTH_REQUIRED');
  if (status === 403) return failure('FORBIDDEN');
  if (status === 404 || status === 503) return failure('BACKEND_NOT_READY');
  if (status === 400 || status === 422) return failure('INVALID_INPUT');
  if (status === 429) return failure('RATE_LIMITED', true);
  if (status >= 500) return failure('SERVICE_ERROR', true);
  return failure('SERVICE_ERROR');
}

export function attachProfilePeopleSafetyPorts(base: Ports, options: ProfilePeopleSafetyOptions): Ports {
  const { rest, accessToken } = options;
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = options.baseUrl ?? '';
  const requested = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutMs = Number.isFinite(requested) && requested > 0 ? Math.min(requested, 30_000) : DEFAULT_TIMEOUT_MS;

  async function ownProfile(token: string, signal?: AbortSignal): Promise<Result<OwnProfileVM>> {
    const uid = uidOf(token);
    if (uid === null) return failure('AUTH_REQUIRED');

    const card = await rest.rpc<unknown>('person_card', { p_profile_id: uid }, token, signal);
    if (!card.ok) return card;
    const profile = mapPersonCard(card.data);
    if (profile === null) return failure('NOT_CONFIRMED');

    const onboardingResult = await rest.rpc<unknown>('onboarding_get_state', {}, token, signal);
    if (!onboardingResult.ok) return onboardingResult;
    const onboarding: OnboardingState | null = mapOnboardingState(onboardingResult.data);
    if (onboarding === null) return failure('NOT_CONFIRMED');
    const entryResult = await rest.rpc<unknown>('profile_entry_own', {}, token, signal);
    if (!entryResult.ok && signal?.aborted) return failure('SESSION_CHANGED');
    const entryProfile = entryResult.ok ? mapEntryProfile(entryResult.data) : null;
    const email = emailOf(token);
    return { ok: true, data: { ...profile, canEdit: true, onboarding, entryProfile, email } };
  }

  async function peopleList(
    input: { cursor?: unknown; limit?: unknown; city?: unknown } | undefined,
    token: string,
    signal?: AbortSignal,
  ): Promise<Result<Page<PersonVM>>> {
    const limit = input?.limit;
    if (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return failure('INVALID_INPUT');
    }
    const cursor = input?.cursor;
    if (cursor !== null && cursor !== undefined && (typeof cursor !== 'string' || cursor.length > 512)) {
      return failure('INVALID_INPUT');
    }
    const city = input?.city;
    if (city !== undefined && (typeof city !== 'string' || city.length > 120)) return failure('INVALID_INPUT');

    const query = new URLSearchParams({ limit: String(limit) });
    if (typeof cursor === 'string' && cursor.length > 0) query.set('cursor', cursor);
    if (typeof city === 'string' && city.trim().length > 0) query.set('city', city.trim());

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${PEOPLE_LIST_PATH}?${query.toString()}`, {
        method: 'GET',
        headers: { authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
    } catch {
      if (signal?.aborted) return failure('SESSION_CHANGED');
      return failure('SERVICE_ERROR', true);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }

    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) return endpointFailure(response.status, body);
    if (signal?.aborted) return failure('SESSION_CHANGED');

    const page = recordOf(body);
    if (page === null || !Array.isArray(page['items'])) return failure('NOT_CONFIRMED');
    const nextCursor = page['nextCursor'];
    if (nextCursor !== null && typeof nextCursor !== 'string') return failure('NOT_CONFIRMED');

    const items: PersonVM[] = [];
    for (const raw of page['items']) {
      const person = mapPersonCard(raw);
      if (person === null) return failure('NOT_CONFIRMED');
      items.push(person);
    }
    return { ok: true, data: { items, nextCursor } };
  }

  return {
    subscribe: base.subscribe,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      if (context?.signal?.aborted) return failure('SESSION_CHANGED');

      switch (operation) {
        case 'profile.getOwn': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          return ownProfile(token, context.signal);
        }

        case 'profile.get': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const target = profileIdOf((input as { profileId?: unknown } | undefined)?.profileId);
          if (target === null) return failure('INVALID_INPUT');
          const card = await rest.rpc<unknown>('person_card', { p_profile_id: target }, token, context.signal);
          if (!card.ok) return card as Result<never>;
          const profile = mapPersonCard(card.data);
          return profile === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: profile } as Result<never>);
        }

        case 'profile.updateOwn': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          if (uidOf(token) === null) return failure('AUTH_REQUIRED');
          const values = input as { patch?: unknown; clientMutationId?: unknown } | undefined;
          if (mutationIdOf(values?.clientMutationId) === null) return failure('INVALID_INPUT');
          const patch = recordOf(values?.patch);
          if (patch === null) return failure('INVALID_INPUT');

          // Allowlist estricta: cualquier campo fuera del contrato —id,
          // author, owner, rol, estado de seguridad, provenance— se rechaza
          // antes de tocar la red.
          const allowed = new Set(['displayName', 'bio', 'city', 'role', 'practices', 'orientation', 'genderIdentity', 'shareRoleBadge']);
          for (const key of Object.keys(patch)) if (!allowed.has(key)) return failure('INVALID_INPUT');

          const contractPatch: Record<string, unknown> = {};
          if ('displayName' in patch) {
            const displayName = patch['displayName'];
            if (typeof displayName !== 'string') return failure('INVALID_INPUT');
            const trimmed = displayName.trim();
            if (trimmed.length < 1 || trimmed.length > 120) return failure('INVALID_INPUT');
            contractPatch['displayName'] = trimmed;
          }
          if ('bio' in patch) {
            const bio = patch['bio'];
            if (bio !== null && typeof bio !== 'string') return failure('INVALID_INPUT');
            if (typeof bio === 'string' && bio.length > 2000) return failure('INVALID_INPUT');
            contractPatch['bio'] = bio;
          }
          if ('city' in patch) {
            const city = patch['city'];
            if (city !== null && typeof city !== 'string') return failure('INVALID_INPUT');
            if (typeof city === 'string' && city.length > 120) return failure('INVALID_INPUT');
            contractPatch['city'] = city;
          }
          if ('role' in patch) {
            if (typeof patch['role'] !== 'string' || patch['role'].length > 40) return failure('INVALID_INPUT');
            contractPatch['role'] = patch['role'];
          }
          if ('practices' in patch) {
            const practices = patch['practices'];
            if (!Array.isArray(practices) || practices.length > 8 || practices.some((item) => typeof item !== 'string' || item.length > 60)) return failure('INVALID_INPUT');
            contractPatch['practices'] = practices;
          }
          for (const key of ['orientation', 'genderIdentity'] as const) {
            if (key in patch) {
              const value = patch[key];
              if (value !== null && (typeof value !== 'string' || value.length > 60)) return failure('INVALID_INPUT');
              contractPatch[key] = value;
            }
          }
          if ('shareRoleBadge' in patch) {
            if (typeof patch['shareRoleBadge'] !== 'boolean') return failure('INVALID_INPUT');
            contractPatch['shareRoleBadge'] = patch['shareRoleBadge'];
          }
          if (Object.keys(contractPatch).length === 0) return failure('INVALID_INPUT');

          // La escritura va al endpoint de servidor: la tabla sólo concede
          // UPDATE(display_name) a `authenticated`, mientras el contrato edita
          // también bio y ciudad. El endpoint deriva el id del bearer y aplica
          // la misma allowlist; nunca acepta un id ni un campo de sistema.
          const controller = new AbortController();
          const onAbort = () => controller.abort();
          context.signal?.addEventListener('abort', onAbort, { once: true });
          const timer = setTimeout(() => controller.abort(), timeoutMs);
          let response: Response;
          try {
            response = await doFetch(`${baseUrl}${PROFILE_UPDATE_PATH}`, {
              method: 'PATCH',
              headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
              body: JSON.stringify({ patch: contractPatch }),
              signal: controller.signal,
            });
          } catch {
            if (context.signal?.aborted) return failure('SESSION_CHANGED');
            return failure('SERVICE_ERROR', true);
          } finally {
            clearTimeout(timer);
            context.signal?.removeEventListener('abort', onAbort);
          }
          const updateBody: unknown = await response.json().catch(() => null);
          if (!response.ok) return endpointFailure(response.status, updateBody);
          const updateAck = recordOf(updateBody);
          if (updateAck?.['ok'] !== true) return failure('NOT_CONFIRMED');

          return ownProfile(token, context.signal);
        }

        case 'people.list': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          return peopleList(input, token, context.signal);
        }

        case 'preferences.get': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const result = await rest.rpc<unknown>('profile_privacy_get', {}, token, context.signal);
          if (!result.ok) return result as Result<never>;
          const mapped = mapPreferences(result.data);
          return mapped ? ({ ok: true, data: mapped } as Result<never>) : failure('NOT_CONFIRMED');
        }

        case 'preferences.updatePrivacy': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as {
            patch?: { hiddenFromDiscovery?: unknown; showOnlineStatus?: unknown; allowPrivateRequests?: unknown };
            clientMutationId?: unknown;
          } | undefined;
          const mutationId = mutationIdOf(values?.clientMutationId);
          const patch = values?.patch;
          if (
            mutationId === null ||
            !patch ||
            typeof patch.hiddenFromDiscovery !== 'boolean' ||
            typeof patch.showOnlineStatus !== 'boolean' ||
            typeof patch.allowPrivateRequests !== 'boolean'
          ) {
            return failure('INVALID_INPUT');
          }
          const result = await rest.rpc<unknown>(
            'profile_privacy_update',
            {
              p_hidden_from_discovery: patch.hiddenFromDiscovery,
              p_show_online_status: patch.showOnlineStatus,
              p_allow_private_requests: patch.allowPrivateRequests,
            },
            token,
            context.signal,
          );
          if (!result.ok) return result as Result<never>;
          const mapped = mapPreferences(result.data);
          return mapped ? ({ ok: true, data: mapped } as Result<never>) : failure('NOT_CONFIRMED');
        }

        case 'safety.listBlocked': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as { cursor?: unknown; limit?: unknown } | undefined;
          const limit = typeof values?.limit === 'number' && Number.isSafeInteger(values.limit)
            ? Math.max(1, Math.min(50, values.limit))
            : 20;
          const cursor = typeof values?.cursor === 'string' && values.cursor.length > 0 ? values.cursor : null;
          const result = await rest.rpc<unknown>(
            'safety_list_blocked',
            { p_cursor: cursor, p_limit: limit },
            token,
            context.signal,
          );
          if (!result.ok) return result as Result<never>;
          const data = result.data;
          const pageObj = recordOf(data);
          const rawItems = Array.isArray(data)
            ? data
            : Array.isArray(pageObj?.['items'])
              ? (pageObj['items'] as unknown[])
              : null;
          if (rawItems === null) return failure('NOT_CONFIRMED');
          const items = rawItems
            .map((item) => mapPersonCard(item))
            .filter((item): item is PersonVM => item !== null);
          const nextCursor = typeof pageObj?.['nextCursor'] === 'string' ? pageObj['nextCursor'] : null;
          return { ok: true, data: { items, nextCursor } } as Result<never>;
        }

        case 'safety.block':
        case 'safety.unblock': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as { profileId?: unknown; clientMutationId?: unknown } | undefined;
          if (values !== undefined && Object.keys(values).some((key) => key !== 'profileId' && key !== 'clientMutationId')) {
            return failure('INVALID_INPUT');
          }
          const target = profileIdOf(values?.profileId);
          const mutationId = mutationIdOf(values?.clientMutationId);
          if (target === null || mutationId === null) return failure('INVALID_INPUT');
          if (target === uidOf(token)) return failure('INVALID_INPUT');

          const result = await rest.rpc<unknown>(
            operation === 'safety.block' ? 'safety_block' : 'safety_unblock',
            { p_profile_id: target, p_client_mutation_id: mutationId },
            token,
            context.signal,
          );
          if (!result.ok) return result as Result<never>;
          const confirmed = recordOf(result.data)?.['confirmed'];
          return confirmed === true ? ({ ok: true, data: { confirmed: true } } as Result<never>) : failure('NOT_CONFIRMED');
        }

        case 'safety.report': {
          const token = tokenOf(accessToken);
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as {
            targetType?: unknown;
            targetId?: unknown;
            category?: unknown;
            details?: unknown;
            clientMutationId?: unknown;
          } | undefined;
          const allowedInput = new Set(['targetType', 'targetId', 'category', 'details', 'clientMutationId']);
          if (values !== undefined && Object.keys(values).some((key) => !allowedInput.has(key))) {
            return failure('INVALID_INPUT');
          }
          if (typeof values?.targetType !== 'string' || !TARGET_TYPES.has(values.targetType)) return failure('INVALID_INPUT');
          const target = profileIdOf(values.targetId);
          const mutationId = mutationIdOf(values.clientMutationId);
          if (target === null || mutationId === null) return failure('INVALID_INPUT');
          if (typeof values.category !== 'string' || values.category.length === 0 || values.category.length > 120) {
            return failure('INVALID_INPUT');
          }
          if (typeof values.details !== 'string' || values.details.length > 2000) return failure('INVALID_INPUT');

          const result = await rest.rpc<unknown>(
            'safety_report',
            {
              p_target_type: values.targetType,
              p_target_id: target,
              p_category: values.category,
              p_details: values.details,
              p_client_mutation_id: mutationId,
            },
            token,
            context.signal,
          );
          if (!result.ok) return result as Result<never>;

          const receipt = recordOf(result.data);
          const id = stringOrNull(receipt?.['id']);
          const createdAt = stringOrNull(receipt?.['createdAt']);
          const status = receipt?.['status'];
          if (id === null || createdAt === null || typeof status !== 'string' || !REPORT_STATUSES.has(status)) {
            return failure('NOT_CONFIRMED');
          }
          return { ok: true, data: { id, createdAt, status: status as ReportReceipt['status'] } } as Result<never>;
        }

        default:
          return base.invoke(operation, input, context);
      }
    },
  } as Ports;
}

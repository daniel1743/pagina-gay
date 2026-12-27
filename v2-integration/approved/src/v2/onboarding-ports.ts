/**
 * Puertos de reglas, onboarding y elegibilidad sobre el transporte REST real.
 *
 * Fuente de verdad:
 *   - `app_get_rules()` / `photo_get_rules()` para las reglas versionadas.
 *   - `onboarding_get_state()` para el estado y los requisitos.
 *   - `onboarding_accept_policy_age()` para el recibo de edad + normas.
 *   - `onboarding_complete()` para el cierre de incorporación.
 *   - `is_eligible(p_uid)` para la decisión final; esta capa NO la reimplementa.
 *
 * Nada de política hardcodeada: las versiones vigentes llegan del servidor y
 * viajan como parámetros del RPC. Un resultado con forma inesperada es
 * `NOT_CONFIRMED`, no un estado inventado.
 */
import type {
  AuthSession,
  Confirmed,
  LegalAcceptanceDocumentState,
  LegalAcceptanceState,
  LegalDocumentType,
  OnboardingState,
  PhotoRules,
  ProductRules,
  Result,
  SessionState,
  TemporaryAvatarVM,
} from '@/contracts/models';
import { LEGAL_DOCUMENT_VERSION } from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import { decodeJwtPayload } from '@/shared/runtime-environment';
import { asTemporaryAvatar } from '@/v2/temporary-avatar';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { policyVersions } from '@/v2/presentation-rules';
import type { RegistrationLegalPending } from '@/v2/auth/supabase-auth-session';

export type SessionHydration = Readonly<{
  onboarding: OnboardingState;
  status: Extract<AuthSession['status'], 'bootstrap' | 'eligible' | 'read_only' | 'blocked'>;
}>;

export type OnboardingPortsOptions = Readonly<{
  rest: SupabaseRest;
  accessToken: () => string | null;
}>;

const STAGES: ReadonlySet<string> = new Set([
  'auth_confirmation',
  'age_policy',
  'photo',
  'processing',
  'complete',
  'blocked',
]);

const SESSION_STATES: ReadonlySet<string> = new Set(['SIGNED_OUT', 'BLOCKED', 'BOOTSTRAP', 'ELIGIBLE', 'READ_ONLY']);

function legalDocumentType(value: unknown): LegalDocumentType | null {
  if (value === 'norms') return 'community_policy';
  return value === 'community_policy' || value === 'terms' || value === 'privacy' ? value : null;
}

function mapLegalAcceptanceState(value: unknown): LegalAcceptanceState | null {
  const record = recordOf(value);
  if (!record || !Array.isArray(record.documents)) return null;
  const documents: LegalAcceptanceDocumentState[] = [];
  for (const item of record.documents) {
    const row = recordOf(item);
    const documentType = legalDocumentType(row?.documentType);
    if (documentType === null || typeof row?.required !== 'boolean' || typeof row?.declared !== 'boolean' || typeof row?.accepted !== 'boolean') return null;
    documents.push({
      documentType,
      required: row.required,
      currentVersion: typeof row.currentVersion === 'string' ? row.currentVersion : null,
      declared: row.declared,
      accepted: row.accepted,
    });
  }
  return typeof record.complete === 'boolean' ? { documents, complete: record.complete } : null;
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function booleanOf(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

/** Proyección estricta del JSON de `onboarding_get_state()`. */
export function mapOnboardingState(value: unknown): OnboardingState | null {
  const record = recordOf(value);
  if (record === null) return null;

  const stage = record['stage'];
  if (typeof stage !== 'string' || !STAGES.has(stage)) return null;

  const rawRequirements = record['requirements'];
  if (!Array.isArray(rawRequirements)) return null;
  const requirements: OnboardingState['requirements'] = [];
  for (const raw of rawRequirements) {
    const requirement = recordOf(raw);
    if (requirement === null) return null;
    const key = requirement['key'];
    const satisfied = requirement['satisfied'];
    if (typeof key !== 'string' || typeof satisfied !== 'boolean') return null;
    const requiredVersion = requirement['requiredVersion'];
    if (requiredVersion !== null && typeof requiredVersion !== 'string') return null;
    requirements.push({ key, satisfied, requiredVersion });
  }

  const canRetry = booleanOf(record['canRetry']);
  const canComplete = booleanOf(record['canComplete']);
  if (canRetry === null || canComplete === null) return null;

  // Un `error` no nulo no se interpreta aquí: la RPC lo usa para fallos y la
  // capa de transporte ya los convierte en `Failure`. Fail-closed.
  if (record['error'] !== null && record['error'] !== undefined) return null;

  const photoOperationId = record['photoOperationId'];
  const photoVersion = record['photoVersion'];
  if (photoOperationId !== null && typeof photoOperationId !== 'string') return null;
  if (photoVersion !== null && typeof photoVersion !== 'string') return null;

  const sessionStateRaw = record['sessionState'];
  const sessionState =
    typeof sessionStateRaw === 'string' && SESSION_STATES.has(sessionStateRaw)
      ? (sessionStateRaw as SessionState)
      : undefined;

  let temporaryAvatar: TemporaryAvatarVM | null = null;
  if (record['temporaryAvatar'] !== undefined && record['temporaryAvatar'] !== null) {
    temporaryAvatar = asTemporaryAvatar(record['temporaryAvatar']);
    if (temporaryAvatar === null) return null;
  }

  const canParticipate = booleanOf(record['canParticipate']);
  const canInitiatePrivate = booleanOf(record['canInitiatePrivate']);

  return {
    stage: stage as OnboardingState['stage'],
    requirements,
    photoOperationId,
    photoVersion,
    canRetry,
    canComplete,
    error: null,
    ...(sessionState === undefined ? {} : { sessionState }),
    ...(temporaryAvatar === null ? {} : { temporaryAvatar }),
    ...(canParticipate === null ? {} : { canParticipate }),
    ...(canInitiatePrivate === null ? {} : { canInitiatePrivate }),
  };
}

/** Proyección estricta de `app_get_rules()`. */
export function mapProductRules(value: unknown): ProductRules | null {
  const record = recordOf(value);
  if (record === null) return null;

  const revision = record['revision'];
  const requestMessageMax = record['requestMessageMax'];
  const pageLimitMax = record['pageLimitMax'];
  if (typeof revision !== 'string' || revision.length === 0) return null;
  if (typeof requestMessageMax !== 'number' || !Number.isSafeInteger(requestMessageMax) || requestMessageMax < 1) return null;
  if (typeof pageLimitMax !== 'number' || !Number.isSafeInteger(pageLimitMax) || pageLimitMax < 1) return null;

  const bodyPair = (raw: unknown): { min: number; max: number } | null => {
    const pair = recordOf(raw);
    if (pair === null) return null;
    const min = pair['min'];
    const max = pair['max'];
    if (typeof min !== 'number' || !Number.isSafeInteger(min) || min < 0) return null;
    if (typeof max !== 'number' || !Number.isSafeInteger(max) || max < min) return null;
    return { min, max };
  };

  const opinBody = bodyPair(record['opinBody']);
  const commentBody = bodyPair(record['commentBody']);
  if (opinBody === null || commentBody === null) return null;

  const stringArray = (raw: unknown): string[] | null => {
    if (!Array.isArray(raw) || !raw.every((item) => typeof item === 'string')) return null;
    return raw as string[];
  };

  const reactions = stringArray(record['reactions']);
  const reportCategories = stringArray(record['reportCategories']);
  if (reactions === null || reportCategories === null) return null;

  const rawRates = recordOf(record['rates']);
  if (rawRates === null) return null;
  const rates: ProductRules['rates'] = {};
  for (const [key, raw] of Object.entries(rawRates)) {
    const rate = recordOf(raw);
    if (rate === null) return null;
    const limit = rate['limit'];
    const windowSeconds = rate['windowSeconds'];
    if (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit < 1) return null;
    if (typeof windowSeconds !== 'number' || !Number.isSafeInteger(windowSeconds) || windowSeconds < 1) return null;
    rates[key] = { limit, windowSeconds };
  }

  return { revision, opinBody, commentBody, requestMessageMax, pageLimitMax, reactions, reportCategories, rates };
}

/** Proyección estricta de `photo_get_rules()` (misma forma que el contrato). */
export function mapPhotoRules(value: unknown): PhotoRules | null {
  const record = recordOf(value);
  if (record === null) return null;
  const revision = record['revision'];
  const recipeVersion = record['recipeVersion'];
  const mimeTypes = record['mimeTypes'];
  const maxBytes = record['maxBytes'];
  const minWidth = record['minWidth'];
  const minHeight = record['minHeight'];
  const maxPixels = record['maxPixels'];
  if (typeof revision !== 'string' || revision.length === 0) return null;
  if (typeof recipeVersion !== 'string' || recipeVersion.length === 0) return null;
  if (!Array.isArray(mimeTypes) || !mimeTypes.every((m) => typeof m === 'string')) return null;
  if (typeof maxBytes !== 'number' || !Number.isSafeInteger(maxBytes) || maxBytes < 1) return null;
  if (typeof minWidth !== 'number' || !Number.isSafeInteger(minWidth) || minWidth < 1) return null;
  if (typeof minHeight !== 'number' || !Number.isSafeInteger(minHeight) || minHeight < 1) return null;
  if (typeof maxPixels !== 'number' || !Number.isSafeInteger(maxPixels) || maxPixels < 1) return null;
  return { revision, recipeVersion, mimeTypes, maxBytes, minWidth, minHeight, maxPixels };
}

/**
 * Carga la sesión de incorporación real: estado + decisión de elegibilidad.
 * `is_eligible` es la única autoridad; si falla, no se asume nada.
 */
export async function loadOnboardingSession(
  rest: SupabaseRest,
  accessToken: string,
  signal?: AbortSignal,
): Promise<Result<SessionHydration>> {
  const stateResult = await rest.rpc<unknown>('onboarding_get_state', {}, accessToken, signal);
  if (!stateResult.ok) return stateResult;

  const state = mapOnboardingState(stateResult.data);
  if (state === null) return failure('NOT_CONFIRMED');

  const claims = decodeJwtPayload(accessToken);
  const uid = typeof claims?.sub === 'string' && claims.sub.length > 0 ? claims.sub : null;
  if (uid === null) return failure('AUTH_REQUIRED');

  const eligibleResult = await rest.rpc<unknown>('is_eligible', { p_uid: uid }, accessToken, signal);
  if (!eligibleResult.ok) return eligibleResult;
  const eligible = eligibleResult.data === true;

  const serverState = state.sessionState;
  const status: SessionHydration['status'] =
    state.stage === 'blocked' || serverState === 'BLOCKED'
      ? 'blocked'
      : eligible
        ? 'eligible'
        : serverState === 'READ_ONLY'
          ? 'read_only'
          : 'bootstrap';

  const sessionState: SessionState =
    status === 'eligible'
      ? 'ELIGIBLE'
      : status === 'blocked'
        ? 'BLOCKED'
        : status === 'read_only'
          ? 'READ_ONLY'
          : 'BOOTSTRAP';

  return { ok: true, data: { onboarding: { ...state, sessionState }, status } };
}

/**
 * Promueve una intención de registro transportada por Auth metadata a recibos
 * canónicos. El bearer identifica al sujeto; las versiones vienen de
 * `onboarding_get_state`; los mutation ids son deterministas por sujeto,
 * nonce y documento. El marcador nunca se interpreta como recibo.
 */
export async function reconcileRegistrationLegal(
  rest: SupabaseRest,
  accessToken: string,
  pending: RegistrationLegalPending,
  signal?: AbortSignal,
): Promise<Result<Confirmed>> {
  const claims = decodeJwtPayload(accessToken);
  const uid = typeof claims?.sub === 'string' && claims.sub.length > 0 ? claims.sub : null;
  if (uid === null) return failure('AUTH_REQUIRED');

  const stateResult = await rest.rpc<unknown>('onboarding_get_state', {}, accessToken, signal);
  if (!stateResult.ok) return stateResult;
  const state = mapOnboardingState(stateResult.data);
  if (state === null) return failure('NOT_CONFIRMED');
  const versions = policyVersions(state);
  if (versions === null) return failure('NOT_CONFIRMED');

  const mutation = (suffix: string) => `registration:${uid}:${pending.nonce}:${suffix}`;
  const age = await rest.rpc<unknown>('onboarding_accept_policy_age', {
    p_policy_version: versions.policyVersion,
    p_age_rule_version: versions.ageRuleVersion,
    p_age_attestation: true,
    p_client_mutation_id: mutation('age'),
  }, accessToken, signal);
  if (!age.ok) return age;
  const ageState = mapOnboardingState(age.data);
  if (ageState === null || !ageState.requirements.some((item) => item.key === 'age' && item.satisfied)) {
    return failure('NOT_CONFIRMED');
  }

  for (const documentType of pending.documents) {
    const receipt = await rest.rpc<unknown>('legal_accept_document', {
      p_document_type: documentType,
      p_acceptance_source: 'registration',
      p_client_mutation_id: mutation(documentType),
    }, accessToken, signal);
    if (!receipt.ok) return receipt;
    const record = recordOf(receipt.data);
    if (stringOrNull(record?.['acceptance_id']) === null
      || legalDocumentType(record?.['document_type']) !== documentType
      || stringOrNull(record?.['document_version']) !== LEGAL_DOCUMENT_VERSION
      || stringOrNull(record?.['accepted_at']) === null) {
      return failure('NOT_CONFIRMED');
    }
  }

  const persisted = await rest.rpc<unknown>('legal_acceptance_state', {}, accessToken, signal);
  if (!persisted.ok) return persisted;
  const persistedState = mapLegalAcceptanceState(persisted.data);
  if (persistedState === null || !persistedState.complete
    || !['terms', 'privacy', 'community_policy'].every((documentType) =>
      persistedState.documents.some((item) => item.documentType === documentType && item.accepted && item.currentVersion === LEGAL_DOCUMENT_VERSION))) {
    return failure('NOT_CONFIRMED');
  }
  return { ok: true, data: { confirmed: true } };
}

export function attachOnboardingPorts(base: Ports, options: OnboardingPortsOptions): Ports {
  const { rest, accessToken } = options;

  function tokenOf(): string | null {
    const token = accessToken();
    return typeof token === 'string' && token.length > 0 ? token : null;
  }

  return {
    subscribe: base.subscribe,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      if (context?.signal?.aborted) return failure('SESSION_CHANGED');

      switch (operation) {
        case 'app.getRules': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const result = await rest.rpc<unknown>('app_get_rules', {}, token, context.signal);
          if (!result.ok) return result;
          const rules = mapProductRules(result.data);
          return rules === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: rules } as Result<never>);
        }

        case 'onboarding.getState': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const hydrated = await loadOnboardingSession(rest, token, context.signal);
          return hydrated.ok ? ({ ok: true, data: hydrated.data.onboarding } as Result<never>) : hydrated;
        }

        case 'onboarding.acceptPolicyAge': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as {
            policyVersion?: unknown;
            ageRuleVersion?: unknown;
            ageAttestation?: unknown;
            clientMutationId?: unknown;
          } | undefined;
          if (typeof values?.policyVersion !== 'string' || values.policyVersion.length === 0) return failure('INVALID_INPUT');
          if (typeof values.ageRuleVersion !== 'string' || values.ageRuleVersion.length === 0) return failure('INVALID_INPUT');
          if (values.ageAttestation !== true) return failure('CONSENT_REQUIRED');
          if (typeof values.clientMutationId !== 'string' || values.clientMutationId.trim().length < 8) {
            return failure('INVALID_INPUT');
          }
          const result = await rest.rpc<unknown>(
            'onboarding_accept_policy_age',
            {
              p_policy_version: values.policyVersion,
              p_age_rule_version: values.ageRuleVersion,
              p_age_attestation: true,
              p_client_mutation_id: values.clientMutationId,
            },
            token,
            context.signal,
          );
          if (!result.ok) return result;
          const state = mapOnboardingState(result.data);
          return state === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: state } as Result<never>);
        }

        case 'legal.acceptDocument': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as {
            documentType?: unknown;
            acceptanceSource?: unknown;
            clientMutationId?: unknown;
          } | undefined;
          const documentType = legalDocumentType(values?.documentType);
          if (documentType === null) return failure('INVALID_INPUT');
          const acceptanceSource = values?.acceptanceSource === 'registration' ? 'registration' : 'onboarding';
          if (typeof values?.clientMutationId !== 'string' || values.clientMutationId.trim().length < 8) {
            return failure('INVALID_INPUT');
          }
          const result = await rest.rpc<unknown>(
            'legal_accept_document',
            {
              p_document_type: documentType,
              p_acceptance_source: acceptanceSource,
              p_client_mutation_id: values.clientMutationId,
            },
            token,
            context.signal,
          );
          if (!result.ok) return result;
          const record = recordOf(result.data);
          const acceptanceId = stringOrNull(record?.['acceptance_id']);
          const responseDocumentType = record?.['document_type'];
          const documentVersion = stringOrNull(record?.['document_version']);
          const acceptedAt = stringOrNull(record?.['accepted_at']);
          if (acceptanceId === null || legalDocumentType(responseDocumentType) === null
            || documentVersion !== LEGAL_DOCUMENT_VERSION || acceptedAt === null) return failure('NOT_CONFIRMED');
          return {
            ok: true,
            data: { acceptanceId, documentType: responseDocumentType as LegalDocumentType, documentVersion, acceptedAt },
          } as Result<never>;
        }

        case 'legal.getAcceptanceState': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const result = await rest.rpc<unknown>('legal_acceptance_state', {}, token, context.signal);
          if (!result.ok) return result;
          const state = mapLegalAcceptanceState(result.data);
          return state === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: state } as Result<never>);
        }

        case 'onboarding.complete': {
          const token = tokenOf();
          if (token === null) return failure('AUTH_REQUIRED');
          const values = input as { expectedPhotoVersion?: unknown; clientMutationId?: unknown } | undefined;
          if (typeof values?.expectedPhotoVersion !== 'string' || values.expectedPhotoVersion.length === 0) {
            return failure('INVALID_INPUT');
          }
          if (typeof values.clientMutationId !== 'string' || values.clientMutationId.trim().length < 8) {
            return failure('INVALID_INPUT');
          }
          const result = await rest.rpc<unknown>(
            'onboarding_complete',
            {
              p_expected_photo_version: values.expectedPhotoVersion,
              p_client_mutation_id: values.clientMutationId,
            },
            token,
            context.signal,
          );
          if (!result.ok) return result;
          const state = mapOnboardingState(result.data);
          return state === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: state } as Result<never>);
        }

        default:
          return base.invoke(operation, input, context);
      }
    },
  } as Ports;
}

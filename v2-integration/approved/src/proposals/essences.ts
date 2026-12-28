import type { Failure, Page } from '@/contracts/models';
import type { PhotoPresentation } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import type { ProposalResult } from '@/v2/proposal';
import { photoRuntimeAccessToken } from '@/v2/photo-ports';
import { createSupabaseRest } from '@/v2/supabase-rest';
import { createEssencesMvpPorts } from '@/v2/essences-ports';

/**
 * PROPUESTA DE PRESENTACIÓN — Esencias.
 * Estos tipos y nombres NO son contrato backend aprobado, ni RPCs, ni endpoints.
 * Codex revisará y certificará el contrato real después del SIG.
 * Ver docs/proposals/essences-contract.md.
 */

export type EssenceType = 'essence' | 'topic';
export type EssenceFilter = 'all' | 'essences' | 'topics';

export type EssenceAuthor = {
  id: string;
  displayName: string;
  canOpenProfile: boolean;
  /** Server-projected blurred presentation only; never an original URL. */
  photo?: PhotoPresentation;
  /** Server-projected local temporary-avatar variant. */
  temporaryAvatarVariant?: number;
  /** Server-computed freshness window; the client does not calculate this. */
  isNew72h?: boolean;
};

/** Referencia al origen: un repost nunca convierte al repostador en autor del texto original. */
export type EssenceOrigin = {
  essenceId: string;
  authorName: string;
  preview: string;
};

export type EssenceCapabilities = {
  canReply: boolean;
  canLike: boolean;
  canRepost: boolean;
  canSave: boolean;
  canShare: boolean;
  canReport: boolean;
  canRemove: boolean;
};

export type EssenceDTO = EssenceCapabilities & {
  id: string;
  type: EssenceType;
  author: EssenceAuthor;
  content: string;
  createdAt: string;
  likeCount: number;
  replyCount: number;
  repostCount: number;
  myLike: boolean;
  myRepost: boolean;
  mySave: boolean;
  repostOf: EssenceOrigin | null;
};

export type EssenceReplyDTO = {
  id: string;
  essenceId: string;
  author: EssenceAuthor;
  content: string;
  createdAt: string;
  canRemove: boolean;
  canReport: boolean;
};

export interface EssencesPorts {
  listEssences(input: { filter: EssenceFilter; cursor: string | null; limit: number }): Promise<ProposalResult<Page<EssenceDTO>>>;
  getEssence(input: { essenceId: string }): Promise<ProposalResult<EssenceDTO>>;
  listEssenceReplies(input: { essenceId: string; cursor: string | null; limit: number }): Promise<ProposalResult<Page<EssenceReplyDTO>>>;
  createEssence(input: { clientMutationId: string; type: EssenceType; content: string }): Promise<ProposalResult<EssenceDTO>>;
  replyEssence(input: { clientMutationId: string; essenceId: string; content: string }): Promise<ProposalResult<EssenceReplyDTO>>;
  setEssenceLike(input: { clientMutationId: string; essenceId: string; desired: boolean }): Promise<ProposalResult<EssenceDTO>>;
  repostEssence(input: { clientMutationId: string; essenceId: string }): Promise<ProposalResult<EssenceDTO>>;
  removeRepost(input: { clientMutationId: string; essenceId: string }): Promise<ProposalResult<EssenceDTO>>;
  saveEssence(input: { clientMutationId: string; essenceId: string }): Promise<ProposalResult<EssenceDTO>>;
  unsaveEssence(input: { clientMutationId: string; essenceId: string }): Promise<ProposalResult<EssenceDTO>>;
  reportEssence(input: { clientMutationId: string; essenceId: string; category: string; details: string }): Promise<ProposalResult<{ id: string; status: 'open' | 'reviewing' | 'closed' }>>;
  deleteOwnEssence(input: { clientMutationId: string; essenceId: string }): Promise<ProposalResult<{ confirmed: true }>>;
  subscribeEssences(callbacks: { onEvent(): void; onError(error: Failure): void }): ProposalResult<{ unsubscribe(): void }>;
}

const unavailable = <T,>(): Promise<ProposalResult<T>> => Promise.resolve(failure('BACKEND_NOT_READY'));

/**
 * Composición de producción: adapter no disponible. Falla de forma honesta;
 * la UI está construida pero nunca finge feed, conteos ni actividad.
 */
export function createUnavailableEssencesPorts(): EssencesPorts {
  return {
    listEssences: () => unavailable(),
    getEssence: () => unavailable(),
    listEssenceReplies: () => unavailable(),
    createEssence: () => unavailable(),
    replyEssence: () => unavailable(),
    setEssenceLike: () => unavailable(),
    repostEssence: () => unavailable(),
    removeRepost: () => unavailable(),
    saveEssence: () => unavailable(),
    unsaveEssence: () => unavailable(),
    reportEssence: () => unavailable(),
    deleteOwnEssence: () => unavailable(),
    subscribeEssences: () => failure('BACKEND_NOT_READY'),
  };
}

/** Gate 3d: only list/create/report are wired; all advanced methods remain unsupported. */
const authEnv = {
  target: import.meta.env.VITE_RUNTIME_TARGET,
  qaAllowedRef: import.meta.env.VITE_QA_ALLOWED_REF,
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
} as const;

export const essencesPorts: EssencesPorts = createEssencesMvpPorts({
  rest: createSupabaseRest({ env: authEnv }),
  accessToken: photoRuntimeAccessToken,
});

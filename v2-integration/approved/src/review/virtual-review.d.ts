/**
 * Contrato del módulo virtual `virtual:chactivo-review`.
 *
 * El plugin dev-only (`scripts/review-harness-plugin.ts`) resuelve este módulo
 * a los componentes reales del harness cuando Vite corre en `serve`, y a stubs
 * `null` cuando corre en `build`. Así ningún archivo de producción importa
 * `src/review/**` y el artefacto Production no incorpora el harness, mientras
 * `/__review` sigue renderizando las superficies de revisión en local.
 *
 * Este archivo vive dentro de `src/review/` a propósito: es tooling de QA, no
 * runtime de producción.
 */
declare module 'virtual:chactivo-review' {
  import type { ComponentType } from 'react';
  import type { ConversationVM, PersonVM, PrivateRequestVM, RoomVM } from '@/contracts/models';
  import type { ReviewNowDemo, ReviewRoomDemo } from '@/review/fixtures';

  export type ReviewNowData = {
    people: PersonVM[];
    rooms: RoomVM[];
    requests: PrivateRequestVM[];
    chats: ConversationVM[];
    demo: ReviewNowDemo;
  };

  /** `true` sólo en el bundle dev servido por el harness; `false` en build. */
  export const REVIEW_HARNESS_AVAILABLE: boolean;

  /** `true` sólo en dev y sólo bajo `/__review` o `/revision-visual?audit=full`. */
  export function devReviewActive(): boolean;

  /** Acceso local a `/__review`; `null` fuera del dev server. */
  export const LocalDemoEntry: ComponentType | null;
  export const ReviewRoomsPane: ComponentType<{ activeThreadId?: string }> | null;
  export const ReviewRoomThread: ComponentType<{ demo: ReviewRoomDemo; roomId: string }> | null;
  export const ReviewOpinFeed: ComponentType | null;
  export const ReviewProfile: ComponentType | null;
  export const ReviewNowExtras: ComponentType | null;
  export const ReviewOpinDetail: ComponentType<{ opinId: string }> | null;
  export const ReviewOpinCreate: ComponentType | null;
  export const ReviewEssencesFeed: ComponentType | null;
  export const ReviewEssenceDetail: ComponentType<{ essenceId: string }> | null;

  export function loadReviewNow(): Promise<ReviewNowData | null>;
  export function loadReviewRoom(): Promise<ReviewRoomDemo | null>;
}

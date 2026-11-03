import type { MessageVM } from '@/contracts/models';

/**
 * Notices the message contract can actually express. `MessageVM` has no
 * system-event kind (no joins, leaves or room-state events), so this module
 * never invents one: a notice only exists when a real field proves it. Adding
 * another kind requires a contract change, not a UI change.
 */
export type MessageNoticeKind = 'edited' | 'unavailable';

export const NOTICE_TEXT: Record<MessageNoticeKind, string> = {
  edited: 'Mensaje editado',
  unavailable: 'Mensaje no disponible',
};

/** `edited` follows the bubble; `unavailable` replaces it (there is nothing to author). */
export function messageNotice(m: MessageVM): MessageNoticeKind | null {
  if (m.editedAt) return 'edited';
  if (!m.content && !m.media) return 'unavailable';
  return null;
}

import type { MessageVM } from '@/contracts/models';

/** A reply selection made in one actor scope and one thread; never crosses either. */
export type ReplySelection = { scope: string; thread: string; message: MessageVM };

export function selectReply(message: MessageVM, scopeRevision: string, threadId: string): ReplySelection {
  return { scope: scopeRevision, thread: threadId, message };
}

/** Thread or scope change invalidates the selection instead of retargeting it. */
export function isSelectionLive(
  selection: ReplySelection | null,
  scopeRevision: string,
  threadId: string,
): selection is ReplySelection {
  return selection !== null && selection.scope === scopeRevision && selection.thread === threadId;
}

export function replyFor(
  selection: ReplySelection | null,
  scopeRevision: string,
  threadId: string,
): MessageVM | null {
  return isSelectionLive(selection, scopeRevision, threadId) ? selection.message : null;
}

/** Composer preview: what the local message actually holds, never invented text. */
export function replyPreview(message: MessageVM): string {
  const text = message.content?.trim();
  if (text) return text;
  return message.media ? 'Imagen' : 'Mensaje no disponible';
}

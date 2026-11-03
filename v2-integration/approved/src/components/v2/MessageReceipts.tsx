import { useCapability } from '@/v2/capability';
import { useEffect, useRef, useState } from 'react';
import type { MessageVM } from '@/contracts/models';
import { useMutation } from '@/v2/runtime';
import { receivedIds } from '@/v2/presentation-rules';
import { MessageList } from './ChatParts';
import { FormAlert } from './layout/FormAlert';
import { Button } from './ui/Button';
/** Delivery: received DTO IDs. Read: visible DOM entries in a visible document only. */
export function MessageReceipts({ messages, conversationId, onReply }: { messages: MessageVM[]; conversationId: string; onReply?: (message: MessageVM) => void }) {
  const delivered = useMutation('privateChat.markDelivered');
  const read = useMutation('privateChat.markRead');
  const canDeliver = useCapability('privateChat.markDelivered').allowed;
  const canRead = useCapability('privateChat.markRead').allowed;
  const ul = useRef<HTMLUListElement>(null);
  const acknowledged = useRef(new Set<string>());
  const [retry, setRetry] = useState(0);
  const ids = receivedIds(messages, conversationId);
  const key = ids.join(',');
  useEffect(() => { if (canDeliver && ids.length) void delivered.run({ conversationId, messageIds: ids }); }, [conversationId, key]);
  useEffect(() => {
    const nodes = ul.current?.querySelectorAll<HTMLElement>('[data-received-id]');
    if (!nodes) return;
    const visible = new Set<string>();
    const send = async () => {
      if (!canRead || document.visibilityState !== 'visible') return;
      const messageIds = [...visible].filter((id) => !acknowledged.current.has(id));
      if (!messageIds.length) return;
      const result = await read.run({ conversationId, messageIds });
      if (result.ok) messageIds.forEach((id) => acknowledged.current.add(id));
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => { const id = (e.target as HTMLElement).dataset.receivedId; if (id) { if (e.isIntersecting && e.intersectionRatio >= 0.75) visible.add(id); else visible.delete(id); } });
      void send();
    }, { threshold: 0.75 });
    nodes.forEach((node) => observer.observe(node));
    document.addEventListener('visibilitychange', send);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', send); };
  }, [conversationId, key, retry]);
  return <><MessageList listRef={ul} messages={messages} onReply={onReply} receivedIds={ids} />{(delivered.error || read.error) && <FormAlert tone="error" title={(delivered.error ?? read.error)?.message ?? ''} />}{canDeliver && delivered.error?.retryable && <Button size="sm" onClick={() => { void delivered.run({ conversationId, messageIds: ids }); }}>Reintentar confirmación</Button>}{canRead && read.error?.retryable && <Button size="sm" onClick={() => setRetry((r) => r + 1)}>Reintentar lectura visible</Button>}</>;
}
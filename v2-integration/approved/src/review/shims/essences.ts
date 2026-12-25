/** MODO REVISIÓN — Esencias visuales en memoria. */
// @ts-expect-error -- URL con query servida por Vite.
export * from '/src/proposals/essences.ts?real';
const res = new URLSearchParams(window.location.search).get('res') ?? 'normal';
const fail = (code: string) => Promise.resolve({ ok: false, code, message: '', retryable: true });
const author = (i: number) => ({ id: `p${i}`, displayName: ['Camila', 'Diego', 'Sofía'][i % 3], canOpenProfile: true });
const caps = { canReply: true, canLike: true, canRepost: true, canSave: true, canShare: true, canReport: true, canRemove: false };
const essence = (i: number) => ({ ...caps, id: `e${i}`, type: i === 1 ? 'topic' : 'essence', author: author(i), content: ['La mejor conversación empieza con una pregunta honesta.', 'Tema: lugares tranquilos para leer en Santiago', 'Hoy me animé a hablar con alguien nuevo.'][i % 3], createdAt: new Date(Date.UTC(2026, 9, 22, 13, 50 - i * 9)).toISOString(), likeCount: 24 - i * 5, replyCount: 3, repostCount: 2, myLike: i === 0, myRepost: i === 2, mySave: i === 0, repostOf: i === 2 ? { essenceId: 'e0', authorName: 'Camila', preview: 'La mejor conversación…' } : null });
const page = <T,>(items: T[]) => ({ items: res === 'empty' ? [] : items, nextCursor: null });
const gate = <T,>(v: T) => res === 'loading' ? new Promise(() => {}) : res === 'error' ? fail('SERVICE_ERROR') : res === 'unavailable' ? fail('BACKEND_NOT_READY') : Promise.resolve({ ok: true, data: v });
export const essencesPorts = {
  listEssences: () => gate(page([0, 1, 2].map(essence))),
  getEssence: ({ essenceId }: { essenceId: string }) => gate(essence(Number(essenceId.slice(1)) || 0)),
  listEssenceReplies: () => gate(page([0, 1].map((i) => ({ id: `er${i}`, essenceId: 'e0', author: author(i + 1), content: ['Totalmente de acuerdo.', 'Me pasó lo mismo.'][i], createdAt: new Date(Date.UTC(2026, 9, 22, 13, 55)).toISOString(), canRemove: false, canReport: true })))),
  createEssence: () => fail('BACKEND_NOT_READY'), replyEssence: () => fail('BACKEND_NOT_READY'), setEssenceLike: () => fail('BACKEND_NOT_READY'),
  repostEssence: () => fail('BACKEND_NOT_READY'), removeRepost: () => fail('BACKEND_NOT_READY'), saveEssence: () => fail('BACKEND_NOT_READY'),
  unsaveEssence: () => fail('BACKEND_NOT_READY'), reportEssence: () => fail('BACKEND_NOT_READY'), deleteOwnEssence: () => fail('BACKEND_NOT_READY'),
  subscribeEssences: () => ({ ok: true, data: { unsubscribe() {} } }),
};

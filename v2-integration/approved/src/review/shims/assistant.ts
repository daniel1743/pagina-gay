/** MODO REVISIÓN — asistente con respuestas visuales según ?assistant=answer|error|unavailable|slow. */
// @ts-expect-error -- URL con query servida por Vite.
export * from '/src/proposals/assistant.ts?real';
const mode = new URLSearchParams(window.location.search).get('assistant') ?? 'unavailable';
const fail = (code: string) => ({ ok: false, code, message: '', retryable: code === 'SERVICE_ERROR' });
export const assistantPorts = {
  ask: ({ question }: { question: string }) => {
    if (mode === 'slow') return new Promise(() => {});
    if (mode === 'error') return Promise.resolve(fail('SERVICE_ERROR'));
    if (mode === 'answer') return new Promise((r) => setTimeout(() => r({ ok: true, data: { topic: null, answer: `Respuesta de demostración para: “${question}”. En Chactivo puedes descubrir salas en vivo, publicar en OPIN y conocer personas con intereses afines.` } }), 900));
    return Promise.resolve(fail('BACKEND_NOT_READY'));
  },
};

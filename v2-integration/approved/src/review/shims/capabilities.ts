/**
 * MODO REVISIÓN — copia del manifiesto con todo certificado SOLO para inspección visual.
 *
 * `?deny=all` o `?deny=op1,op2` deja esas operaciones TAL CUAL el manifiesto real
 * (nada certificado), que es exactamente lo que compone producción. Sin esto el
 * harness sólo sabe enseñar el mundo con todo encendido y no puede probar el
 * estado fail-closed, que es el que ve una persona real hoy.
 */
import raw from '@/contracts/capabilities.json?raw';
const real = JSON.parse(raw) as { features: Record<string, unknown>[] };

const deny = (new URLSearchParams(window.location.search).get('deny') ?? '')
  .split(',')
  .map((name) => name.trim())
  .filter(Boolean);
const denied = (operation: unknown) => deny.includes('all') || deny.includes(String(operation));

const manifest = {
  ...real,
  features: real.features.map((f) =>
    denied(f.operation)
      ? { ...f }
      : { ...f, classification: 'CERTIFIED_AVAILABLE', available: true, evidence: 'review-fixture-visual-only' },
  ),
};
export default manifest;

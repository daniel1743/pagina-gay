/** CHAT2 v1. Errors are deliberately safe; raw SDK errors never cross this boundary. */
export const CONTRACT_VERSION = '1.0.0';

const messages = Object.freeze({
  INVALID_INPUT: 'Revisa los datos de la operación.',
  INVALID_RESPONSE: 'No se pudo confirmar el resultado recibido.',
  AUTH_PENDING: 'Espera a que se confirme la sesión.',
  AUTH_REQUIRED: 'Inicia sesión con una cuenta registrada.',
  SESSION_CHANGED: 'La sesión cambió. Comprueba el resultado antes de reintentar.',
  MISSING_DEPENDENCY: 'Esta función aún no está conectada.',
  BLOCKED_CH01: 'Esta función espera la validación del backend.',
  BLOCKED_PRODUCT_DECISION: 'Esta función espera una definición de producto.',
  UNSUPPORTED: 'Esta función aún no está disponible.',
  NOT_CONFIRMED: 'La operación no confirmó éxito.',
  REGISTRATION_UNCONFIRMED: 'No se confirmó una sesión. Revisa tu correo antes de volver a registrarte.',
  UNOBSERVABLE_READ: 'El servicio no permite distinguir datos vacíos de un fallo.',
  BUSY: 'Ya hay una operación en curso.',
  DISPOSED: 'Este controlador ya está cerrado.',
  FORBIDDEN: 'No tienes acceso a esta operación.',
  SERVICE_ERROR: 'No se pudo completar la operación. Inténtalo nuevamente.',
});

export class ContractError extends Error {
  constructor(code) { super(Object.hasOwn(messages, code) ? messages[code] : messages.SERVICE_ERROR); this.code = Object.hasOwn(messages, code) ? code : 'SERVICE_ERROR'; }
}
export const fail = (code) => ({ ok: false, code: Object.hasOwn(messages, code) ? code : 'SERVICE_ERROR', message: Object.hasOwn(messages, code) ? messages[code] : messages.SERVICE_ERROR });
export const ok = (data) => ({ ok: true, data });
export const demand = (condition, code = 'INVALID_INPUT') => { if (!condition) throw new ContractError(code); };
export const authoritativeId = (value) => {
  demand(typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 160 && value !== 'me');
  return value;
};
export const hasMethod = (object, name) => typeof object?.[name] === 'function';
export const method = (object, name) => {
  demand(hasMethod(object, name), 'MISSING_DEPENDENCY');
  return object[name].bind(object);
};
export const rejectFailure = (value) => {
  if (value === false || value?.ok === false || value?.success === false || value?.error) throw new ContractError('NOT_CONFIRMED');
  return value;
};
/** Resolution alone is never confirmation. The caller must supply a decoder. */
export async function confirmed(task, decode) {
  try { return ok(decode(rejectFailure(await task()))); }
  catch (error) { return fail(error instanceof ContractError ? error.code : 'SERVICE_ERROR'); }
}
export const expectTrue = (value) => { demand(value === true, 'NOT_CONFIRMED'); return { confirmed: true }; };
export const expectSuccess = (value) => { demand(value?.success === true, 'NOT_CONFIRMED'); return { confirmed: true }; };
export const expectArray = (value) => { demand(Array.isArray(value), 'INVALID_RESPONSE'); return value; };

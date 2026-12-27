/**
 * Cableado de las operaciones `auth.*` del contrato sobre el adaptador de
 * sesión de Supabase.
 *
 * Lo que NO hace: no decide disponibilidad. Se compone POR DEBAJO de
 * `gatePorts`, así que en la aplicación real estas ramas son inalcanzables
 * mientras `capabilities.json` no certifique `auth.*`. El cableado existe para
 * que, cuando se certifique, no haya que escribir la ruta otra vez — y para que
 * el camino se pueda probar hoy en local sin tocar el gate.
 *
 * `auth.requestRecovery` y `auth.completeRecovery` se delegan a la base
 * (`BACKEND_NOT_READY`): el manifiesto del contrato declara
 * `callbackAllowlistConfigured: false` y sin URL de retorno autorizada el enlace
 * del correo no funcionaría.
 */
import type { Result } from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import type { SupabaseAuthSession } from './supabase-auth-session';

function validRegistrationLegal(value: unknown): value is { adult: true; documents: Array<'terms' | 'privacy' | 'community_policy'> } {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return record.adult === true
    && Array.isArray(record.documents)
    && record.documents.length === 3
    && new Set(record.documents).size === 3
    && record.documents.every((item) => item === 'terms' || item === 'privacy' || item === 'community_policy');
}

export const AUTH_SESSION_OPERATIONS: ReadonlySet<Operation> = new Set<Operation>([
  'auth.getState',
  'auth.signIn',
  'auth.signUp',
  'auth.signOut',
  'auth.requestRecovery',
  'auth.completeRecovery',
]);

export function attachAuthSessionPorts(base: Ports, session: SupabaseAuthSession): Ports {
  // The visual review harness uses an import-map shim for this module. Keep a
  // defensive dev-only escape hatch for Vite's pre-bundled module path too:
  // the harness owns its in-memory session and must never call a real auth
  // adapter. Production never serves `/__review` and therefore cannot enter
  // this branch.
  if (import.meta.env.DEV && typeof window !== 'undefined' && ['/__review', '/revision-visual'].includes(window.location.pathname)) return base;
  return {
    subscribe: base.subscribe,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      if (context?.signal?.aborted) return failure('SESSION_CHANGED');

      switch (operation) {
        case 'auth.getState':
          return (await session.getState()) as Result<never>;
        case 'auth.signIn': {
          const values = input as { email?: unknown; password?: unknown } | undefined;
          if (typeof values?.email !== 'string' || typeof values.password !== 'string') return failure('INVALID_INPUT');
          return (await session.signIn(values.email, values.password)) as Result<never>;
        }
        case 'auth.signUp': {
          const values = input as { email?: unknown; password?: unknown; displayName?: unknown; registrationLegal?: unknown } | undefined;
          if (typeof values?.email !== 'string' || typeof values.password !== 'string' || typeof values.displayName !== 'string') {
            return failure('INVALID_INPUT');
          }
          if (values.registrationLegal !== undefined && !validRegistrationLegal(values.registrationLegal)) return failure('INVALID_INPUT');
          return (await session.signUp(values.email, values.password, values.displayName, values.registrationLegal as never)) as Result<never>;
        }
        case 'auth.signOut':
          return (await session.signOut()) as Result<never>;
        case 'auth.requestRecovery': {
          const values = input as { email?: unknown } | undefined;
          if (typeof values?.email !== 'string') return failure('INVALID_INPUT');
          return (await session.requestRecovery(values.email)) as Result<never>;
        }
        case 'auth.completeRecovery': {
          const values = input as { password?: unknown } | undefined;
          if (typeof values?.password !== 'string') return failure('INVALID_INPUT');
          return (await session.completeRecovery(values.password)) as Result<never>;
        }
        default:
          return base.invoke(operation, input, context);
      }
    },
  } as Ports;
}

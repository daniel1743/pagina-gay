import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { AuthSession, Failure, Resource, Result } from '@/contracts/models';
import type { Input, Operation, Output, Ports } from '@/contracts/ports';
import { createUnavailablePorts } from '@/contracts/runtime';
import { failure } from '@/contracts/runtime';
import type { Stream, StreamCallbacks } from '@/contracts/ports';
import { createStreamRegistry, streamForOperation } from './streams';
import { createResourceRegistry } from './resources';
import { gatePorts } from './availability';
import { attachPhotoRuntimePorts, photoRuntimeAccessToken } from './photo-ports';
import { attachAuthSessionPorts } from './auth/auth-ports';
import { createSupabaseAuthSession } from './auth/supabase-auth-session';
import { createSupabaseRest } from './supabase-rest';
import { attachOnboardingPorts, loadOnboardingSession, reconcileRegistrationLegal } from './onboarding-ports';
import { attachProfilePeopleSafetyPorts } from './profile-people-safety-ports';
import { attachRoomsPorts } from './rooms-ports';
import { attachOpinPorts } from './opin-ports';
import { attachSupabaseRealtimePorts } from './supabase-realtime';
import { attachSystemMessagesPorts } from './system-messages-ports';
import { bootstrapOwnProfile } from './profile-bootstrap';

/**
 * Session adapter: a plain-fetch GoTrue client (no SDK) resolved through
 * `runtime-environment-v1` — Production by absence, QA only with both keys and
 * an anon key of that project. It is the real producer of the photo bearer:
 * every installed token writes `setPhotoRuntimeAccessToken`, every cleared
 * session empties it. It never connects on its own (`autoConnect: false`): the
 * first restore happens on the first `auth.getState` read.
 */
const authEnv = {
  target: import.meta.env.VITE_RUNTIME_TARGET,
  qaAllowedRef: import.meta.env.VITE_QA_ALLOWED_REF,
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
} as const;

/**
 * Transporte RPC real (PostgREST) y bootstrap de perfil. Ambos viven POR DEBAJO
 * del gate: el manifiesto sigue decidiendo qué operación es alcanzable.
 */
const rest = createSupabaseRest({ env: authEnv });

const authSession = createSupabaseAuthSession({
  env: authEnv,
  hydrate: (accessToken) => loadOnboardingSession(rest, accessToken),
  bootstrapProfile: (accessToken) => bootstrapOwnProfile({ accessToken }),
  reconcileRegistrationLegal: (accessToken, pending) => reconcileRegistrationLegal(rest, accessToken, pending),
});

/**
 * Production composition: the unavailable adapter — extended, BEHIND the gate,
 * with the session adapter and the two photo operations the server-side runtime
 * can serve — wrapped by the GLOBAL certified-availability gate
 * (src/v2/availability.ts): every operation on every surface fails closed unless
 * the manifest certifies it with evidence. No SDK, no fixtures, no Storage
 * access: photo bytes come from `/api/photo/*` with the session bearer, never
 * from a bucket. Because both adapters sit BELOW the gate, wiring them
 * promotes nothing: `auth.*` stays `BACKEND_NOT_READY` until it is certified.
 */
/**
 * Configuración pública del proyecto para las escrituras de foto (RPC + subida
 * directa a Storage con el JWT del usuario). Son URL y clave `anon`: nunca la
 * clave de servicio. Si falta, las mutaciones fallan cerrado.
 */
const photoSupabase =
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? { url: import.meta.env.VITE_SUPABASE_URL, anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY }
    : undefined;

const productionPorts: Ports = gatePorts(
  attachSystemMessagesPorts(
    attachSupabaseRealtimePorts(
      attachOpinPorts(
        attachRoomsPorts(
          attachProfilePeopleSafetyPorts(
            attachOnboardingPorts(
              attachPhotoRuntimePorts(attachAuthSessionPorts(createUnavailablePorts(), authSession), {
                accessToken: photoRuntimeAccessToken,
                baseUrl: typeof window === 'undefined' ? '' : window.location.origin,
                supabase: photoSupabase,
              }),
              { rest, accessToken: authSession.getAccessToken },
            ),
            { rest, accessToken: authSession.getAccessToken },
          ),
          { rest, accessToken: authSession.getAccessToken },
        ),
        { rest, accessToken: authSession.getAccessToken },
      ),
      { env: authEnv, accessToken: authSession.getAccessToken },
    ),
    { rest, accessToken: authSession.getAccessToken },
  ),
);

/**
 * `LOCAL VISUAL QA` is a dev-only presentation overlay for manual visual review
 * on localhost. It is composed ONLY when both the Vite dev flag and the explicit
 * `VITE_LOCAL_VISUAL_QA=true` are present, and it still answers only reads;
 * every mutation and subscription stays fail-closed. In a production build the
 * condition is statically false, so `ports` IS `productionPorts`.
 */
export const ports: Ports = productionPorts;
const streams = createStreamRegistry(ports);
const resources = createResourceRegistry(ports);

type Theme = 'light' | 'dark';
type AppCtx = {
  scopeRevision: string;
  /** Cancels in-flight work and discards stale responses (actor/eligibility/photo change). */
  bumpScope: () => void;
  theme: Theme;
  toggleTheme: () => void;
  session: Resource<AuthSession>;
  refreshSession: () => void;
};

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [scopeRevision, setScope] = useState('scope-0');
  const [theme, setTheme] = useState<Theme>('light');
  const scopeRef = useRef(scopeRevision);
  scopeRef.current = scopeRevision;

  // Transient visual preference only (not persisted as authority).
  useEffect(() => {
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) setTheme('dark');
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const bumpScope = useCallback(() => {
    streams.clear();
    resources.clear();
    const next = `scope-${Number(scopeRef.current.split('-')[1]) + 1}`;
    scopeRef.current = next;
    setScope(next);
  }, []);
  const session = useOpRaw('auth.getState', undefined as never, scopeRevision, []);
  const actorRef = useRef<string | null>(null);
  useEffect(() => {
    if (!session.data) return;
    const identity = JSON.stringify([session.data.ownProfileId, session.data.status, session.data.scopeRevision, session.data.onboarding?.photoVersion]);
    if (actorRef.current && actorRef.current !== identity) bumpScope();
    actorRef.current = identity;
  }, [session.data, bumpScope]);
  useEffect(() => streams.listen({ kind: 'auth' }, scopeRevision, {
    onEvent: (event) => { if (event.kind === 'auth') bumpScope(); else session.retry(); },
    onStatus: () => {}, onError: () => {},
  }), [scopeRevision, bumpScope]);

  const value = useMemo<AppCtx>(
    () => ({ scopeRevision, bumpScope, theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), session, refreshSession: session.retry }),
    [scopeRevision, bumpScope, theme, session],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}

function useOpRaw<K extends Operation>(op: K, input: Input<K>, scopeRevision: string, deps: unknown[]) {
  const requestKey = JSON.stringify([op, input, deps]);
  const store = useMemo(() => resources.get(op, input, scopeRevision, requestKey), [op, scopeRevision, requestKey]);
  const res = useSyncExternalStore(store.subscribe, store.snapshot, store.serverSnapshot);
  return { ...res, retry: store.retry };
}

/** Read a port as a scoped Resource. Error is never treated as empty. */
export function useOp<K extends Operation>(op: K, input: Input<K>, deps: unknown[] = []) {
  const { scopeRevision } = useApp();
  const resource = useOpRaw(op, input, scopeRevision, deps);
  const stream = streamForOperation(op, input);
  const streamError = useStream(stream, resource.retry);
  return Object.assign(resource, { streamError });
}

export function useStream(stream: Stream | null, invalidate: () => void) {
  return useStreamState(stream, invalidate).error;
}

export function useStreamState(stream: Stream | null, invalidate: () => void) {
  const { scopeRevision } = useApp();
  const ref = useRef(invalidate); ref.current = invalidate;
  const [state, setState] = useState<{
    status: Parameters<StreamCallbacks['onStatus']>[0];
    error: Failure | null;
    receivedEvent: boolean;
  }>({ status: 'connecting', error: null, receivedEvent: false });
  const key = JSON.stringify(stream);
  useEffect(() => {
    setState({ status: 'connecting', error: null, receivedEvent: false });
    if (!stream) return;
    const callbacks: StreamCallbacks = {
      onEvent: () => { setState((previous) => ({ ...previous, receivedEvent: true })); ref.current(); },
      onStatus: (status) => setState((previous) => ({ ...previous, status })),
      onError: (error) => setState((previous) => ({ ...previous, error })),
    };
    return streams.listen(stream, scopeRevision, callbacks);
  }, [key, scopeRevision]);
  return state;
}

export function newMutationId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `m-${Date.now()}-${Math.random()}`;
}

/**
 * Mutation helper: keeps a stable clientMutationId across retries for the same payload.
 * Never converts optimistic state into confirmation.
 */
export function useMutation<K extends Operation>(op: K) {
  const { scopeRevision } = useApp();
  const idRef = useRef<string | null>(null);
  const lastPayload = useRef<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Failure | null>(null);
  const scopeRef = useRef(scopeRevision); scopeRef.current = scopeRevision;
  const running = useRef(false);
  const blobIds = useRef(new WeakMap<Blob, string>());
  useEffect(() => { idRef.current = null; lastPayload.current = null; setError(null); setPending(false); running.current = false; }, [scopeRevision]);

  const run = useCallback(
    async (input: Omit<Input<K>, 'clientMutationId'>): Promise<Result<Output<K>>> => {
      if (running.current) return failure('CONFLICT');
      const key = JSON.stringify(input, (_key, value) => {
        if (!(value instanceof Blob)) return value;
        let id = blobIds.current.get(value);
        if (!id) { id = newMutationId(); blobIds.current.set(value, id); }
        return { blobId: id, size: value.size, type: value.type };
      });
      if (lastPayload.current !== key || !idRef.current) {
        idRef.current = newMutationId();
        lastPayload.current = key;
      }
      setPending(true);
      running.current = true;
      setError(null);
      let r: Result<Output<K>>;
      try { r = await ports.invoke(op, { ...input, clientMutationId: idRef.current } as Input<K>, { scopeRevision }); }
      catch { r = failure('SERVICE_ERROR', true); }
      if (scopeRef.current !== scopeRevision) return failure('SESSION_CHANGED');
      running.current = false;
      setPending(false);
      if (!r.ok) setError(r);
      else { idRef.current = null; lastPayload.current = null; }
      return r;
    },
    [op, scopeRevision],
  );
  return { run, pending, error, reset: () => setError(null) };
}

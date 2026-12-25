import { failure } from '@/contracts/runtime';
import type { Failure, Result } from '@/contracts/models';
import type { Ports, RequestContext, Stream, StreamCallbacks, Subscription } from '@/contracts/ports';
import { resolveRuntimeEnvironment, type EnvironmentInput } from '@/shared/runtime-environment';

type RealtimeOptions = Readonly<{
  env: EnvironmentInput;
  accessToken: () => string | null;
}>;

type WireMessage = Readonly<{
  join_ref?: string | null;
  ref?: string | null;
  topic?: string;
  event?: string;
  payload?: unknown;
}>;

const HEARTBEAT_MS = 25_000;
const JOIN_TIMEOUT_MS = 12_000;
const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000, 30_000] as const;

function serviceFailure(): Failure { return failure('SERVICE_ERROR', true); }

function websocketConstructor(): typeof WebSocket | null {
  const candidate = (globalThis as { WebSocket?: typeof WebSocket }).WebSocket;
  return typeof candidate === 'function' ? candidate : null;
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

/** Realtime invalidates the REST room resource; REST remains authoritative. */
export function attachSupabaseRealtimePorts(base: Ports, options: RealtimeOptions): Ports {
  const resolution = resolveRuntimeEnvironment(options.env);

  function subscribeRoom(
    stream: { kind: 'room'; roomId: string },
    callbacks: StreamCallbacks,
    context: RequestContext,
  ): Result<Subscription> {
    if (!resolution.ok) return failure('BACKEND_NOT_READY');
    if (context.signal?.aborted) return failure('SESSION_CHANGED');
    const WebSocketCtor = websocketConstructor();
    if (!WebSocketCtor || !options.accessToken()) return failure('AUTH_REQUIRED');

    const topic = 'realtime:public:messages';
    const websocketUrl = `${resolution.supabaseUrl.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(options.env.anonKey ?? '')}&vsn=1.0.0`;
    let socket: WebSocket | null = null;
    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let joinTimer: ReturnType<typeof setTimeout> | null = null;
    let ref = 0;
    let joinRef = '';
    let reconnectAttempt = 0;
    let connected = false;

    const emitStatus = (status: Parameters<StreamCallbacks['onStatus']>[0]) => callbacks.onStatus(status);
    const emitError = (error: Failure) => callbacks.onError(error);
    const stopTimers = () => {
      if (reconnectTimer !== null) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      if (heartbeatTimer !== null) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
      if (joinTimer !== null) { clearTimeout(joinTimer); joinTimer = null; }
    };
    const send = (event: string, payload: unknown, currentJoinRef: string | null = joinRef) => {
      if (!socket || socket.readyState !== WebSocketCtor.OPEN) return false;
      ref += 1;
      socket.send(JSON.stringify([currentJoinRef, String(ref), topic, event, payload]));
      return true;
    };
    const scheduleReconnect = () => {
      if (closed || reconnectTimer !== null) return;
      connected = false;
      emitStatus('reconnecting');
      const delay = RECONNECT_DELAYS_MS[Math.min(reconnectAttempt, RECONNECT_DELAYS_MS.length - 1)] ?? 30_000;
      reconnectAttempt += 1;
      reconnectTimer = setTimeout(() => { reconnectTimer = null; connect(); }, delay);
    };
    const onMessage = (raw: unknown) => {
      let message: WireMessage;
      try { message = typeof raw === 'string' ? JSON.parse(raw) as WireMessage : JSON.parse(String(raw)) as WireMessage; }
      catch { return; }
      const payload = recordOf(message.payload);
      if (message.event === 'phx_reply') {
        const replyStatus = payload?.status;
        if (message.ref === joinRef && replyStatus === 'ok') {
          connected = true;
          reconnectAttempt = 0;
          if (joinTimer !== null) { clearTimeout(joinTimer); joinTimer = null; }
          emitStatus('connected');
          return;
        }
        if (message.ref === joinRef && replyStatus !== 'ok') {
          emitError(serviceFailure());
          try { socket?.close(); } catch { /* best effort */ }
        }
        return;
      }
      if (message.event === 'postgres_changes') {
        const data = recordOf(payload?.data);
        const record = recordOf(data?.record);
        if (record !== null && record['room_id'] === stream.roomId) {
          callbacks.onEvent({ kind: 'invalidate', scopeRevision: context.scopeRevision, resourceId: stream.roomId, revision: typeof record['created_at'] === 'string' ? record['created_at'] : new Date().toISOString() });
        }
        return;
      }
      if (message.event === 'phx_error' || message.event === 'phx_close') {
        emitError(serviceFailure());
        try { socket?.close(); } catch { /* best effort */ }
      }
    };
    const connect = () => {
      if (closed) return;
      const currentToken = options.accessToken();
      if (!currentToken) { emitError(failure('AUTH_REQUIRED')); return; }
      emitStatus(reconnectAttempt === 0 ? 'connecting' : 'reconnecting');
      try { socket = new WebSocketCtor(websocketUrl); }
      catch { emitError(serviceFailure()); scheduleReconnect(); return; }
      socket.onopen = () => {
        if (!socket || closed) return;
        ref += 1;
        joinRef = String(ref);
        socket.send(JSON.stringify([joinRef, joinRef, topic, 'phx_join', {
          config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [{ event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${stream.roomId}` }], private: false },
          access_token: currentToken,
        }]));
        joinTimer = setTimeout(() => {
          joinTimer = null;
          if (!connected) { emitError(serviceFailure()); try { socket?.close(); } catch { /* best effort */ } }
        }, JOIN_TIMEOUT_MS);
        heartbeatTimer = setInterval(() => { void send('heartbeat', {}, null); }, HEARTBEAT_MS);
      };
      socket.onmessage = (event) => onMessage(event.data);
      socket.onerror = () => { if (!closed) emitError(serviceFailure()); };
      socket.onclose = () => {
        socket = null;
        stopTimers();
        if (closed) emitStatus('closed'); else scheduleReconnect();
      };
    };
    connect();
    return { ok: true, data: { unsubscribe() { closed = true; stopTimers(); try { socket?.close(); } catch { /* best effort */ } socket = null; if (connected) emitStatus('closed'); connected = false; } } };
  }

  return {
    ...base,
    subscribe(stream, callbacks, context) {
      if (stream.kind !== 'room') return base.subscribe(stream, callbacks, context);
      return subscribeRoom(stream as { kind: 'room'; roomId: string }, callbacks, context);
    },
  };
}

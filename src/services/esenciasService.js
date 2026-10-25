import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { supabase, isSupabaseAuthEnabled } from '@/config/supabase';
import { getSafeProfileMap, getSafeViewerId } from '@/services/r25SafeReadService';

const ESENCIAS_COLLECTION = 'esencias';
const ESENCIA_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 1 semana
const MAX_MESSAGE_LENGTH = 300;
const ACTIVE_ESENCIAS_LIMIT = 15;
const SNAPSHOT_FETCH_LIMIT = 50;
const QUERY_REFRESH_INTERVAL_MS = 30 * 1000;
const PRUNE_INTERVAL_MS = 5 * 1000;

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  return 0;
};

const normalizeSupabaseEsencia = (row, profile = null) => {
  const createdAtMs = new Date(row.created_at).getTime() || 0;
  const expiresAtMs = new Date(row.expires_at).getTime() || 0;
  return { id: row.id, esenciaId: row.id, userId: row.user_id, username: profile?.username || profile?.displayName || 'Usuario', avatar: profile?.avatarUrl || '', mensaje: row.message, createdAt: row.created_at, expiresAt: row.expires_at, createdAtMs, expiresAtMs };
};

/** Cross-user identity through the safe surface only. */
const fetchSafeProfiles = async (rows = []) => {
  const ids = [...new Set((rows || []).map((row) => row.user_id).filter(Boolean))];
  if (!ids.length || !supabase) return new Map();
  const viewerId = await getSafeViewerId(supabase);
  if (!viewerId) return new Map();
  return getSafeProfileMap(supabase, viewerId, ids);
};

const normalizeEsenciaDoc = (docSnap) => {
  const data = docSnap.data() || {};
  const createdAtMs = toMillis(data.createdAt);
  const expiresAtMs = toMillis(data.expiresAt);

  return {
    id: docSnap.id,
    esenciaId: data.esenciaId || docSnap.id,
    userId: data.userId || '',
    username: data.username || 'Usuario',
    avatar: data.avatar || '',
    mensaje: data.mensaje || '',
    createdAt: data.createdAt || null,
    expiresAt: data.expiresAt || null,
    createdAtMs,
    expiresAtMs,
  };
};

/**
 * Baraja un array usando Fisher-Yates con una semilla determinista.
 * La semilla cambia cada 5 minutos para que el orden se reorganice automáticamente.
 */
const seededShuffle = (arr, seed) => {
  const shuffled = [...arr];
  let s = seed;
  for (let i = shuffled.length - 1; i > 0; i--) {
    s = (s * 16807 + 0) % 2147483647;
    const j = s % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/** Genera una semilla que cambia cada 5 minutos (epoch / 300000) */
const getAutoShuffleSeed = () => Math.floor(Date.now() / (5 * 60 * 1000));

/** Semilla manual que se incrementa cada vez que el usuario pulsa el botón de reinicio */
let manualShuffleSeed = 0;
export const triggerManualShuffle = () => { manualShuffleSeed++; };
export const getManualShuffleSeed = () => manualShuffleSeed;

const computeActiveEsencias = (esencias) => {
  const nowMs = Date.now();

  const active = esencias
    .filter((item) => item.expiresAtMs > nowMs)
    .slice(0, ACTIVE_ESENCIAS_LIMIT);

  const seed = getAutoShuffleSeed() + manualShuffleSeed;
  return seededShuffle(active, seed);
};

const normalizeMessage = (mensaje) => {
  if (!mensaje || typeof mensaje !== 'string') {
    throw new Error('El mensaje de esencia es requerido');
  }

  const normalized = mensaje.trim().replace(/\s+/g, ' ');

  if (normalized.length < 3) {
    throw new Error('La esencia debe tener al menos 3 caracteres');
  }

  if (normalized.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`La esencia no puede superar ${MAX_MESSAGE_LENGTH} caracteres`);
  }

  return normalized;
};

/**
 * Crear una esencia con expiración automática de 1 semana.
 */
export const createEsencia = async (userId, username, avatar, mensaje) => {
  if (isSupabaseAuthEnabled()) {
    if (!userId || typeof userId !== 'string') throw new Error('userId inválido para crear esencia');
    const mensajeNormalizado = normalizeMessage(mensaje);
    const { data: authData } = await supabase.auth.getUser();
    if (authData?.user?.id !== userId) throw new Error('Sesión Supabase no autorizada');
    const nowMs = Date.now(); const expiresAtMs = nowMs + ESENCIA_DURATION_MS;
    const { data, error } = await supabase.from('esencias').insert({ user_id: userId.trim(), message: mensajeNormalizado, expires_at: new Date(expiresAtMs).toISOString() }).select('*').single();
    if (error) throw error;
    const profiles = await fetchSafeProfiles([data]);
    return normalizeSupabaseEsencia(data, profiles.get(data.user_id));
  }
  if (!userId || typeof userId !== 'string') {
    throw new Error('userId inválido para crear esencia');
  }

  if (!username || typeof username !== 'string') {
    throw new Error('username inválido para crear esencia');
  }

  const mensajeNormalizado = normalizeMessage(mensaje);
  const nowMs = Date.now();
  const expiresAtMs = nowMs + ESENCIA_DURATION_MS;

  const esenciasRef = collection(db, ESENCIAS_COLLECTION);
  const esenciaRef = doc(esenciasRef);

  const payload = {
    esenciaId: esenciaRef.id,
    userId: userId.trim(),
    username: username.trim().slice(0, 30),
    avatar: typeof avatar === 'string' ? avatar : '',
    mensaje: mensajeNormalizado,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(expiresAtMs),
  };

  await setDoc(esenciaRef, payload);

  return {
    ...payload,
    id: esenciaRef.id,
    createdAtMs: nowMs,
    expiresAtMs,
  };
};

/**
 * Suscripción en tiempo real de esencias activas.
 * Incluye refresco periódico de query para garantizar expiración visual sin writes externos.
 */
export const subscribeToActiveEsencias = (onUpdate, onError) => {
  if (typeof onUpdate !== 'function') {
    throw new Error('subscribeToActiveEsencias requiere un callback onUpdate');
  }

  if (isSupabaseAuthEnabled()) {
    let active = true;
    let latestEsencias = [];
    const emitActive = () => { if (active) onUpdate(computeActiveEsencias(latestEsencias)); };
    const load = async () => {
      const { data, error } = await supabase.from('esencias').select('*').gt('expires_at', new Date().toISOString()).order('expires_at', { ascending: true }).order('created_at', { ascending: false }).limit(SNAPSHOT_FETCH_LIMIT);
      if (error) { onError?.(error); return; }
      const profiles = await fetchSafeProfiles(data || []);
      latestEsencias = (data || []).map((row) => normalizeSupabaseEsencia(row, profiles.get(row.user_id))); emitActive();
    };
    void load();
    const channel = supabase.channel('esencias-public').on('postgres_changes', { event: '*', schema: 'public', table: 'esencias' }, () => { void load(); }).subscribe();
    const refresh = setInterval(() => { void load(); }, QUERY_REFRESH_INTERVAL_MS);
    const prune = setInterval(emitActive, PRUNE_INTERVAL_MS);
    return () => { active = false; clearInterval(refresh); clearInterval(prune); void supabase.removeChannel(channel); };
  }
  const esenciasRef = collection(db, ESENCIAS_COLLECTION);
  let latestEsencias = [];
  let unsubscribeSnapshot = null;
  let usingFallbackQuery = false;

  const emitActive = () => {
    onUpdate(computeActiveEsencias(latestEsencias));
  };

  const applySnapshot = (snapshot) => {
    latestEsencias = snapshot.docs.map(normalizeEsenciaDoc);
    emitActive();
  };

  const startFallbackListener = () => {
    usingFallbackQuery = true;

    const fallbackQuery = query(
      esenciasRef,
      orderBy('createdAt', 'desc'),
      limit(SNAPSHOT_FETCH_LIMIT)
    );

    if (unsubscribeSnapshot) unsubscribeSnapshot();
    unsubscribeSnapshot = onSnapshot(
      fallbackQuery,
      applySnapshot,
      (error) => {
        if (onError) onError(error);
      }
    );
  };

  const startPrimaryListener = () => {
    const nowTimestamp = Timestamp.now();

    const activeQuery = query(
      esenciasRef,
      where('expiresAt', '>', nowTimestamp),
      orderBy('expiresAt', 'asc'),
      orderBy('createdAt', 'desc'),
      limit(SNAPSHOT_FETCH_LIMIT)
    );

    if (unsubscribeSnapshot) unsubscribeSnapshot();
    unsubscribeSnapshot = onSnapshot(
      activeQuery,
      (snapshot) => {
        usingFallbackQuery = false;
        applySnapshot(snapshot);
      },
      (error) => {
        // Fallback para casos de índice faltante u otra incompatibilidad temporal.
        if (error?.code === 'failed-precondition') {
          console.warn('[ESENCIAS] Índice faltante para query principal, usando fallback temporal.');
          startFallbackListener();
          return;
        }

        if (onError) onError(error);
      }
    );
  };

  startPrimaryListener();

  const refreshQueryInterval = setInterval(() => {
    if (!usingFallbackQuery) {
      startPrimaryListener();
      return;
    }
    emitActive();
  }, QUERY_REFRESH_INTERVAL_MS);

  const pruneInterval = setInterval(() => {
    emitActive();
  }, PRUNE_INTERVAL_MS);

  return () => {
    clearInterval(refreshQueryInterval);
    clearInterval(pruneInterval);
    if (unsubscribeSnapshot) unsubscribeSnapshot();
  };
};


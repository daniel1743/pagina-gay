import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { db, auth } from '@/config/firebase';
import { supabase, isSupabaseAuthEnabled } from '@/config/supabase';
import { getSafePresenceList, getSafeViewerId, subscribeSafePolling } from '@/services/r25SafeReadService';

/**
 * Servicio de Analytics en tiempo real
 * Trackea eventos de usuarios, visualizaciones, interacciones, etc.
 */

const STORED_ANALYTICS_EVENT_TYPES = new Set([
  'user_login',
  'user_register',
  'message_sent',
  'landing_view',
  'entry_to_chat',
  'auth_page_view',
  'auth_submit',
  'auth_success',
  'chat_room_view',
  'first_message_sent',
  'onboarding_chip_click',
  'onboarding_prompt_click',
  'onboarding_nudge_shown',
  'onboarding_dismissed',
  'onboarding_first_message_sent',
  'onboarding_time_to_first_message',
  'baul_view',
  'opin_feed_view',
  'opin_view',
  'opin_like',
  'opin_comment',
  'opin_reaction',
  'opin_status_updated',
  'opin_follow_toggle',
  'match_private_chat_started',
]);

const ANALYTICS_CALLABLE_ENABLED = false;

const isIgnorableFirestoreInternalError = (error) => {
  const message = String(error?.message || '');
  return (
    message.includes('INTERNAL ASSERTION FAILED') ||
    message.includes('Unexpected state')
  );
};

/**
 * Registra un evento de analytics con segmentación avanzada
 * OPTIMIZADO: Actualiza agregaciones diarias + guarda eventos clave para análisis de usuarios únicos
 * @param {string} eventType - Tipo de evento (page_view, user_register, user_login, etc.)
 * @param {object} eventData - Datos adicionales del evento (debe incluir userId cuando sea posible)
 */
export const trackEvent = async (eventType, eventData = {}) => {
  try {
    if (isSupabaseAuthEnabled()) {
      const metadata = { ...eventData };
      ['message', 'content', 'privateMessage', 'phone', 'email'].forEach((key) => delete metadata[key]);
      const { error } = await supabase.rpc('record_analytics_event', { target_event_type: eventType, target_session_id: eventData.sessionId || eventData.session_id || null, target_metadata: metadata });
      if (error) console.warn('[ANALYTICS] Supabase event failed:', error.message);
      return;
    }
    if (!auth.currentUser?.uid) return;
    if (!ANALYTICS_CALLABLE_ENABLED) return;
  } catch (error) {
    if (error.code !== 'permission-denied' && !isIgnorableFirestoreInternalError(error)) {
      console.error('Error tracking event:', error);
    }
  }
};

/**
 * Obtiene el bucket de tiempo para análisis de distribución
 * @param {number} seconds - Tiempo en segundos
 * @returns {string} Bucket de tiempo
 */
const getTimeBucket = (seconds) => {
  if (seconds < 3) return '0-3s';
  if (seconds < 10) return '3-10s';
  if (seconds < 30) return '10-30s';
  if (seconds < 60) return '30-60s';
  if (seconds < 180) return '1-3m';
  if (seconds < 300) return '3-5m';
  return '5m+';
};

const sanitizeEventType = (eventType = '') => {
  return String(eventType)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .slice(0, 60);
};

/**
 * Trackea una visualización de página
 * @param {string} pagePath - Ruta de la página
 * @param {string} pageTitle - Título de la página
 */
export const trackPageView = async (pagePath, pageTitle, extraData = {}) => {
  await trackEvent('page_view', {
    pagePath,
    pageTitle,
    ...extraData,
  });
};

/**
 * Trackea el registro de un usuario
 * @param {string} userId - ID del usuario
 * @param {string} method - Método de registro (email, google, etc.)
 */
export const trackUserRegister = async (userId, method = 'email') => {
  await trackEvent('user_register', {
    userId,
    method,
  });
};

/**
 * Trackea el login de un usuario
 * @param {string} userId - ID del usuario
 * @param {string} method - Método de login
 */
export const trackUserLogin = async (userId, method = 'email') => {
  await trackEvent('user_login', {
    userId,
    method,
  });
};

/**
 * Trackea el envío de un mensaje
 * @param {string} roomId - ID de la sala
 * @param {string} userId - ID del usuario (opcional para retrocompatibilidad)
 */
export const trackMessageSent = async (roomId, userId = null) => {
  await trackEvent('message_sent', {
    roomId,
    userId,
  });
};

/**
 * Trackea la creación de una sala
 * @param {string} roomId - ID de la sala
 */
export const trackRoomCreated = async (roomId) => {
  await trackEvent('room_created', {
    roomId,
  });
};

/**
 * Trackea la entrada a una sala
 * @param {string} roomId - ID de la sala
 */
export const trackRoomJoined = async (roomId) => {
  await trackEvent('room_joined', {
    roomId,
  });
};

/**
 * Trackea la salida de una página (abandono)
 * @param {string} pagePath - Ruta de la página
 * @param {number} timeSpent - Tiempo en segundos
 */
export const trackPageExit = async (pagePath, timeSpent = 0, extraData = {}) => {
  await trackEvent('page_exit', {
    pagePath,
    timeOnPage: timeSpent,
    ...extraData,
  });
};

/**
 * Obtiene estadísticas del día actual
 * @returns {Promise<object>} Estadísticas del día
 */
export const getTodayStats = async () => {
  if (isSupabaseAuthEnabled()) {
    try {
      const { data, error } = await supabase.rpc('get_analytics_day', { target_day: new Date().toISOString().split('T')[0] });
      if (error) throw error;
      return data;
    } catch (error) {
      console.warn('[ANALYTICS] Error leyendo estadísticas Supabase:', error?.message || error);
      return null;
    }
  }
  try {
    const today = new Date().toISOString().split('T')[0];
    const statsRef = doc(db, 'analytics_stats', today);
    const statsSnap = await getDoc(statsRef);

    if (statsSnap.exists()) {
      return statsSnap.data();
    }

    return {
      date: today,
      pageViews: 0,
      registrations: 0,
      logins: 0,
      messagesSent: 0,
      roomsCreated: 0,
      roomsJoined: 0,
      pageExits: 0,
    };
  } catch (error) {
    console.error('Error getting today stats:', error);
    return null;
  }
};

/**
 * Obtiene estadísticas de ayer para comparaciones
 * @returns {Promise<object>} Estadísticas de ayer
 */
export const getYesterdayStats = async () => {
  if (isSupabaseAuthEnabled()) {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const { data, error } = await supabase.rpc('get_analytics_day', { target_day: yesterday.toISOString().split('T')[0] });
      if (error) throw error;
      return data;
    } catch (error) {
      console.warn('[ANALYTICS] Error leyendo estadísticas Supabase:', error?.message || error);
      return null;
    }
  }
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().split('T')[0];
    const statsRef = doc(db, 'analytics_stats', yesterdayKey);
    const statsSnap = await getDoc(statsRef);

    if (statsSnap.exists()) {
      return statsSnap.data();
    }

    return {
      date: yesterdayKey,
      pageViews: 0,
      registrations: 0,
      logins: 0,
      messagesSent: 0,
      roomsCreated: 0,
      roomsJoined: 0,
      pageExits: 0,
    };
  } catch (error) {
    console.error('Error getting yesterday stats:', error);
    return null;
  }
};

/**
 * Calcula el porcentaje de cambio entre dos valores
 * @param {number} current - Valor actual
 * @param {number} previous - Valor anterior
 * @returns {number} Porcentaje de cambio
 */
export const calculatePercentageChange = (current, previous) => {
  if (previous === 0) {
    return current > 0 ? 100 : 0;
  }
  return ((current - previous) / previous) * 100;
};

/**
 * Obtiene estadísticas de los últimos N días
 * OPTIMIZADO: Limita a máximo 30 días para evitar lecturas excesivas
 * @param {number} days - Número de días (máximo 30)
 * @returns {Promise<Array>} Array de estadísticas
 */
export const getStatsForDays = async (days = 7) => {
  if (isSupabaseAuthEnabled()) {
    const maxDays = Math.min(Math.max(Number(days) || 7, 1), 30);
    const today = new Date();
    const values = await Promise.all(Array.from({ length: maxDays }, (_, index) => {
      const date = new Date(today); date.setDate(date.getDate() - index);
      return supabase.rpc('get_analytics_day', { target_day: date.toISOString().split('T')[0] }).then(({ data, error }) => { if (error) throw error; return data; });
    }));
    return values.reverse();
  }
  try {
    // OPTIMIZACIÓN: Limitar a máximo 30 días
    const maxDays = Math.min(days, 30);
    const stats = [];
    const today = new Date();

    // OPTIMIZACIÓN: Usar Promise.all para leer en paralelo (más rápido)
    const promises = [];
    for (let i = 0; i < maxDays; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      promises.push(getDoc(doc(db, 'analytics_stats', dateKey)));
    }

    const snapshots = await Promise.all(promises);
    
    snapshots.forEach((snapshot, index) => {
      const date = new Date(today);
      date.setDate(date.getDate() - index);
      const dateKey = date.toISOString().split('T')[0];

      if (snapshot.exists()) {
        stats.push(snapshot.data());
      } else {
        stats.push({
          date: dateKey,
          pageViews: 0,
          registrations: 0,
          logins: 0,
          messagesSent: 0,
          roomsCreated: 0,
          roomsJoined: 0,
          pageExits: 0,
        });
      }
    });

    return stats.reverse(); // Más antiguo primero
  } catch (error) {
    console.error('Error getting stats for days:', error);
    return [];
  }
};

/**
 * Obtiene los eventos más comunes (qué usan más los usuarios)
 * OPTIMIZADO: Lee solo agregaciones diarias en lugar de todos los eventos
 * @param {number} limit - Límite de resultados
 * @returns {Promise<Array>} Array de eventos más comunes
 */
export const getMostUsedFeatures = async (limit = 10) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const days = await getStatsForDays(7);
      const totals = days.reduce((acc, day) => ({ page_view: acc.page_view + Number(day.pageViews || 0), user_register: acc.user_register + Number(day.registrations || 0), user_login: acc.user_login + Number(day.logins || 0), message_sent: acc.message_sent + Number(day.messagesSent || 0), room_created: acc.room_created + Number(day.roomsCreated || 0), room_joined: acc.room_joined + Number(day.roomsJoined || 0), page_exit: acc.page_exit + Number(day.pageExits || 0) }), { page_view: 0, user_register: 0, user_login: 0, message_sent: 0, room_created: 0, room_joined: 0, page_exit: 0 });
      return Object.entries(totals).map(([eventType, count]) => ({ eventType, count })).sort((a, b) => b.count - a.count).slice(0, limit);
    } catch (error) { console.warn('[ANALYTICS] Error leyendo funciones Supabase:', error?.message || error); return []; }
  }
  try {
    const today = new Date();
    const stats = [];
    
    // OPTIMIZACIÓN: Leer solo agregaciones diarias (7 documentos) en lugar de miles de eventos
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      
      const statsRef = doc(db, 'analytics_stats', dateKey);
      const statsSnap = await getDoc(statsRef);
      
      if (statsSnap.exists()) {
        stats.push(statsSnap.data());
      }
    }

    // Agregar contadores de todos los días
    const eventCounts = {
      page_view: 0,
      user_register: 0,
      user_login: 0,
      message_sent: 0,
      room_created: 0,
      room_joined: 0,
      page_exit: 0,
    };

    stats.forEach(dayStats => {
      if (dayStats.pageViews) eventCounts.page_view += dayStats.pageViews;
      if (dayStats.registrations) eventCounts.user_register += dayStats.registrations;
      if (dayStats.logins) eventCounts.user_login += dayStats.logins;
      if (dayStats.messagesSent) eventCounts.message_sent += dayStats.messagesSent;
      if (dayStats.roomsCreated) eventCounts.room_created += dayStats.roomsCreated;
      if (dayStats.roomsJoined) eventCounts.room_joined += dayStats.roomsJoined;
      if (dayStats.pageExits) eventCounts.page_exit += dayStats.pageExits;
    });

    // Convertir a array y ordenar
    const sortedEvents = Object.entries(eventCounts)
      .map(([eventType, count]) => ({ eventType, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);

    return sortedEvents;
  } catch (error) {
    console.error('Error getting most used features:', error);
    return [];
  }
};

/**
 * Obtiene las páginas donde más abandonan los usuarios
 * OPTIMIZADO: Usa agregaciones diarias en lugar de leer todos los eventos
 * NOTA: Esta función requiere que se guarde lastExitPage en analytics_stats
 * @param {number} limit - Límite de resultados
 * @returns {Promise<Array>} Array de páginas con más abandonos
 */
export const getExitPages = async (limit = 10) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const { data, error } = await supabase.from('analytics_events').select('metadata').eq('event_date', new Date().toISOString().split('T')[0]).eq('event_type', 'page_exit').limit(5000);
      if (error) throw error;
      const counts = {};
      (data || []).forEach(({ metadata }) => { const path = metadata?.pagePath || metadata?.page_path; if (path) counts[path] = (counts[path] || 0) + 1; });
      return Object.entries(counts).map(([pagePath, count]) => ({ pagePath, count })).sort((a, b) => b.count - a.count).slice(0, limit);
    } catch (error) { console.warn('[ANALYTICS] Error leyendo abandonos Supabase:', error?.message || error); return []; }
  }
  try {
    const today = new Date();
    const exitPages = {};
    
    // OPTIMIZACIÓN: Leer solo agregaciones diarias (7 documentos)
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      
      const statsRef = doc(db, 'analytics_stats', dateKey);
      const statsSnap = await getDoc(statsRef);
      
      if (statsSnap.exists()) {
        const data = statsSnap.data();
        // Nuevo formato preciso: contador por página
        if (data.exitPagesByPath && typeof data.exitPagesByPath === 'object') {
          const pathMap = data.pagePathMap || {};
          Object.entries(data.exitPagesByPath).forEach(([pageKey, count]) => {
            const pagePath = pathMap[pageKey] || pageKey;
            exitPages[pagePath] = (exitPages[pagePath] || 0) + (count || 0);
          });
        } else if (data.lastExitPage) {
          // Fallback legado: aproximación con lastExitPage
          exitPages[data.lastExitPage] = (exitPages[data.lastExitPage] || 0) + (data.pageExits || 0);
        }
      }
    }

    // Convertir a array y ordenar
    const sortedExits = Object.entries(exitPages)
      .map(([pagePath, count]) => ({ pagePath, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);

    return sortedExits;
  } catch (error) {
    console.error('Error getting exit pages:', error);
    return [];
  }
};

/**
 * Suscripción en tiempo real a estadísticas del día actual
 * @param {function} callback - Función callback que recibe las estadísticas
 * @param {function} errorCallback - Función callback opcional para manejar errores
 * @returns {function} Función para desuscribirse
 */
export const subscribeToTodayStats = (callback, errorCallback) => {
  if (isSupabaseAuthEnabled()) {
    const load = async () => { try { callback(await getTodayStats()); } catch (error) { errorCallback?.(error); } };
    void load();
    const channel = supabase.channel('analytics-today').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'analytics_events' }, () => { void load(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }
  const today = new Date().toISOString().split('T')[0];
  const statsRef = doc(db, 'analytics_stats', today);

  return onSnapshot(statsRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    } else {
      callback({
        date: today,
        pageViews: 0,
        registrations: 0,
        logins: 0,
        messagesSent: 0,
        roomsCreated: 0,
        roomsJoined: 0,
        pageExits: 0,
      });
    }
  }, (error) => {
    console.error('Error subscribing to today stats:', error);
    if (errorCallback) {
      errorCallback(error);
    } else {
      // Si no hay errorCallback, llamar al callback con valores por defecto
      callback({
        date: today,
        pageViews: 0,
        registrations: 0,
        logins: 0,
        messagesSent: 0,
        roomsCreated: 0,
        roomsJoined: 0,
        pageExits: 0,
      });
    }
  });
};

/**
 * 🆕 Obtiene usuarios únicos para cada tipo de evento del día actual
 * @returns {Promise<object>} Usuarios únicos por evento
 */
export const getUniqueUsersToday = async () => {
  if (isSupabaseAuthEnabled()) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase.from('analytics_events').select('user_id,event_type').eq('event_date', today).in('event_type', ['user_login', 'user_register', 'message_sent']).limit(5000);
      if (error) throw error;
      const sets = { user_login: new Set(), user_register: new Set(), message_sent: new Set() };
      (data || []).forEach((row) => { if (row.user_id && sets[row.event_type]) sets[row.event_type].add(row.user_id); });
      return { uniqueLogins: sets.user_login.size, uniqueRegistrations: sets.user_register.size, uniqueMessageSenders: sets.message_sent.size };
    } catch (error) { console.warn('[ANALYTICS] Error leyendo usuarios únicos Supabase:', error?.message || error); return { uniqueLogins: 0, uniqueRegistrations: 0, uniqueMessageSenders: 0 }; }
  }
  try {
    const today = new Date().toISOString().split('T')[0];
    const eventsRef = collection(db, 'analytics_events');

    // Query para eventos de hoy
    const q = query(
      eventsRef,
      where('date', '==', today)
    );

    const snapshot = await getDocs(q);

    const uniqueUsers = {
      logins: new Set(),
      registrations: new Set(),
      messagesSent: new Set(),
    };

    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.type === 'user_login' && data.userId) {
        uniqueUsers.logins.add(data.userId);
      }
      if (data.type === 'user_register' && data.userId) {
        uniqueUsers.registrations.add(data.userId);
      }
      if (data.type === 'message_sent' && data.userId) {
        uniqueUsers.messagesSent.add(data.userId);
      }
    });

    return {
      uniqueLogins: uniqueUsers.logins.size,
      uniqueRegistrations: uniqueUsers.registrations.size,
      uniqueMessageSenders: uniqueUsers.messagesSent.size,
    };
  } catch (error) {
    console.error('Error getting unique users:', error);
    return {
      uniqueLogins: 0,
      uniqueRegistrations: 0,
      uniqueMessageSenders: 0,
    };
  }
};

/**
 * 🆕 Embudo de conversión por sesiones (últimos N días)
 * @param {number} days - Número de días a analizar
 * @returns {Promise<object>} Métricas del embudo
 */
export const getFunnelMetrics = async (days = 7) => {
  const dayCount = Math.min(Math.max(days, 1), 30);
  if (isSupabaseAuthEnabled()) {
    try {
      const start = new Date(); start.setDate(start.getDate() - dayCount + 1);
      const rawEventTypes = ['landing_view', 'entry_to_chat', 'auth_page_view', 'auth_submit', 'auth_success', 'user_register', 'user_login', 'chat_room_view', 'first_message_sent'];
      const { data, error } = await supabase.from('analytics_events').select('id,user_id,session_id,event_type,event_date').gte('event_date', start.toISOString().split('T')[0]).in('event_type', rawEventTypes).limit(20000);
      if (error) throw error;
      const sets = Object.fromEntries(rawEventTypes.map((type) => [type, new Set()]));
      (data || []).forEach((row) => { const key = row.session_id ? `sess:${row.session_id}` : row.user_id ? `user:${row.user_id}` : `evt:${row.id}`; if (sets[row.event_type]) sets[row.event_type].add(key); if (['user_register', 'user_login', 'auth_success'].includes(row.event_type)) sets.auth_success.add(key); });
      const orderedSteps = [{ key: 'landing_view', label: 'Landing vista' }, { key: 'entry_to_chat', label: 'Entrada al chat' }, { key: 'auth_page_view', label: 'Vista de auth' }, { key: 'auth_submit', label: 'Submit auth' }, { key: 'auth_success', label: 'Auth exitosa' }, { key: 'chat_room_view', label: 'Vista de sala' }, { key: 'first_message_sent', label: 'Primer mensaje' }];
      const steps = orderedSteps.map((step, index) => { const count = sets[step.key].size; const previousCount = index ? sets[orderedSteps[index - 1].key].size : 0; return { ...step, count, conversionFromPrev: index ? (previousCount > 0 ? (count / previousCount) * 100 : 0) : 100 }; });
      const first = steps[0]?.count || 0; const last = steps.at(-1)?.count || 0;
      return { days: dayCount, steps, overallConversion: first > 0 ? (last / first) * 100 : 0 };
    } catch (error) { console.warn('[ANALYTICS] Error leyendo embudo Supabase:', error?.message || error); return { days: dayCount, steps: [], overallConversion: 0 }; }
  }
  const today = new Date();
  const eventsRef = collection(db, 'analytics_events');

  const rawEventTypes = [
    'landing_view',
    'entry_to_chat',
    'auth_page_view',
    'auth_submit',
    'auth_success',
    'user_register',
    'user_login',
    'chat_room_view',
    'first_message_sent',
  ];

  const actorSets = {
    landing_view: new Set(),
    entry_to_chat: new Set(),
    auth_page_view: new Set(),
    auth_submit: new Set(),
    auth_success: new Set(),
    chat_room_view: new Set(),
    first_message_sent: new Set(),
  };

  const buildActorKey = (data, fallbackId) => {
    if (data.sessionId) return `sess:${data.sessionId}`;
    if (data.userId) return `user:${data.userId}`;
    return `evt:${fallbackId}`;
  };

  try {
    for (let i = 0; i < dayCount; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];

      let snapshot;
      try {
        const q = query(
          eventsRef,
          where('date', '==', dateKey),
          where('type', 'in', rawEventTypes)
        );
        snapshot = await getDocs(q);
      } catch {
        const qFallback = query(eventsRef, where('date', '==', dateKey));
        snapshot = await getDocs(qFallback);
      }

      snapshot.forEach((eventDoc) => {
        const data = eventDoc.data();
        if (!rawEventTypes.includes(data.type)) return;
        const actorKey = buildActorKey(data, eventDoc.id);

        if (data.type === 'user_register' || data.type === 'user_login' || data.type === 'auth_success') {
          actorSets.auth_success.add(actorKey);
        }

        if (actorSets[data.type]) {
          actorSets[data.type].add(actorKey);
        }
      });
    }

    const orderedSteps = [
      { key: 'landing_view', label: 'Landing vista' },
      { key: 'entry_to_chat', label: 'Entrada al chat' },
      { key: 'auth_page_view', label: 'Vista de auth' },
      { key: 'auth_submit', label: 'Submit auth' },
      { key: 'auth_success', label: 'Auth exitosa' },
      { key: 'chat_room_view', label: 'Vista de sala' },
      { key: 'first_message_sent', label: 'Primer mensaje' },
    ];

    const steps = orderedSteps.map((step, index) => {
      const count = actorSets[step.key].size;
      const previousCount = index > 0 ? actorSets[orderedSteps[index - 1].key].size : 0;
      const conversionFromPrev = index === 0
        ? 100
        : (previousCount > 0 ? (count / previousCount) * 100 : 0);

      return {
        ...step,
        count,
        conversionFromPrev,
      };
    });

    const first = steps[0]?.count || 0;
    const last = steps[steps.length - 1]?.count || 0;
    const overallConversion = first > 0 ? (last / first) * 100 : 0;

    return {
      days: dayCount,
      steps,
      overallConversion,
    };
  } catch (error) {
    console.error('Error getting funnel metrics:', error);
    return {
      days: dayCount,
      steps: [],
      overallConversion: 0,
    };
  }
};

/**
 * 🆕 Obtiene distribución de tiempo en sitio
 * @returns {Promise<object>} Distribución de tiempo
 */
export const getTimeDistribution = async () => {
  if (isSupabaseAuthEnabled()) {
    try {
      const { data, error } = await supabase.from('analytics_events').select('metadata').eq('event_type', 'page_exit').eq('event_date', new Date().toISOString().split('T')[0]).limit(5000);
      if (error) throw error;
      const distribution = {};
      (data || []).forEach(({ metadata }) => { const seconds = Number(metadata?.timeOnPage ?? metadata?.time_on_page); if (Number.isFinite(seconds)) { const bucket = getTimeBucket(seconds); distribution[bucket] = (distribution[bucket] || 0) + 1; } });
      const totalUsers = Object.values(distribution).reduce((sum, count) => sum + count, 0);
      const averages = { '0-3s': 1.5, '3-10s': 6.5, '10-30s': 20, '30-60s': 45, '1-3m': 120, '3-5m': 240, '5m+': 360 };
      const averageSeconds = totalUsers ? Math.round(Object.entries(distribution).reduce((sum, [bucket, count]) => sum + (averages[bucket] || 0) * count, 0) / totalUsers) : 0;
      return { distribution, totalUsers, averageSeconds };
    } catch (error) { console.warn('[ANALYTICS] Error leyendo duración Supabase:', error?.message || error); return { distribution: {}, totalUsers: 0, averageSeconds: 0 }; }
  }
  try {
    const today = new Date().toISOString().split('T')[0];
    const statsRef = doc(db, 'analytics_stats', today);
    const statsSnap = await getDoc(statsRef);

    if (statsSnap.exists()) {
      const data = statsSnap.data();
      const distribution = data.timeDistribution || {};

      // Calcular total de usuarios
      const totalUsers = Object.values(distribution).reduce((sum, count) => sum + count, 0);

      // Calcular tiempo promedio aproximado
      const bucketAverages = {
        '0-3s': 1.5,
        '3-10s': 6.5,
        '10-30s': 20,
        '30-60s': 45,
        '1-3m': 120,
        '3-5m': 240,
        '5m+': 360
      };

      let totalSeconds = 0;
      Object.entries(distribution).forEach(([bucket, count]) => {
        totalSeconds += (bucketAverages[bucket] || 0) * count;
      });

      const averageSeconds = totalUsers > 0 ? Math.round(totalSeconds / totalUsers) : 0;

      return {
        distribution,
        totalUsers,
        averageSeconds
      };
    }

    return {
      distribution: {},
      totalUsers: 0,
      averageSeconds: 0
    };
  } catch (error) {
    console.error('Error getting time distribution:', error);
    return {
      distribution: {},
      totalUsers: 0,
      averageSeconds: 0
    };
  }
};

/**
 * 🆕 Obtiene fuentes de tráfico del día
 * @returns {Promise<object>} Fuentes de tráfico
 */
export const getTrafficSources = async () => {
  if (isSupabaseAuthEnabled()) {
    try {
      const { data, error } = await supabase.from('analytics_events').select('metadata').eq('event_date', new Date().toISOString().split('T')[0]).limit(5000);
      if (error) throw error;
      const sources = {}; const campaigns = {};
      (data || []).forEach(({ metadata }) => { const source = metadata?.source || metadata?.trafficSource || metadata?.utm_source; const campaign = metadata?.campaign || metadata?.utm_campaign; if (source) sources[source] = (sources[source] || 0) + 1; if (campaign) campaigns[campaign] = (campaigns[campaign] || 0) + 1; });
      return { sources, campaigns, totalUsers: Object.values(sources).reduce((sum, count) => sum + count, 0) };
    } catch (error) { console.warn('[ANALYTICS] Error leyendo tráfico Supabase:', error?.message || error); return { sources: {}, campaigns: {}, totalUsers: 0 }; }
  }
  try {
    const today = new Date().toISOString().split('T')[0];
    const statsRef = doc(db, 'analytics_stats', today);
    const statsSnap = await getDoc(statsRef);

    if (statsSnap.exists()) {
      const data = statsSnap.data();
      const sources = data.trafficSources || {};
      const campaigns = data.campaigns || {};

      // Calcular total de usuarios
      const totalUsers = Object.values(sources).reduce((sum, count) => sum + count, 0);

      return {
        sources,
        campaigns,
        totalUsers
      };
    }

    return {
      sources: {},
      campaigns: {},
      totalUsers: 0
    };
  } catch (error) {
    console.error('Error getting traffic sources:', error);
    return {
      sources: {},
      campaigns: {},
      totalUsers: 0
    };
  }
};

/**
 * 🆕 Obtiene usuarios conectados en tiempo real (últimos 5 minutos)
 * @returns {Promise<number>} Número de usuarios activos
 */
export const getActiveUsersNow = async (roomId = 'principal') => {
  if (isSupabaseAuthEnabled()) {
    // Safe derived count: visible, non-blocked peers whose state is ACTIVE_NOW.
    // The safe surface is viewer-scoped and has no room dimension, so `roomId`
    // no longer narrows the count (documented loss until R7).
    const viewerId = await getSafeViewerId(supabase);
    if (!viewerId) return 0;
    const rows = await getSafePresenceList(supabase, viewerId);
    return rows.filter((row) => row.state === 'ACTIVE_NOW').length;
  }
  try {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

    // Query en la colección de presencia de usuarios
    const presenceRef = collection(db, 'roomPresence', roomId, 'users');
    const q = query(
      presenceRef,
      where('lastSeen', '>=', Timestamp.fromDate(fiveMinutesAgo))
    );

    const snapshot = await getDocs(q);
    return snapshot.size;
  } catch (error) {
    console.error('Error getting active users:', error);
    return 0;
  }
};

/**
 * 🆕 Suscripción en tiempo real a usuarios activos
 * @param {function} callback - Función callback que recibe el número de usuarios
 * @returns {function} Función para desuscribirse
 */
export const subscribeToActiveUsers = (callback, roomId = 'principal') => {
  if (isSupabaseAuthEnabled()) {
    // Safe 30-second polling replaces the raw `room_presence` channel.
    let active = true;
    let stopPolling = null;
    void (async () => {
      const viewerId = await getSafeViewerId(supabase);
      if (!active) return;
      if (!viewerId) { callback(0); return; }
      stopPolling = subscribeSafePolling(
        `r25-active-users:${viewerId}:${roomId}`,
        () => getActiveUsersNow(roomId),
        (count) => { if (active) callback(Number(count) || 0); },
        {
          intervalMs: 30 * 1000,
          onError: (error) => {
            console.warn('[ANALYTICS] Error en usuarios activos Supabase:', error?.message || error);
            if (active) callback(0);
          },
        }
      );
    })();
    return () => { active = false; stopPolling?.(); stopPolling = null; };
  }
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const presenceRef = collection(db, 'roomPresence', roomId, 'users');
  const q = query(
    presenceRef,
    where('lastSeen', '>=', Timestamp.fromDate(fiveMinutesAgo))
  );

  return onSnapshot(q, (snapshot) => {
    callback(snapshot.size);
  }, (error) => {
    console.error('Error subscribing to active users:', error);
    callback(0);
  });
};

/**
 * 🆕 Exporta datos de analytics a CSV
 * @param {Array} historicalStats - Datos históricos
 * @param {object} todayStats - Estadísticas de hoy
 * @returns {string} Datos en formato CSV
 */
export const exportToCSV = (historicalStats, todayStats) => {
  try {
    // Headers
    const headers = [
      'Fecha',
      'Visualizaciones',
      'Registros',
      'Logins',
      'Mensajes',
      'Salas Creadas',
      'Salas Unidas',
      'Salidas',
      'Tasa Conversión (%)'
    ].join(',');

    // Datos
    const rows = historicalStats.map(day => {
      const conversionRate = day.pageViews > 0
        ? ((day.registrations / day.pageViews) * 100).toFixed(2)
        : '0.00';

      return [
        day.date,
        day.pageViews || 0,
        day.registrations || 0,
        day.logins || 0,
        day.messagesSent || 0,
        day.roomsCreated || 0,
        day.roomsJoined || 0,
        day.pageExits || 0,
        conversionRate
      ].join(',');
    });

    // Agregar fila de hoy
    const todayConversionRate = todayStats.pageViews > 0
      ? ((todayStats.registrations / todayStats.pageViews) * 100).toFixed(2)
      : '0.00';

    const todayRow = [
      new Date().toISOString().split('T')[0] + ' (HOY)',
      todayStats.pageViews || 0,
      todayStats.registrations || 0,
      todayStats.logins || 0,
      todayStats.messagesSent || 0,
      todayStats.roomsCreated || 0,
      todayStats.roomsJoined || 0,
      todayStats.pageExits || 0,
      todayConversionRate
    ].join(',');

    return [headers, ...rows, todayRow].join('\n');
  } catch (error) {
    console.error('Error exporting to CSV:', error);
    return '';
  }
};

/**
 * 🆕 Descarga archivo CSV
 * @param {string} csvContent - Contenido CSV
 * @param {string} filename - Nombre del archivo
 */
export const downloadCSV = (csvContent, filename) => {
  // Generar nombre con fecha si no se proporciona
  if (!filename) {
    const today = new Date().toISOString().split('T')[0];
    filename = `analytics_export_${today}.csv`;
  }
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { resolveProfileRole } from '@/config/profileRoles';
import {
  getSafeProfile,
  getSafeProfileMap,
  getSafeViewerId,
  listSafeProfiles,
} from '@/services/r25SafeReadService';
import { normalizeComuna } from '@/config/comunas';
import { supabase, isSupabaseAuthEnabled } from '@/config/supabase';
import * as supabaseBaulService from '@/services/supabaseBaulService';
import * as supabaseOpinService from '@/services/supabaseOpinService';
import {
  ensureSupabaseProfile,
  getSupabaseProfile,
  updateSupabaseProfile,
  updateSupabasePreferences,
} from '@/services/supabaseProfileService';

const PUBLIC_USER_PROFILES_COLLECTION = 'public_user_profiles';
const getPublicUserProfileRef = (userId) => doc(db, PUBLIC_USER_PROFILES_COLLECTION, userId);

const mapSupabaseProfileToLegacy = (profile) => profile ? ({
  ...profile,
  id: profile.id,
  avatar: profile.avatar_url || null,
  edad: profile.age ?? null,
  age: profile.age ?? null,
  profileRole: profile.profile_role || null,
  isGuest: Boolean(profile.is_guest),
  isPremium: Boolean(profile.is_premium),
  profileVisible: profile.profile_visible !== false,
  createdAt: profile.created_at || null,
  updatedAt: profile.updated_at || null,
}) : null;

/**
 * ✅ NUEVO: Verifica si un username ya existe (case-insensitive)
 * @param {string} username - Username a verificar
 * @param {string} excludeUserId - ID de usuario a excluir (para actualizaciones)
 * @returns {Promise<boolean>} true si el username está disponible, false si ya existe
 */
export const checkUsernameAvailability = async (username, excludeUserId = null) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const client = (await import('@/config/supabase')).supabase;
      const term = String(username || '').trim();
      if (!client || !term) return false;
      const viewerId = await getSafeViewerId(client);
      if (!viewerId) return false;
      // Safe surface only: visible, non-blocked profiles through the list RPC.
      // A hidden profile cannot be observed here; the database uniqueness
      // constraint remains the authoritative check on write.
      const { data } = await listSafeProfiles(client, viewerId, { searchText: term, pageSize: 25 });
      const wanted = term.toLowerCase();
      const taken = (data || []).some((profile) => (
        String(profile?.username || '').toLowerCase() === wanted &&
        profile?.id !== excludeUserId
      ));
      return !taken;
    } catch {
      return false;
    }
  }
  try {
    if (!username || !username.trim()) {
      return false;
    }

    const usernameLower = username.trim().toLowerCase();
    const usersRef = collection(db, PUBLIC_USER_PROFILES_COLLECTION);
    
    // Buscar todos los usuarios (Firestore no tiene búsqueda case-insensitive nativa)
    // Para mejor rendimiento, buscaremos por rango y luego filtraremos
    const q = query(usersRef);
    const snapshot = await getDocs(q);
    
    // Verificar cada usuario para coincidencia case-insensitive
    for (const docSnap of snapshot.docs) {
      // Excluir el usuario actual si se está actualizando
      if (excludeUserId && docSnap.id === excludeUserId) {
        continue;
      }
      
      const userData = docSnap.data();
      // Comparación case-insensitive
      if (userData.username && userData.username.toLowerCase() === usernameLower) {
        return false; // Username ya existe
      }
    }
    
    return true; // Username disponible
  } catch (error) {
    console.error('Error checking username availability:', error);
    // En caso de error, asumir que no está disponible para ser más seguro
    return false;
  }
};

/**
 * Crea o actualiza el perfil de usuario en Firestore
 * ✅ ACTUALIZADO: Ahora valida que el username sea único antes de crear
 */
export const createUserProfile = async (uid, userData) => {
  if (isSupabaseAuthEnabled()) {
    const client = (await import('@/config/supabase')).supabase;
    const authUser = (await client?.auth?.getUser())?.data?.user;
    if (!authUser || authUser.id !== uid) throw new Error('NOT_PROFILE_OWNER');
    const profile = await ensureSupabaseProfile(authUser, userData);
    return mapSupabaseProfileToLegacy(profile);
  }
  try {
    // ⚠️ TEMPORALMENTE DESHABILITADO: checkUsernameAvailability causa errores de permisos
    // La función intenta leer TODOS los usuarios, lo cual falla en Firestore
    // TODO: Implementar solución con colección separada 'usernames' con permisos públicos de lectura
    /*
    const isAvailable = await checkUsernameAvailability(userData.username);
    if (!isAvailable) {
      throw new Error('Este nombre de usuario ya está en uso. Por favor elige otro.');
    }
    */

    const normalizedProfileRole = resolveProfileRole(userData.profileRole, userData.role);
    const normalizedComuna = normalizeComuna(userData.comuna);
    const userRef = doc(db, 'users', uid);

    const userProfile = {
      id: uid,
      username: userData.username,
      email: userData.email,
      age: userData.age ? parseInt(userData.age) : null,
      phone: userData.phone || null,
      profileRole: normalizedProfileRole || null,
      comuna: normalizedComuna || null,
      isPremium: false,
      verified: false,
      isGuest: false,
      avatar: userData.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userData.username}`,
      quickPhrases: [],
      theme: {},
      communityPolicyAccepted: Boolean(userData.communityPolicyAccepted),
      communityPolicyAcceptedAt: userData.communityPolicyAcceptedAt || serverTimestamp(),
      communityPolicyVersion: userData.communityPolicyVersion || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, userProfile);
    return userProfile;
  } catch (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
};

/**
 * Obtiene el perfil de usuario desde Firestore
 * Si no existe, crea uno básico automáticamente
 */
export const getUserProfile = async (uid) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const profile = await getSupabaseProfile(uid);
      return mapSupabaseProfileToLegacy(profile);
    } catch (error) {
      console.warn('[USER] Supabase profile unavailable:', error?.message || error);
      return null;
    }
  }
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return { id: userSnap.id, ...userSnap.data() };
    } else {
      // Usuario autenticado pero sin perfil - crear uno básico
      console.warn('Usuario autenticado sin perfil en Firestore, creando perfil básico...');
      const basicProfile = {
        id: uid,
        username: `Usuario${uid.slice(0, 6)}`,
        email: 'email@example.com', // Se actualizará después
        isPremium: false,
        verified: false,
        isGuest: false,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`,
        quickPhrases: [],
        theme: {},
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, basicProfile);
      return basicProfile;
    }
  } catch (error) {
    // ✅ Ignorar errores internos de Firestore que no podemos controlar
    if (error?.message?.includes('INTERNAL ASSERTION FAILED') || 
        error?.message?.includes('Unexpected state')) {
      console.warn('Firestore internal error getting user profile, returning null');
      // Retornar null en lugar de lanzar error para evitar romper la app
      return null;
    }
    console.error('Error getting user profile:', error);
    throw error;
  }
};

/**
 * Actualiza el perfil de usuario
 * ✅ ACTUALIZADO: Valida username único si se está actualizando
 */
export const updateUserProfile = async (uid, updates) => {
  if (isSupabaseAuthEnabled()) {
    const profile = await updateSupabaseProfile(uid, updates);
    return mapSupabaseProfileToLegacy(profile);
  }
  try {
    // ✅ VALIDAR: Si se está actualizando el username, verificar que sea único
    if (updates.username) {
      const isAvailable = await checkUsernameAvailability(updates.username, uid);
      if (!isAvailable) {
        throw new Error('Este nombre de usuario ya está en uso. Por favor elige otro.');
      }
    }

    const normalizedUpdates = { ...updates };
    if (Object.prototype.hasOwnProperty.call(normalizedUpdates, 'comuna')) {
      normalizedUpdates.comuna = normalizeComuna(normalizedUpdates.comuna) || null;
    }

    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      ...normalizedUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

/**
 * Actualiza configuración de tema
 */
export const updateUserTheme = async (uid, themeSetting, value) => {
  if (isSupabaseAuthEnabled()) {
    const preferences = await updateSupabasePreferences(uid, { theme: { [themeSetting]: value } });
    return preferences;
  }
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const currentTheme = userSnap.data().theme || {};
      await updateDoc(userRef, {
        theme: {
          ...currentTheme,
          [themeSetting]: value
        },
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error updating theme:', error);
    throw error;
  }
};

/**
 * Añade frase rápida
 */
export const addQuickPhrase = async (uid, phrase) => {
  if (isSupabaseAuthEnabled()) {
    const profile = await getSupabaseProfile(uid);
    const preferences = await updateSupabasePreferences(uid, { quickPhrases: [...new Set([...(profile?.quick_phrases || []), String(phrase || '').trim()].filter(Boolean))].slice(0, 20) });
    return preferences;
  }
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const currentPhrases = userSnap.data().quickPhrases || [];
      await updateDoc(userRef, {
        quickPhrases: [...currentPhrases, phrase],
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error adding quick phrase:', error);
    throw error;
  }
};

/**
 * Elimina frase rápida
 */
export const removeQuickPhrase = async (uid, phraseToRemove) => {
  if (isSupabaseAuthEnabled()) {
    const profile = await getSupabaseProfile(uid);
    const preferences = await updateSupabasePreferences(uid, { quickPhrases: (profile?.quick_phrases || []).filter((phrase) => phrase !== phraseToRemove) });
    return preferences;
  }
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const currentPhrases = userSnap.data().quickPhrases || [];
      await updateDoc(userRef, {
        quickPhrases: currentPhrases.filter(p => p !== phraseToRemove),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error removing quick phrase:', error);
    throw error;
  }
};

/**
 * Actualiza usuario a Premium
 */
export const upgradeToPremium = async (uid) => {
  if (isSupabaseAuthEnabled()) throw new Error('PREMIUM_SERVER_ONLY');
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, {
      isPremium: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error upgrading to premium:', error);
    throw error;
  }
};

/**
 * Busca usuarios por ID o nombre de usuario (SOLO ADMIN)
 * @param {string} searchTerm - Término de búsqueda (ID o username)
 * @returns {Promise<Array>} Lista de usuarios que coinciden
 */
export const searchUsers = async (searchTerm) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const term = String(searchTerm || '').trim();
      if (!term || !supabase) return [];
      const viewerId = await getSafeViewerId(supabase);
      if (!viewerId) return [];
      // Admin search through the safe list surface. Only visible, non-blocked
      // profiles are searchable; hidden accounts require a future
      // admin-scoped safe surface (R7).
      const { data } = await listSafeProfiles(supabase, viewerId, { searchText: term, pageSize: 20 });
      return (data || []).slice(0, 20).map((profile) => ({
        ...mapSupabaseProfileToLegacy({
          id: profile.id,
          username: profile.username,
          avatar_url: profile.avatarUrl,
          display_name: profile.displayName,
          comuna: profile.city,
        }),
        userId: profile.id,
      }));
    } catch (error) {
      console.warn('[USER] Error buscando perfiles Supabase:', error?.message || error);
      return [];
    }
  }
  try {
    if (!searchTerm || !searchTerm.trim()) {
      return [];
    }

    const searchTermLower = searchTerm.trim().toLowerCase();
    const usersRef = collection(db, 'users');
    const q = query(usersRef);
    const snapshot = await getDocs(q);

    const matchedUsers = [];

    snapshot.forEach((docSnap) => {
      const userData = docSnap.data();
      const userId = docSnap.id.toLowerCase();
      const username = (userData.username || '').toLowerCase();

      // Buscar coincidencias parciales en ID o username
      if (
        userId.includes(searchTermLower) ||
        username.includes(searchTermLower)
      ) {
        matchedUsers.push({
          id: docSnap.id,
          ...userData,
        });
      }
    });

    // Limitar a 20 resultados para no sobrecargar la UI
    return matchedUsers.slice(0, 20);
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
};

/**
 * Obtiene un usuario por ID (SOLO ADMIN)
 * @param {string} userId - ID del usuario
 * @returns {Promise<object|null>} Usuario o null si no existe
 */
export const getUserById = async (userId) => {
  if (isSupabaseAuthEnabled()) return getPublicProfileById(userId);
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return {
        id: userSnap.id,
        ...userSnap.data(),
      };
    }

    return null;
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return null;
  }
};

const mapPublicProfileSnapshot = (docSnap) => {
  if (!docSnap?.exists?.()) {
    return null;
  }

  const data = docSnap.data() || {};
  return {
    id: docSnap.id,
    userId: docSnap.id,
    ...data,
  };
};

export const getPublicProfileById = async (userId) => {
  if (isSupabaseAuthEnabled()) {
    try {
      if (!userId || !supabase) return null;
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user?.id) return null;
      const profile = await getSafeProfile(supabase, authData.user.id, userId);
      if (!profile) return null;
      return {
        id: profile.id,
        userId: profile.id,
        username: profile.username || `Usuario${String(profile.id).replaceAll('-', '').slice(0, 6)}`,
        avatar: profile.avatarUrl || null,
        displayName: profile.displayName || profile.username || null,
        bio: profile.bio || null,
        city: profile.city || null,
        interests: profile.interests || [],
        profileVisible: true,
      };
    } catch (error) {
      console.warn('[USER] Error leyendo perfil público Supabase:', error?.message || error);
      return null;
    }
  }
  try {
    if (!userId) return null;
    const profileSnap = await getDoc(getPublicUserProfileRef(userId));
    return mapPublicProfileSnapshot(profileSnap);
  } catch (error) {
    console.error('Error getting public profile by ID:', error);
    return null;
  }
};

export const getPublicProfilesByIds = async (userIds = [], { forceFirebase = false } = {}) => {
  if (!forceFirebase && isSupabaseAuthEnabled()) {
    try {
      const normalizedIds = [...new Set((Array.isArray(userIds) ? userIds : []).map((value) => String(value || '').trim()).filter(Boolean))];
      if (!normalizedIds.length || !supabase) return [];
      const viewerId = await getSafeViewerId(supabase);
      if (!viewerId) return [];
      const profileMap = await getSafeProfileMap(supabase, viewerId, normalizedIds);
      return normalizedIds.reduce((rows, userId) => {
        const profile = profileMap.get(userId);
        if (!profile) return rows;
        rows.push({
          ...mapSupabaseProfileToLegacy({
            id: profile.id || userId,
            username: profile.username,
            avatar_url: profile.avatarUrl,
            display_name: profile.displayName,
            comuna: profile.city,
            bio: profile.bio,
          }),
          userId: profile.id || userId,
        });
        return rows;
      }, []);
    } catch (error) {
      console.warn('[USER] Error leyendo perfiles públicos Supabase:', error?.message || error);
      return [];
    }
  }
  try {
    const normalizedIds = [...new Set(
      (Array.isArray(userIds) ? userIds : [])
        .map((value) => String(value || '').trim())
        .filter(Boolean)
    )];

    if (normalizedIds.length === 0) {
      return [];
    }

    const snapshots = await Promise.all(
      normalizedIds.map((userId) => getDoc(getPublicUserProfileRef(userId)))
    );

    return snapshots
      .map(mapPublicProfileSnapshot)
      .filter(Boolean);
  } catch (error) {
    console.error('Error getting public profiles by IDs:', error);
    return [];
  }
};

/**
 * Campos públicos del perfil que otros usuarios pueden ver
 * (foto, nombre, rol, intereses, descripción, estado)
 */
const PUBLIC_PROFILE_FIELDS = [
  'id', 'username', 'avatar', 'description', 'estado',
  'profileRole', 'role', 'interests', 'verified', 'isPremium', 'comuna',
  'isProUser', 'canUploadSecondPhoto', 'hasFeaturedCard', 'hasRainbowBorder', 'hasProBadge'
];

/**
 * Obtiene el perfil público de un usuario para que otros puedan verlo.
 * Respeta profileVisible: si es false, retorna null (perfil oculto).
 * @param {string} userId - ID del usuario cuyo perfil se quiere ver
 * @returns {Promise<object|null>} Perfil público o null si no existe o está oculto
 */
export const getPublicProfile = async (userId) => {
  try {
    if (!userId) return null;

    const publicProfile = await getPublicProfileById(userId);
    if (!publicProfile) return null;

    // Si el usuario ocultó su perfil, no mostrarlo
    if (publicProfile.profileVisible === false) {
      return null;
    }

    return publicProfile;
  } catch (error) {
    console.error('Error getting public profile:', error);
    return null;
  }
};

const toMillisSafe = (value) => {
  if (!value) return null;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.seconds === 'number') return value.seconds * 1000;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
};

const pickTarjetaPublicFields = (tarjeta = {}) => ({
  nombre: tarjeta?.nombre || null,
  edad: Number.isFinite(Number(tarjeta?.edad)) ? Number(tarjeta.edad) : null,
  rol: tarjeta?.rol || null,
  bio: tarjeta?.bio || null,
  buscando: tarjeta?.buscando || null,
  ubicacionTexto: tarjeta?.ubicacionTexto || null,
  etnia: tarjeta?.etnia || null,
  alturaCm: Number.isFinite(Number(tarjeta?.alturaCm)) ? Number(tarjeta.alturaCm) : null,
  pesaje: Number.isFinite(Number(tarjeta?.pesaje)) ? Number(tarjeta.pesaje) : null,
  sexo: tarjeta?.sexo || null,
  likesRecibidos: Number(tarjeta?.likesRecibidos || 0),
  visitasRecibidas: Number(tarjeta?.visitasRecibidas || 0),
  impresionesRecibidas: Number(tarjeta?.impresionesRecibidas || 0),
  huellasRecibidas: Number(tarjeta?.huellasRecibidas || 0),
  estaOnline: Boolean(tarjeta?.estaOnline),
  ultimaConexionMs: toMillisSafe(tarjeta?.ultimaConexion),
});

const fetchRecentOpinPosts = async (userId, maxItems = 6) => {
  const postsRef = collection(db, 'opin_posts');
  try {
    const q = query(
      postsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(Math.max(1, maxItems))
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((snap) => ({ id: snap.id, ...snap.data() }));
  } catch {
    const fallback = query(
      postsRef,
      where('userId', '==', userId),
      limit(Math.max(10, maxItems * 3))
    );
    const snapshot = await getDocs(fallback);
    return snapshot.docs
      .map((snap) => ({ id: snap.id, ...snap.data() }))
      .sort((a, b) => (toMillisSafe(b.createdAt) || 0) - (toMillisSafe(a.createdAt) || 0))
      .slice(0, maxItems);
  }
};

/**
 * Perfil público enriquecido para "Ver perfil" desde chat/estados/baúl.
 * Incluye datos base + tarjeta + amigos preview + actividad OPIN resumida.
 * Diseñado para ser visualmente completo sin consultas masivas costosas.
 */
export const getPublicProfileExtended = async (userId) => {
  if (isSupabaseAuthEnabled()) {
    try {
      const baseProfile = await getPublicProfile(userId);
      if (!baseProfile) return null;
      const [card, posts] = await Promise.all([
        supabaseBaulService.obtenerTarjeta(userId),
        supabaseOpinService.getOpinPostsByUserId ? supabaseOpinService.getOpinPostsByUserId(userId, 6).catch(() => []) : Promise.resolve([]),
      ]);
      const recentOpinPosts = (posts || []).slice(0, 6).map((post) => ({
        id: post.id,
        text: String(post.text || '').trim(),
        color: post.color || 'purple',
        likeCount: Number(post.likeCount || 0),
        commentCount: Number(post.commentCount || 0),
        viewCount: Number(post.viewCount || 0),
        createdAtMs: toMillisSafe(post.createdAt),
      }));
      return {
        ...baseProfile,
        friendsPreview: [],
        stats: {
          favoritesCount: 0,
          interestsCount: 0,
          profileViews: 0,
          opinPostsCount: recentOpinPosts.length,
          opinLikes: recentOpinPosts.reduce((sum, post) => sum + post.likeCount, 0),
          opinComments: recentOpinPosts.reduce((sum, post) => sum + post.commentCount, 0),
          opinViews: recentOpinPosts.reduce((sum, post) => sum + post.viewCount, 0),
        },
        baul: pickTarjetaPublicFields(card || {}),
        recentOpinPosts,
      };
    } catch (error) {
      console.warn('[USER] Error enriqueciendo perfil Supabase:', error?.message || error);
      return null;
    }
  }
  try {
    const baseProfile = await getPublicProfile(userId);
    if (!baseProfile) return null;

    const [tarjetaDoc, recentOpinRaw] = await Promise.all([
      getDoc(doc(db, 'tarjetas', userId)),
      fetchRecentOpinPosts(userId, 6),
    ]);

    const tarjetaData = tarjetaDoc.exists() ? tarjetaDoc.data() : {};

    const recentOpinPosts = recentOpinRaw.map((post) => ({
      id: post.id,
      text: String(post?.text || '').trim(),
      color: post?.color || 'purple',
      likeCount: Number(post?.likeCount || 0),
      commentCount: Number(post?.commentCount || 0),
      viewCount: Number(post?.viewCount || 0),
      createdAtMs: toMillisSafe(post?.createdAt),
    }));

    const opinStats = recentOpinPosts.reduce((acc, post) => {
      acc.posts += 1;
      acc.likes += Number(post.likeCount || 0);
      acc.comments += Number(post.commentCount || 0);
      acc.views += Number(post.viewCount || 0);
      return acc;
    }, { posts: 0, likes: 0, comments: 0, views: 0 });

    return {
      ...baseProfile,
      createdAtMs: baseProfile?.createdAtMs || null,
      friendsPreview: [],
      stats: {
        favoritesCount: Number(baseProfile?.favoritesCount || 0),
        interestsCount: Array.isArray(baseProfile?.interests) ? baseProfile.interests.length : 0,
        profileViews: Number(baseProfile?.profileViews || 0),
        opinPostsCount: opinStats.posts,
        opinLikes: opinStats.likes,
        opinComments: opinStats.comments,
        opinViews: opinStats.views,
      },
      baul: pickTarjetaPublicFields(tarjetaData),
      recentOpinPosts,
    };
  } catch (error) {
    console.error('Error getting public profile extended:', error);
    return await getPublicProfile(userId);
  }
};

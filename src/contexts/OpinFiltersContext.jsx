import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

/**
 * OpinFiltersContext - fuente unica de verdad para los filtros de OPIN.
 *
 * El navbar principal (Header) y OpinFeedPage consumen el MISMO estado.
 * No se duplica estado ni handlers: el feed es el dueno de los datos
 * derivados (posts, contadores) y los publica aqui para que el navbar
 * los pinte. El navbar solo dispara cambios y acciones reales del feed.
 */

const OpinFiltersContext = createContext(null);

export const OPIN_VIEW_FILTERS = [
  { id: 'all', label: 'Para ti' },
  { id: 'recent', label: 'Más recientes' },
  { id: 'new_activity', label: 'Actividad nueva' },
  { id: 'followed', label: 'Seguidos' },
  { id: 'mine', label: 'Mis intenciones' },
];

export const OPIN_CATEGORY_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'none', label: 'Sin categoría' },
  { id: 'crush', label: 'Busco conocer' },
  { id: 'conversar', label: 'Conversar' },
  { id: 'encuentro', label: 'Encuentro' },
  { id: 'evento', label: 'Evento' },
  { id: 'comunidad', label: 'Comunidad' },
  { id: 'pregunta', label: 'Pregunta' },
  { id: 'relacion', label: 'Relación' },
  { id: 'casual', label: 'Casual' },
  { id: 'amistad', label: 'Amistad' },
];

export function OpinFiltersProvider({ children }) {
  const [activeFilter, setActiveFilterState] = useState('all');
  const [selectedTypeFilter, setSelectedTypeFilterState] = useState('all');

  // Meta que publica el feed (dueno real de los datos derivados).
  const [viewCounts, setViewCounts] = useState({});
  const [noteCount, setNoteCount] = useState(0);
  const [canUseMineFilter, setCanUseMineFilter] = useState(false);
  const [canOpenIntent, setCanOpenIntent] = useState(false);
  const [intentCtaLabel, setIntentCtaLabel] = useState('Abrir intención');

  // Handlers reales del feed: viven en refs para no re-renderizar
  // ni duplicar estado cada vez que el feed vuelve a renderizar.
  const viewChangeHandlerRef = useRef(null);
  const openIntentHandlerRef = useRef(null);

  const registerViewChangeHandler = useCallback((handler) => {
    viewChangeHandlerRef.current = handler;
    return () => { viewChangeHandlerRef.current = null; };
  }, []);

  const registerOpenIntentHandler = useCallback((handler) => {
    openIntentHandlerRef.current = handler;
    return () => { openIntentHandlerRef.current = null; };
  }, []);

  const setActiveFilter = useCallback((nextFilter) => {
    setActiveFilterState(nextFilter);
    if (viewChangeHandlerRef.current) {
      viewChangeHandlerRef.current(nextFilter);
    }
  }, []);

  const setSelectedTypeFilter = useCallback((nextFilter) => {
    setSelectedTypeFilterState(nextFilter);
  }, []);

  const openIntent = useCallback(() => {
    if (openIntentHandlerRef.current) {
      openIntentHandlerRef.current();
    }
  }, []);

  const publishMeta = useCallback((meta) => {
    if (!meta) return;
    if (meta.viewCounts) setViewCounts(meta.viewCounts);
    if (typeof meta.noteCount === 'number') setNoteCount(meta.noteCount);
    if (typeof meta.canUseMineFilter === 'boolean') setCanUseMineFilter(meta.canUseMineFilter);
    if (typeof meta.canOpenIntent === 'boolean') setCanOpenIntent(meta.canOpenIntent);
    if (typeof meta.intentCtaLabel === 'string') setIntentCtaLabel(meta.intentCtaLabel);
  }, []);

  const value = useMemo(() => ({
    activeFilter,
    setActiveFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    viewCounts,
    noteCount,
    canUseMineFilter,
    canOpenIntent,
    intentCtaLabel,
    openIntent,
    publishMeta,
    registerViewChangeHandler,
    registerOpenIntentHandler,
  }), [
    activeFilter,
    setActiveFilter,
    selectedTypeFilter,
    setSelectedTypeFilter,
    viewCounts,
    noteCount,
    canUseMineFilter,
    canOpenIntent,
    intentCtaLabel,
    openIntent,
    publishMeta,
    registerViewChangeHandler,
    registerOpenIntentHandler,
  ]);

  return (
    <OpinFiltersContext.Provider value={value}>
      {children}
    </OpinFiltersContext.Provider>
  );
}

export function useOpinFilters() {
  const context = useContext(OpinFiltersContext);
  if (!context) {
    throw new Error('useOpinFilters debe usarse dentro de OpinFiltersProvider');
  }
  return context;
}

export function useOpinFiltersOptional() {
  return useContext(OpinFiltersContext);
}

export default OpinFiltersContext;

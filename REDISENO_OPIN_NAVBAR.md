# Rediseño estructural del navbar de OPIN — bitácora

Fecha: 2026-10-08
Alcance: rediseño estructural de los controles de OPIN (navbar contextual). Sin tocar consultas, paginación, backend, auth, comportamiento del feed, datos ni estados funcionales.

---

## 1. Resumen

Se movieron los controles de filtrado de OPIN (Vista y Categorías) desde el bloque grande que ocupaba media pantalla debajo del navbar hacia el navbar principal de Chactivo, con una única fuente de verdad (`OpinFiltersContext`) compartida entre `Header` y `OpinFeedPage`.

Resultado:
- Desktop: izquierda = logo + Chat + OPIN; centro = desplegables Vista y Categorías; derecha = Abrir intención + tema + notificaciones + avatar.
- Móvil: navbar compacto + botón "Filtros" que abre un panel; sin segunda barra permanente.
- Ya no existe el bloque "Tablón de intención" con descripción, contadores, filas de chips y texto explicativo.

---

## 2. Archivos tocados

| Archivo | Tipo | Cambio |
| --- | --- | --- |
| `src/contexts/OpinFiltersContext.jsx` | nuevo | Fuente única de verdad de los filtros de OPIN |
| `src/components/opin/OpinNavbarControls.jsx` | nuevo | Desplegables Vista/Categorías (desktop), botón Filtros + panel (móvil), botón Abrir intención |
| `src/components/layout/Header.jsx` | modificado | Monta los controles OPIN en el centro y el CTA a la derecha (render contextual vía provider) |
| `src/App.jsx` | modificado | `OpinLayout` envuelve su contenido con `OpinFiltersProvider` |
| `src/pages/OpinFeedPage.jsx` | modificado | Consume el contexto, publica contadores, registra handlers, elimina el chrome redundante |
| `tests/avatar-and-media-contract.test.js` | modificado | Re-ancla dos aserciones al nuevo origen (contexto + `viewCounts`) |

---

## 3. Cómo se evita duplicar estado

- `activeFilter` y `selectedTypeFilter` ya NO existen como `useState` en `OpinFeedPage`. Se eliminaron esas dos líneas y ahora llegan desde `useOpinFilters()`.
- `Header` no tiene estado de filtros: `OpinNavbarControls` lee/escribe el mismo contexto.
- Los handlers reales del feed se registran por ref (no por estado), de modo que no hay re-render extra ni copia de handlers:
  - `registerViewChangeHandler(handleFilterChange)` → el tracking `opin_filter_change` sigue emitiéndose exactamente como antes.
  - `registerOpenIntentHandler(handleCreatePost)` → el botón "Abrir intención" del navbar ejecuta el handler real del feed (valida sesión, intención activa y `canCreate`).
- Los contadores (`viewCounts`) los calcula el feed y se publican por `publishMeta`; el navbar solo los pinta.
- Fuente única de datos core: `buildPostMap` del repo. Ver call sites abajo.

---

## 4. Diffs exactos

### 4.1 `src/components/layout/Header.jsx`

```diff
@@ -21,6 +21,7 @@ import { motion, AnimatePresence } from 'framer-motion';
 import { ENABLE_BAUL } from '@/config/featureFlags';
 import { isSupabaseAuthEnabled } from '@/config/supabase';
 import { ChactivoLogo } from '@/components/brand/ChactivoLogo';
+import OpinNavbarControls, { OpinIntentButton } from '@/components/opin/OpinNavbarControls';
 
 const Header = () => {
   const logoSources = ["/transparente_logo.png"];
@@ -203,8 +204,10 @@ const Header = () => {
             </nav>
           )}
         </div>
+        <OpinNavbarControls />
 
         <div className="flex items-center gap-2 sm:gap-4">
+          <OpinIntentButton />
           {/* ✅ Navbar dinámica - Mostrar para TODOS los usuarios (invitados + registrados) */}
           {user && (
             <>
```

### 4.2 `src/App.jsx`

```diff
@@ -12,6 +12,7 @@ import LandingLayout from '@/components/layout/LandingLayout';
 import { AuthProvider, useAuth } from '@/contexts/AuthContext';
 import { ThemeProvider } from '@/contexts/ThemeContext';
 import { PrivateChatProvider } from '@/contexts/PrivateChatContext';
+import { OpinFiltersProvider } from '@/contexts/OpinFiltersContext';
 import GlobalPrivateChatWindow from '@/components/chat/GlobalPrivateChatWindow';
 import RewardReceivedModal from '@/components/rewards/RewardReceivedModal';
 import PWASplashScreen from '@/components/pwa/PWASplashScreen';
@@ -153,20 +154,22 @@ function OpinLayout({ children }) {
   const { user } = useAuth();
 
   return (
-    <div className="flex flex-col min-h-screen">
-      <style>{`
-        :root {
-          ${user?.theme?.colors || ''}
-        }
-        body {
-          ${user?.theme?.font ? `font-family: ${user.theme.font};` : ''}
-        }
-      `}</style>
-      <Header />
-      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
-      <Footer />
-      <ChatBottomNav />
-    </div>
+    <OpinFiltersProvider>
+      <div className="flex flex-col min-h-screen">
+        <style>{`
+          :root {
+            ${user?.theme?.colors || ''}
+          }
+          body {
+            ${user?.theme?.font ? `font-family: ${user.theme.font};` : ''}
+          }
+        `}</style>
+        <Header />
+        <main className="flex-1 pb-16 lg:pb-0">{children}</main>
+        <Footer />
+        <ChatBottomNav />
+      </div>
+    </OpinFiltersProvider>
   );
 }
```

### 4.3 `tests/avatar-and-media-contract.test.js`

```diff
@@ -16,6 +16,7 @@ const functions = read('../functions/index.js');
   const supabaseMedia = read('../src/services/supabaseMediaService.js');
 const opinService = read('../src/services/opinService.js');
 const opinPage = read('../src/pages/OpinFeedPage.jsx');
+const opinViews = read('../src/contexts/OpinFiltersContext.jsx');
 const chatPage = read('../src/pages/ChatPage.jsx');
   const chatMessages = read('../src/components/chat/ChatMessages.jsx');
   const publicProfile = read('../src/components/profile/PublicProfileView.jsx');
@@ -107,8 +108,8 @@ const publicChatPath = 'chat_media/rooms/uid123/principal/message123/asset123.jp
   it('expone el orden cronológico de OPIN y no limita la vista pública a 24 tarjetas', () => {
     expect(opinService).toContain('const OPIN_FEED_DEFAULT_LIMIT = 36;');
     expect(opinPage).toContain('const OPIN_FEED_LIMIT = 500;');
-    expect(opinPage).toContain("{ id: 'recent', label: 'Más recientes', count: posts.length }");
-    expect(opinPage).toContain('Orden actual: publicaciones más recientes primero.');
+    expect(opinViews).toContain("{ id: 'recent', label: 'Más recientes' }");
+    expect(opinPage).toContain('recent: posts.length,');
     expect(opinService).toContain("orderBy('createdAt', 'desc')");
   });
```

### 4.4 `src/pages/OpinFeedPage.jsx` (resumen; diff completo = 43 inserciones / 151 borrados)

```diff
@@ -1,3 +1,2 @@
-import { HugeiconsIcon } from '@hugeicons/react';
 /**
  * OpinFeedPage - OPIN con señales de retorno
@@ -7,6 +6,7 @@
-import { Plus, Sparkles, RefreshCw, Eye, UserPlus, ArrowLeft, MessageCircle, PencilLine, PauseCircle, Clock3 } from 'lucide-react';
+import { Plus, Sparkles, Eye, UserPlus, MessageCircle, PencilLine, PauseCircle, Clock3 } from 'lucide-react';
 import { useAuth } from '@/contexts/AuthContext';
+import { useOpinFilters } from '@/contexts/OpinFiltersContext';
@@ -33,31 +33,4 @@
-import { EarthIcon, CrownIcon, ..., FlashIcon } from '@hugeicons/core-free-icons';
-
-const CATEGORY_FILTERS = [ 11 entradas con iconos/activeClass ];
@@ -191,6 +164,11 @@
-  const [activeFilter, setActiveFilter] = useState('all');
-  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');
+  const {
+    activeFilter,
+    selectedTypeFilter,
+    publishMeta,
+    registerViewChangeHandler,
+    registerOpenIntentHandler,
+  } = useOpinFilters();
@@ -751,8 +729,12 @@
-  const handleFilterChange = (nextFilter) => {
-    setActiveFilter(nextFilter);
+  const handleFilterChange = useCallback((nextFilter) => {
     track('opin_filter_change', { filter: nextFilter }, { user }).catch(() => {});
-  };
+  }, [user]);
+
+  useEffect(() => registerViewChangeHandler(handleFilterChange), [registerViewChangeHandler, handleFilterChange]);
+  useEffect(() => registerOpenIntentHandler(handleCreatePost), [registerOpenIntentHandler, handleCreatePost]);
@@ -809,11 +791,12 @@
-  const filters = [ 5 chips con count ];
+  const viewCounts = useMemo(() => ({
+    all: posts.length,
+    recent: posts.length,
+    new_activity: newActivityPosts.length,
+    followed: followedPosts.length,
+    mine: ownPosts.length,
+  }), [posts.length, newActivityPosts.length, followedPosts.length, ownPosts.length]);
@@ -848,4 +831,22 @@
+  useEffect(() => {
+    publishMeta({
+      viewCounts,
+      noteCount: filteredPosts.length,
+      canUseMineFilter: Boolean(currentUserId),
+      canOpenIntent: !isReadOnlyMode,
+      intentCtaLabel: myActiveIntent ? 'Editar intención' : 'Abrir intención',
+    });
+  }, [publishMeta, viewCounts, filteredPosts.length, currentUserId, isReadOnlyMode, myActiveIntent]);
@@ -891,5 +892,5 @@
-          description: 'Esta vista muestra hasta 36 intenciones dentro de la ventana activa de 60 días.',
+          description: 'Esta vista muestra el historial completo de intenciones, de la más reciente a la más antigua.',
@@ -918,113 +919,4 @@
     <div className="cv-page cv-shell flex flex-col">
-      <div className="cv-header sticky top-0 z-20 border-b ...">
-        ...botón Volver + marca "Tablón de intención"/"OPIN" + badge "Solo lectura" + Refresh + Abrir intención...
-        ...descripción "Publica lo que buscas ahora..."...
-        ...contador "N notas en esta vista · Sin actividad simulada"...
-        ...fila de chips Vista (filters.map)...
-        ...fila de chips Categorías (CATEGORY_FILTERS.map)...
-        ...texto "Orden actual: publicaciones más recientes primero."...
-      </div>
```

Lo conservado (intacto): banner "Estás mirando OPIN / Registrarse", tarjeta de intención activa, "Interesados recientes", "Oportunidades ahora", "Desde tu última visita", rejilla del feed, FAB móvil, modal de comentarios y banner de CTA de intención.

---

## 5. Confirmaciones

- **Desktop = 4 vistas + 11 categorías en navbar**: los desplegables "Vista" y "Categorías" se renderizan en el centro del `Header`, entre el bloque izquierdo (logo + Chat + OPIN) y el derecho (Abrir intención + tema + notificaciones + avatar). Sin control de ordenamiento adicional: "Más recientes" vive dentro de Vista.
- **Mobile intacto (navbar compacto)**: la versión de escritorio usa `hidden md:flex`; en móvil solo aparece el botón "Filtros" (`md:hidden`) que abre un panel con Vista + Categorías. No hay segunda barra permanente. El FAB móvil y el botón "Abrir intención" del feed siguen igual.
- **Input intacto**: no se tocó ningún `input`, formulario, composer ni `ChatInput`.
- **SignatureBorder intacto**: no se tocó ese componente ni ninguna línea azul/dorada.
- **"Mis intenciones" sigue funcionando**: el filtro `mine` sigue existiendo (solo para usuarios con sesión, vía `canUseMineFilter`), y `activeOwnPosts`, `pausedOwnPosts`, `closedOwnPosts`, `historicalOwnPosts` y el bloque "Actividad" de mis intenciones quedaron intactos (están fuera del rango eliminado). Verificado por búsqueda: `activeOwnPosts`/`pausedOwnPosts`/`closedOwnPosts` siguen usándose en las líneas ~1203-1216 del archivo resultante.
- **Sin duplicar estado**: ver sección 3.
- **Render contextual**: los controles de OPIN solo aparecen en `/opin`. `OpinFiltersProvider` se monta únicamente en `OpinLayout` (ruta `/opin`); en el resto de rutas `OpinNavbarControls` y `OpinIntentButton` devuelven `null` (`useOpinFiltersOptional() === null`). No se filtran al chat, baúl ni `/opin/new`.
- **Copy obsoleto corregido**: se confirmó que ya no existe ventana de 60 días ni límite de 36. `src/services/opinService.js:109` define `OPIN_FEED_MAX_LIMIT = 500` y la paginación es por cursor sobre `createdAt desc` sin caducidad (`opinService.js:469-481`). El texto de estado vacío se actualizó en consecuencia.

---

## 6. Verificación ejecutada

| Prueba | Resultado |
| --- | --- |
| Parseo sintáctico (`@babel/parser`, JSX) de los 6 archivos | OK |
| Búsqueda de símbolos huérfanos (`HugeiconsIcon`, `CATEGORY_FILTERS`, `ArrowLeft`, `RefreshCw`, `setActiveFilter`, `setSelectedTypeFilter`) | 0 referencias rotas |
| Referencias a `OpinFiltersContext` en todo `src` | 5 usos coherentes (App, Header, OpinNavbarControls, OpinFeedPage) |
| Round-trip del test editado (reconstruido desde backup + patch = hash idéntico) | OK |
| `vitest run` | **NO ejecutable en este entorno** (`spawn EPERM` del sandbox) |
| `vite build` | **NO ejecutable en este entorno** (`spawn EPERM` del sandbox) |

Los finales de línea se preservaron: `Header.jsx`, `OpinFeedPage.jsx`, `OpinNavbarControls.jsx` y el test quedaron en LF; `App.jsx` y `OpinFiltersContext.jsx` en CRLF (como sus originales).

---

## 7. Backups

En `_bak/` (raíz del repo) hay copia byte a byte de la versión previa a mis ediciones:
- `_bak/Header.jsx`
- `_bak/App.jsx`
- `_bak/OpinFeedPage.jsx`
- `_bak/avatar-and-media-contract.test.js`

Revertir = copiar esos archivos sobre sus rutas originales.

---

## 8. Pendiente / a revisar por ti

1. **Ejecutar de verdad `npm test` y `npm run build`** (aquí el sandbox bloquea `spawn`). Es la única validación que falta.
2. **Revisar en navegador** que el navbar no se apriete en anchos intermedios (`md`–`lg`) con los dos desplegables + CTA + iconos; si se ve justo, la solución mínima es ocultar el prefijo "Vista:"/"Categorías:" por debajo de `lg`, pero no lo apliqué para no exceder el alcance.
3. **Confirmar el `padding-top`**: `OpinLayout` sigue sin `pt-16 sm:pt-20` (como estaba). Al eliminar la barra sticky del feed, verifica que el primer bloque del feed no quede tapado por el navbar en tu viewport.
4. **Decidir si se retiran** los helpers temporales de diagnóstico que quedaron en la raíz: `_chk.cjs`, `_enc.cjs`, `_eol.cjs`, `_eolset.cjs`, `_find.cjs`, `_g2.cjs`, `_hash.cjs`, `_patch.cjs`, `_read.cjs`, `_w.cjs`. No se borraron por si necesitas re-ejecutar las verificaciones.
5. **Otros rastros del feed en el navbar** que quedaron fuera a propósito (no formaban parte del chrome eliminado): el botón "Actualizar" (refresh) solo existía en la barra eliminada y no tiene equivalente en el navbar.

---

## 9. Inventario de archivos nuevos (contenido completo)

### `src/contexts/OpinFiltersContext.jsx`

Exporta `OpinFiltersProvider`, `useOpinFilters()`, `useOpinFiltersOptional()`, `OPIN_VIEW_FILTERS` y `OPIN_CATEGORY_FILTERS`. Mantiene `activeFilter`, `selectedTypeFilter`, `viewCounts`, `noteCount`, `canUseMineFilter`, `canOpenIntent`, `intentCtaLabel`; y expone `setActiveFilter`, `setSelectedTypeFilter`, `openIntent`, `publishMeta`, `registerViewChangeHandler`, `registerOpenIntentHandler`. Los handlers viven en `useRef` para no forzar renders ni duplicar estado.

### `src/components/opin/OpinNavbarControls.jsx`

- `useOpinNavbarState()`: lee el contexto opcional; si no hay provider devuelve `null`.
- `OpinNavbarControls` (default): dos `DropdownMenu` en desktop (`hidden md:flex`) y botón "Filtros" + `Dialog` en móvil (`md:hidden`).
- `OpinIntentButton` (named): botón "Abrir intención"/"Editar intención" que llama `openIntent()`; devuelve `null` fuera de `/opin` o en modo solo lectura.

---

## 10. Nota de entorno (importante si retomas esto)

En esta sesión el sandbox bloqueó varias herramientas:
- `apply_patch`, `node_repl`/`cua_repl` y `exec_command` con PowerShell no funcionan.
- La única vía viva fue `exec_command` con `shell: "cmd" + tty: true`.
- `spawn` de binarios está prohibido (`EPERM`), así que no se puede correr/parchear con herramientas que lancen procesos (`vitest`, `vite build`, `esbuild`).
- Escribí los archivos nuevos con un escritor por stdin y edité por rangos de línea preservando los finales de línea originales de cada archivo.
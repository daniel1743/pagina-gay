# R2.5 Stage B — Preflight de parche visual mínimo y autenticación en Preview

- Tarea: `R2_5_STAGE_B_V2_MINIMAL_VISUAL_PATCH_AND_AUTH_PREVIEW_PREFLIGHT`
- Modo: `READ_ONLY_PREFLIGHT`
- Propietario: Daniel
- Fecha: 2026-10-24
- Checkpoint autoritativo: `8796d7fb0d1ef1d81394435de2c12fe566a9c301` (`integrar-cambios`)
- Preview de referencia: `dpl_EBkJ2gNeDYdVzP9LTy3Ko2hp32oZ`
- Proyecto Supabase: `uvggszuvxdrdbaaedqyr`

**Nada se ha editado, confirmado, desplegado, mutado ni firmado en esta ejecución.** El único
archivo creado es este informe (no rastreado, fuera del baseline de release). El diff propuesto
está escrito aquí y **no aplicado**.

Estado de verificación de los archivos analizados: `git status` y `git diff HEAD` sobre
`src/components/seo/`, `src/index.css`, `tailwind.config.js`, `src/config/supabase.js`,
`src/contexts/AuthContext.jsx`, `src/services/opinService.js`, `src/services/r25SafeReadService.js`
devuelven **vacío**. El diagnóstico corresponde exactamente al commit congelado.

---

## 1. A — Diagnóstico exacto del H1 invisible

### 1.1 Causa raíz

No es un problema de especificidad CSS. Es una **colisión de valores** entre el sistema visual V2
y las utilidades heredadas del tema oscuro:

`tailwind.config.js` remapea la escala neutra para que las clases legacy oscuras produzcan
superficies claras:

```js
const neutralText = { 50..500: C.inkSubtle, 600: C.inkMuted, 700..950: C.ink };
const neutralBg   = { 50..200: C.canvas, 300..600: C.line, 700..950: C.surface }; // C.surface = '#FFFFFF'
```

`white` **no** está remapeado. Por tanto, cualquier `text-white` heredado que se apoye en una
superficie remapeada a blanco se vuelve blanco sobre blanco.

En `src/components/seo/SEOLanding.jsx:236`:

```jsx
<h1 className="cv-display text-4xl font-black tracking-tight text-white sm:text-6xl">{h1}</h1>
```

dentro de `src/components/seo/SEOLanding.jsx:229`:

```jsx
<div className="cv-surface-elevated cv-hero relative overflow-hidden rounded-[2rem] px-5 py-12 shadow-2xl ...">
```

`.cv-surface-elevated` (`src/index.css:779`) pinta `var(--cv-surface-elevated)`, que vale
`#ffffff` en `.light` (`src/index.css:187-194`) y `#17223a` en el bloque raíz oscuro.
`.text-white` no se remapea en ninguna capa.

### 1.2 Especificidad y capas

| Selector | Capa | Especificidad | Propiedad |
| --- | --- | --- | --- |
| `.cv-surface-elevated` | `@layer components` | (0,1,0) | `background`, `border`, `box-shadow` |
| `.text-white` | utilities | (0,1,0) | `color` |
| `.cv-display` | components | (0,1,0) | `letter-spacing`, `text-wrap` |

Misma especificidad, **propiedades disjuntas**: no compiten. El orden de capas (components <
utilities) es irrelevante aquí porque ninguna regla pisa a la otra. El defecto es el **valor**
`#ffffff`, no la cascada. Confirmado en el CSS compilado del Preview
(`index-96e003c1.css`): `.text-white{color:rgb(255 255 255/…)}` y
`.cv-surface-elevated{background:var(--cv-surface-elevated);…}`.

### 1.3 Contraste medido (WCAG 2.1, luminancia relativa)

| Elemento | Primer plano | Fondo | Ratio | Veredicto |
| --- | --- | --- | --- | --- |
| **H1 actual** | `#ffffff` | `#ffffff` | **1.00:1** | Falla AA (4.5:1) y AAA |
| H1 propuesto (tema claro) | `#1b1e24` | `#ffffff` | 16.70:1 | AAA |
| H1 propuesto (tema oscuro) | `#f8fafc` | `#17223a` | 15.13:1 | AAA |
| Subtítulo actual | `#6b7280` (`text-slate-300` remapeado) | `#ffffff` | 4.83:1 | AA justo |
| **Badge actual** | `#cffafe` (`text-cyan-100`) | `#f0fdfe` (mezcla `cyan-300/10` sobre blanco) | **1.08:1** | Falla AA |

### 1.4 Alcance

- **45** usos de `<SEOLanding` en rutas; **11** variantes de `h1` (líneas 316/333/349/365/381/397/413/430/447/464/481 de `SEOLanding.jsx`). Todas pasan por el mismo componente: **un solo cambio cubre las 45 rutas y las 11 variantes**.
- **11** usos de `<NoindexRouteNotice>`.
- **435** ocurrencias de `text-white` en `src`: un remapeo global de `white` es **inaceptable**; cambiaría botones y superficies oscuras legítimas. El parche debe ser puntual.

### 1.5 Hallazgo adicional — el badge del héroe

`SEOLanding.jsx:232` usa `text-cyan-100` sobre `bg-cyan-300/10`, que sobre la tarjeta blanca da
`#f0fdfe`. Contraste **1.08:1**: el texto del badge es igual de invisible que el H1 y **no estaba
señalado en el paquete**. Misma causa (color heredado del tema oscuro), distinto token. Requiere
decisión separada: o entra en el parche mínimo (deja de ser «una línea») o se aborda después.
Alternativas medidas sobre `#f0fdfe`: `#0e7490` (cyan-700) → 5.15:1; `var(--cv-content-secondary)`
(`#545c6b`) → 6.47:1.

### 1.6 NoindexRouteNotice — inspeccionado por separado

Componente de tema oscuro remapeado a claro. Tiene **dos** elementos invisibles, no uno:

| Línea | Elemento | Clase | Resultado |
| --- | --- | --- | --- |
| 77 | tarjeta | `bg-slate-950/60` → blanco al 60 % sobre página clara | superficie casi blanca |
| 83 | **H1** | `text-white` | invisible |
| 105 | **botón outline** | `border-white/15 text-white hover:bg-white/10` | texto invisible y borde invisible |

Es un caso más amplio que `SEOLanding`: no basta con el H1 porque el botón y el borde también se
pierden. Se propone tratarlo como **cambio propio y separado**, no incluirlo en el parche mínimo.

---

## 2. Parche mínimo propuesto — **NO APLICADO**

```diff
--- a/src/components/seo/SEOLanding.jsx
+++ b/src/components/seo/SEOLanding.jsx
@@ -236 +236 @@
-            <h1 className="cv-display text-4xl font-black tracking-tight text-white sm:text-6xl">{h1}</h1>
+            <h1 className="cv-display text-4xl font-black tracking-tight text-[color:var(--cv-content-primary)] sm:text-6xl">{h1}</h1>
```

Una sola línea, un solo archivo. Sin cambios de layout: `text-4xl`, `sm:text-6xl`, `font-black`,
`tracking-tight` y `cv-display` quedan intactos, así que la tipografía aprobada de Magic Patterns
se preserva.

**Por qué `text-[color:var(--cv-content-primary)]` y no `text-foreground`:** la sintaxis arbitraria
con *type hint* `color:` es necesaria para que Tailwind 3 no interprete `var(...)` como ambigua
(podría resolverse como tamaño). `var(--cv-content-primary)` está definida en **ambos** temas:
`#f8fafc` en el bloque raíz oscuro y `#1b1e24` en `.light`. De este modo el H1 funciona en claro y
en oscuro sin condicionales.

**Riesgo residual:** si algún día se elimina `.light` o se invierte el tema por defecto, el token
sigue existiendo en el bloque raíz; no queda sin definir en ningún caso observado.

### 2.1 Criterios de aceptación

**Escritorio (1440×900)** en `/`, 3 rutas SEO representativas (una por variante de `h1`) y 1 ruta
noindex:

- `getComputedStyle(h1).color` = `rgb(27, 30, 36)`;
- contraste medido contra el fondo computado de la tarjeta ≥ 4.5:1;
- caja del `h1` idéntica a la anterior (mismo `width`/`height`/`top` a igual viewport) → CLS 0;
- `document.scrollWidth === innerWidth` (sin desborde horizontal);
- subtítulo, CTA primario y CTA secundario sin cambios de color ni de caja.

**Móvil (390×844)** en las mismas rutas:

- `fontSize` del `h1` = 36 px (escala `text-4xl`); a ≥ 640 px = 60 px (`sm:text-6xl`);
- mismo criterio de contraste y de caja;
- `scrollWidth === innerWidth`;
- el badge, aunque siga con bajo contraste, no debe alterar el flujo.

**Ambos temas:** forzando `.light` y el tema oscuro, el `h1` debe resolver a `#1b1e24` y `#f8fafc`
respectivamente. La comparación visual por captura debe mostrar diferencias **solo** en la región
del `h1` (y opcionalmente del badge si se decide incluirlo).

---

## 3. B — Matriz de variables de Vercel (solo nombres y scopes, sin valores)

| Variable | Development | Preview | Production |
| --- | :---: | :---: | :---: |
| `VITE_ENABLE_SUPABASE` | — | — | ✅ |
| `VITE_SUPABASE_URL` | — | — | ✅ |
| `VITE_SUPABASE_ANON_KEY` | — | — | ✅ |
| `VITE_AUTH_PROVIDER` | ausente | ausente | ausente |
| `VITE_FIREBASE_*` (9 variables) | ✅ | ✅ | ✅ |

Obtenido con `vercel env ls` (nombres y scopes únicamente). **No se leyó ni se imprimió ningún
valor.**

Lógica en el commit exacto (`src/config/supabase.js:138`):

```js
export const isSupabaseAuthEnabled = () => supabaseAuthEnabledByProvider && isSupabaseConfigured();
// supabaseAuthEnabledByProvider = (VITE_AUTH_PROVIDER === 'supabase')
// isSupabaseConfigured() = VITE_ENABLE_SUPABASE === 'true' && URL && ANON_KEY
```

En Preview, ambas condiciones son falsas → `false` → `AuthProvider` monta `FirebaseAuthProvider`
(`AuthContext.jsx:1487-1495`). La identidad del Preview es Firebase y no se contacta ningún host
de Supabase.

---

## 4. B — ¿Existe un proyecto Supabase QA aislado?

**No hay evidencia de ninguno; NO_VERIFICADO.**

- En el repositorio solo aparece el proyecto `uvggszuvxdrdbaaedqyr`.
- En Vercel no existe ninguna variable de Supabase en el scope Preview que apunte a otro proyecto.
- Enumerar la organización de Supabase requeriría iniciar sesión, lo que está **prohibido** en este
  gate.

**Conclusión operativa:** si en el futuro se replica la configuración de Supabase en el scope
Preview, ese Preview hablaría contra **`uvggszuvxdrdbaaedqyr`, el backend de Producción**. Debe
clasificarse como *acceso a backend de Producción*, no como entorno de pruebas. Un Preview de
Vercel **no** implica un backend aislado.

---

## 5. B — Viabilidad de un Preview autenticado

**No es viable con la autorización vigente.** Haría falta, como mínimo:

1. Un proyecto Supabase QA dedicado (recomendado) **o** aceptar explícitamente que se usará
   `uvggszuvxdrdbaaedqyr`;
2. `VITE_ENABLE_SUPABASE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` en el scope Preview;
3. `VITE_AUTH_PROVIDER=supabase` **solo en Preview** (hoy ausente en todos los scopes);
4. Cuentas de prueba y autorización explícita para crearlas.

Los puntos 2 y 3 están prohibidos por este gate y no estaban autorizados por el anterior.

### 5.1 Prerrequisitos de cuenta de prueba (si se autoriza)

- Proyecto QA aislado; nunca Producción.
- Dos cuentas dedicadas, correo no personal, contraseña de un solo uso, sin PII.
- Dos cuentas son necesarias para probar el bloqueo bilateral (A bloquea a B y B bloquea a A).
- Capacidad de borrar/resetear ambas cuentas al terminar, y registro de los IDs creados.
- Prohibido usar cuentas reales de usuarios existentes.

### 5.2 Mutaciones potenciales de Auth / sesión / perfil

| # | Mutación | Tabla / efecto |
| --- | --- | --- |
| 1 | Alta de usuario | `auth.users` INSERT |
| 2 | Inicio de sesión | `auth.users.last_sign_in_at` UPDATE, emisión de JWT y refresh token |
| 3 | Perfil en primer acceso | `profiles` INSERT / UPDATE |
| 4 | Presencia | `profiles.last_seen_at` UPDATE, heartbeat cada 8 min |
| 5 | Sala | `room_presence` UPSERT al entrar, DELETE al salir |
| 6 | Bloqueo | `blocks` INSERT/DELETE en las pruebas de bloqueo bilateral |
| 7 | Mensajería | `messages` INSERT si se escribe; **debe evitarse** |
| 8 | Notificaciones | lectura de `notifications`; posible escritura de intereses |
| 9 | Búsqueda de usuarios | `r25_safe_profile_list` — solo lectura |
| 10 | Analítica | `analytics_events` INSERT si `analyticsService` está activo |
| 11 | Correo | envío de confirmación si el proyecto lo tiene activado |
| 12 | Storage | subida de avatar si se cambia la foto |

Cualquier plan de prueba autenticado debe declarar por escrito cuáles de estas doce se aceptan.

---

## 6. B — OPIN y Firebase tras elegir Supabase Auth

`isSupabaseOpinEnabled = () => false` (`src/config/supabase.js:148`) es una constante: **OPIN no
tiene rama Supabase activa**. Todo `opinService` pasa por Firestore y por la instancia Firebase.

### 6.1 Acoplamiento a la identidad Firebase

`src/services/opinService.js` usa `auth.currentUser.uid` directamente en 14 puntos
(líneas 47, 275, 284, 379, 409, 415, 418, 551, 559, 592, 629, 642, 706, 728). Al activar Supabase
Auth, `AuthProvider` monta **solo** `SupabaseAuthProvider`; el listener de Firebase nunca arranca
y `auth.currentUser` queda `null`.

### 6.2 Incompatibilidades por funcionalidad

| Funcionalidad | Con Supabase Auth | Detalle |
| --- | --- | --- |
| Leer feed OPIN | Funciona | `getDocs` público, sin sesión |
| Publicar OPIN | **Falla** | `createOpinPost` lanza `'Usuario no autenticado'` (línea 359) |
| Comprobar permiso de publicación | **Falla cerrado** | `canCreatePost` devuelve `no_auth` (línea 257) |
| Editar / borrar / reportar | **Falla** | mismas guardas de `auth.currentUser` |
| **Chequeo de bloqueo dentro de OPIN** | **Se omite en silencio** | línea 46: `if (!auth?.currentUser || !targetUserId) return;` — retorna sin consultar `isBlockedBetween` |
| Hidratación de autores | Parcial | `getPublicProfilesByIds(..., { forceFirebase: true })` (línea 203) lee el espejo de perfiles en Firebase |
| Panel de administración | **Desactivado** | `AdminPage.jsx:90` muestra aviso de modo Supabase |
| Continuidad de identidad | **Rota** | los `userId` de OPIN son UIDs de Firebase; un usuario Supabase tiene UUID |

El punto más delicado es el **chequeo de bloqueo**: no lanza error, simplemente no se ejecuta. Es
una regresión de seguridad silenciosa, no un fallo visible.

`blockService.isBlockedBetween` sí tiene rama Supabase (`blockService.js:94-101`), pero en OPIN
nunca se llega a ella por la guarda previa basada en Firebase.

### 6.3 Conclusión

Elegir Supabase Auth **no migra OPIN**; lo deja en un estado híbrido donde la UI autentica con
Supabase y OPIN exige Firebase. Antes de cualquier cutover real hace falta una de estas dos cosas:

- un puente de identidad (por ejemplo, sesión anónima de Firebase en paralelo), que reabre el
  problema de continuidad de UID, o
- completar la migración de OPIN a Supabase (`isSupabaseOpinEnabled` verdadero) con migración de
  los `userId` históricos.

Ninguna de las dos está autorizada ni existe hoy. **Es un bloqueador de cualquier producción con
Supabase Auth, independiente del parche visual.**

---

## 7. C — Ruta pública de `r25_safe_profile_list`

Cadena completa, verificada en el commit:

```
ChatPage.jsx:4873   subscribeToRoomUsers(roomId, cb)
  → presenceService.js:327   if (isSupabaseAuthEnabled()) supabasePresenceService.subscribeToRoomUsers(...)
    → supabasePresenceService.js:160   getSafeProfileMap(client, viewerId, ranked.map(r => r.userId))
      → r25SafeReadService.js:81   getSafeProfileMap → getSafeProfiles (línea 70)
        → RPC public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)
```

El `viewerId` se resuelve en `ChatPage.jsx:108`:
`isSupabaseAuthEnabled() ? (appUser?.id || null) : (auth?.currentUser?.uid || null)`.

Callers secundarios que también llegan a la misma RPC:

- `userService.checkUsernameAvailability` (línea 55, flujo de registro público, `pageSize: 25`);
- `userService.searchUsers` (línea 355, solo admin, `pageSize: 20`).

Presencia en el bundle: la cadena `r25_safe_profile_list` aparece **1 vez** en `App-75789f92.js`
del Preview, es decir, está dentro del cierre de chunks desplegado.

Verificación pendiente (no ejecutada; requiere sesión autenticada): allowlist, bloqueo bilateral,
paginación y *fail-closed* con una sesión real, además de confirmar que la respuesta no contiene
`last_seen_at`, `is_online`, `in_private_with` ni ubicación exacta, y que no existe retorno a
lecturas crudas.

---

## 8. C — `r25_safe_top_participants`

**Clasificación: `NOT_REQUIRED_FOR_PUBLIC_PREVIEW`.**

- 0 ocurrencias de la cadena en el bundle del Preview y en el `dist` local.
- Único consumidor: `topParticipantsService` → `AdminTopParticipantsPanel` → `AdminPage`, que es
  inalcanzable desde `src/main.jsx` (y además muestra el aviso de modo Supabase).
- Terser elimina la función y su constante de nombre RPC.

No se insertará ningún consumidor artificial para hacer pasar una prueba. Su verificación es de
**backend**, no de runtime público: `execute_authenticated_calls_now: false`.

---

## 9. D — Seguridad

### 9.1 Integridad de la rama y del release

| Comprobación | Resultado |
| --- | --- |
| `git rev-parse HEAD` | `8796d7fb0d1ef1d81394435de2c12fe566a9c301` |
| `git rev-parse origin/integrar-cambios` | `8796d7fb0d1ef1d81394435de2c12fe566a9c301` |
| Rama actual | `integrar-cambios` |
| Entradas sucias (`-uall`) | 737 (24 modificadas, 713 no rastreadas) — sin cambios respecto del cierre del gate anterior |
| Baseline de 180 archivos | intacto, sin re-congelar, sin tocar finales de línea |

### 9.2 Escaneo del cierre de assets del Preview (73 archivos)

| Categoría | Ocurrencias | Activo |
| --- | --- | --- |
| Firebase web API key (pública por diseño) | 2 | `App-75789f92.js` |
| Literales `VITE_*` (nombres, no valores) | 27 | varios |
| JWT / anon key | 0 | — |
| `sk-` / `sk-ant-` / `gsk_` | **0** | — |
| AWS / GitHub / Slack | 0 | — |
| Bloque de clave privada | 0 | — |
| `sb_secret_` | 0 | — |
| `service_role` / `SUPABASE_SERVICE_ROLE` | **0** | — |
| Host `*.supabase.co` | **0** | — |

### 9.3 Bundle legacy de Producción (6 archivos)

| Categoría | Ocurrencias | Activo |
| --- | --- | --- |
| Firebase web API key | 2 | — |
| **`sk-` estilo OpenAI** | **1** | `live-index-bc764c90.js` |

**Incidente de exposición de credenciales legacy: SIGUE ABIERTO.** No se declara neutralizado:
la limpieza de variables de entorno no es evidencia de revocación en el proveedor. La naturaleza
exacta de esa coincidencia es **NO_VERIFICADO**: el comando de clasificación fue bloqueado por el
clasificador automático como `[Credential Materialization]` y no se reintentó. No se ha impreso ni
extraído el literal.

Comprobación complementaria en código fuente: `\bsk-[A-Za-z0-9]{20,}` sobre `src/` → **0
coincidencias**. El valor no proviene del árbol actual; está en el artefacto ya desplegado.

### 9.4 Otras comprobaciones

- Sin `service_role` ni claves privadas de IA en chunks públicos.
- Sin lecturas crudas de `profiles` / `room_presence` propuestas.
- Sin fallback no autorizado a Firebase en las rutas Stage B (`RAW_DEPENDENCY_SCAN_PASS`,
  0 referencias crudas entre usuarios, 0 suscripciones realtime crudas).
- Producción, alias y despliegues: sin cambios.

---

## 10. E — Plan de pruebas del siguiente gate

Cinco niveles **distintos**. Un caso no se promueve a PASS por existir una prueba unitaria, un RPC
en base de datos o una implementación en el código fuente.

| Nivel | Qué prueba | Cómo | Qué NO prueba |
| --- | --- | --- | --- |
| `static_source_pass` | El parche existe y es el único cambio; tokens definidos en ambos temas; 132 pruebas siguen verdes | `git diff`, `npm test`, lectura de `index.css` | nada de lo desplegado |
| `deployed_bundle_pass` | El CSS compilado del Preview contiene `.text-\[color\:var\(--cv-content-primary\)\]`; marcadores de bundle sin cambios; escaneo de secretos limpio | descarga del cierre de assets vía `vercel curl` + `scan.mjs` | el comportamiento en navegador |
| `unauthenticated_browser_pass` | Contraste medido en el Preview real a 1440×900 y 390×844; 0 errores de consola; navegación y CTAs | Playwright contra el deployment protegido | cualquier ruta autenticada |
| `authenticated_browser_pass` | Sesión real: `r25_safe_profile_list`, allowlist, bloqueo bilateral, perfiles inactivos, sin campos crudos en el DOM | **requiere autorización y backend QA** | seguridad del RPC en el servidor |
| `backend_security_pass` | Políticas del RPC y RLS: allowlist, *fail-closed*, paginación, ausencia de columnas crudas | SQL/psql contra el proyecto, con autorización | el comportamiento del cliente |

Nota vinculante: hoy solo los tres primeros niveles son ejecutables. Los dos últimos requieren
autorización expresa y, preferentemente, un proyecto QA.

---

## 11. Rollback y matriz de autorización

### 11.1 Rollback

| Acción | Rollback | Coste |
| --- | --- | --- |
| Este gate | `NO_ROLLBACK_REQUIRED_READ_ONLY` | — |
| Parche visual (si se autoriza) | revertir una línea de un archivo | trivial |
| Preview con el parche | el deployment anterior `dpl_EBkJ2gNeDYdVzP9LTy3Ko2hp32oZ` sigue direccionable; sin alias | trivial |
| Preview con Supabase activo | retirar `VITE_AUTH_PROVIDER` del scope Preview y reciclar el deployment | bajo, pero deja usuarios de prueba |
| Cutover de Producción | re-apuntar el alias al deployment de producción actual | alto; no autorizado |

### 11.2 Autorizaciones necesarias

| Acción | Autorización requerida |
| --- | --- |
| Aplicar el parche de una línea | *editing files* — **hoy prohibido** |
| Commit del parche | nuevo gate de commit; fuera de la baseline de 180 |
| Nuevo Preview | gate de deploy Preview |
| Variables Supabase en scope Preview | autorización explícita de variables de entorno |
| `VITE_AUTH_PROVIDER=supabase` en Preview | autorización explícita de cutover de identidad de prueba |
| Proyecto Supabase QA | decisión de infraestructura del propietario |
| Crear usuarios/perfiles | autorización explícita, con lista de IDs |
| RPC/SQL autenticado | autorización explícita (`execute_authenticated_calls_now: false`) |
| Cualquier cambio en Producción | gate de producción; **no autorizado** |

---

## 12. Bloqueadores

### P0

1. **Incidente de credenciales legacy abierto.** Coincidencia `sk-` en `live-index-bc764c90.js`,
   servido por chactivo.com. Naturaleza NO_VERIFICADA (comando bloqueado por el clasificador). No
   se cierra sin evidencia de revocación en el proveedor.
2. **OPIN se rompe con Supabase Auth.** Publicar/editar/borrar/reportar fallan y el chequeo de
   bloqueo se omite en silencio. Bloquea cualquier cutover de identidad.

### P1

3. **H1 invisible** (1.00:1) en 45 rutas y 11 variantes; **badge igual de invisible** (1.08:1).
4. **`NoindexRouteNotice` con dos elementos invisibles** (H1 y botón outline) en 11 rutas.
5. **No existe proyecto Supabase QA aislado.** Cualquier Preview autenticado tocaría el backend de
   Producción.

### P2

6. Placeholder duplicado en el composer de `/chat/principal`.
7. `r25_safe_top_participants` no llega al bundle: expectativa documentada ≠ artefacto desplegado.
8. Dos suites de pruebas obsoletas excluidas del gate (`realtime-notification-registry`,
   `supabase-schema-contract`).

---

## 13. Siguiente gate recomendado

**`R2_5_STAGE_B_V2_VISUAL_PATCH_APPLY_AND_PREVIEW_RECERTIFICATION`**

Alcance estrictamente limitado a:

- aplicar **solo** la línea de `SEOLanding.jsx:236` (y, por decisión explícita del propietario, o
  no, la del badge en `:232` y las dos de `NoindexRouteNotice.jsx:83/105` como cambio separado);
- `npm run build` + las 132 pruebas;
- Preview nuevo, sin tocar variables ni alias;
- re-capturar evidencia visual en ambos viewports y ambos temas;
- **sin** Supabase Auth, **sin** variables nuevas, **sin** Producción.

El trabajo de OPIN y del proyecto QA debería ir en un gate **distinto**, porque no es un parche
visual: es una decisión de arquitectura de identidad.

---

## 14. Estado final

```
READY_FOR_OWNER_REVIEW
```

Declaraciones explícitas de esta ejecución:

- No se editó ningún archivo existente. Se creó únicamente este informe (no rastreado).
- No se aplicó el diff propuesto.
- No se confirmó, no se empujó, no se desplegó, no se creó deployment.
- No se modificaron variables de entorno ni alias.
- No se inició sesión en Supabase; no se crearon usuarios ni perfiles.
- No se ejecutó ningún RPC, SQL ni mutación.
- No se tocó Stage C, ni el retiro del *raw-read*, ni Producción.
- No se insertaron consumidores artificiales.
- La baseline de 180 archivos y su historia permanecen intactas.

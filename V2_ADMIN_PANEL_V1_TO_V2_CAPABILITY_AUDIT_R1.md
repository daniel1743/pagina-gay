# V2 · AUDITORÍA DEL PANEL ADMIN V1 → V2

**Modo:** `AUDIT / PRODUCT_ARCHAEOLOGY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Inventario:** `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md`
**Propuesta:** `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md`

> Se audita el panel **V1**, que vive en la raíz del repo (`src/`), no en `v2-integration/approved`. No se modifica nada: ni frontend, ni backend, ni SQL, ni Supabase, ni Production. No se crean capacidades nuevas.

---

# 0 · Conclusión en un párrafo

El panel V1 son **50 capacidades en 4 rutas y 15 pestañas**, y no es un panel de moderación: es un panel de operaciones con acceso a identidad, contenido y audiencia. De esas 50, **6 se conservan tal cual**, **12 se adaptan**, **6 hay que reconstruir sobre Supabase**, **8 se fusionan**, **6 son legado que no debe arrastrarse** y **12 esperan decisión del owner**. La autoridad real no está en el código del panel sino en `firestore.rules`, y esa autoridad **no sirve para V2**: incluye un email personal hardcodeado como super-admin y tres vocabularios de rol distintos. La recomendación es **no migrar el panel**: construir el V2 sobre 13 módulos, de los que sólo **6 son P0**.

---

# 1 · Localización

Verificado en `src/` (V1), no en `v2-integration/approved`:

- **4 rutas**: `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId`, `/admin/cleanup` (`src/App.jsx:669-696`).
- **15 pestañas** en `AdminPage.jsx:1027-1041` + 2 anidadas en el foro.
- **25 componentes** en `src/components/admin/`.
- **16 servicios** consumidos, de los cuales **5 no tienen ni una rama Supabase**: `adminService` (631 líneas), `opinService` (1662), `chactivoAssistantService` (210), `adminFeaturePulseService` (220), `adminRoomHistoryService` (30).
- **8 RPC administrativas ya existen en Supabase** (`supabase/migrations/`).
- **Autoridad**: `firestore.rules:33-62`.

Detalle completo en el inventario, §1.

---

# 2 · Modelo de autoridad — y por qué no sirve para V2

## 2.1 Lo que hay

`firestore.rules` define cuatro funciones:

| Función | Criterio | Línea |
|---|---|---|
| `isAdmin()` | `users.role ∈ {admin, administrator, superadmin}` | `:33-40` |
| `isAdminOrSupport()` | lo anterior + `support` | `:43-51` |
| `isSuperAdmin()` | **`request.auth.token.email` igual a una dirección concreta** | `:54-57` |
| `isVerifiedAdmin()` | `isSuperAdmin() ‖ isAdmin()` | `:60-62` |

## 2.2 Tres vocabularios de rol conviviendo

| Fuente | Valores |
|---|---|
| `firestore.rules:37-50` | `admin` · `administrator` · `superadmin` · `support` |
| Firestore `users.role` (`adminService.js:331`) | `user` · `support` · `admin` |
| Supabase `profiles.role` (`202608270001_identity_profiles.sql:20`) | `user` · `moderator` · `admin` |

Ninguno es subconjunto de otro. `moderator` existe sólo en Supabase; `administrator` y `superadmin`, sólo en las reglas de Firestore.

## 2.3 Por qué esto no puede sostener el panel V2

AUTH-1, AUTH-2 y AUTH-3 ya están cerradas: `staff_memberships` es la autoridad canónica, sólo la máxima autoridad concede membresías, y soporte no arrastra moderación. El modelo de arriba incumple las tres:

- **AUTH-1**: la autoridad es un campo de documento (`users.role`), no una pertenencia.
- **AUTH-2**: cualquier `admin` puede escribir `role` sobre cualquier usuario (§5, S-03).
- **AUTH-3**: `isAdmin()` es una sola llave para todo el panel.

**Conclusión:** el panel V1 no se puede «portar». Su capa de autoridad hay que sustituirla entera, y eso es exactamente lo que Agent 2 va a construir con `staff_memberships`.

---

# 3 · Clasificación

| Clasificación | Nº | Lectura |
|---|---:|---|
| `KEEP_V2` | 6 | La lógica sobrevive; cambia quién la autoriza |
| `ADAPT_V2` | 12 | Sirve el concepto, cambia el producto o el contrato |
| `REBUILD_FOR_SUPABASE` | 6 | No hay camino de migración abierto: hay que construirlo |
| `MERGE_WITH_OTHER_CAPABILITY` | 8 | No merece módulo propio |
| `DROP_LEGACY` | 6 | No debe arrastrarse |
| `OWNER_DECISION` | 12 | Depende de una decisión de producto |

**Dos lecturas que importan:**

1. **Sólo 6 de 50 se conservan.** La intuición de «migrar el panel» produciría 44 reconstrucciones disfrazadas.
2. **12 esperan decisión, y no son menores**: incluyen escribir identidad de usuarios, publicar como si fueras la comunidad y leer conversaciones privadas.

---

# 4 · Legacy que no debe arrastrarse

Se marca, **no se elimina**. Cada una con su evidencia.

| # | Capacidad | Evidencia | Por qué no se arrastra |
|---|---|---|---|
| L-01 | **Cambiar rol de usuario** | `adminService.js:329-360` | Escribe `role` en el documento del usuario desde el cliente. Contradice AUTH-1 y AUTH-2 directamente. |
| L-02 | **Actualización en lote de usuarios** | `adminService.js:550-584` | Aplica campos arbitrarios a N usuarios, sin lista blanca ni auditoría obligatoria. |
| L-03 | **Borrado masivo por patrones** | `AdminCleanup.jsx:5-24` (26 cadenas) y `:29-33` (salas fijas) | Es cirugía de un incidente concreto («wn y cuando», «el queso es el mejor», «pensai en el meme»), no una herramienta de producto. Borra desde el navegador. |
| L-04 | **Identidad genérica de staff** | `SupabaseAuthProvider.jsx:303-324` | Cambia el alias mostrado y guarda el original en `localStorage`. No hay contraparte en servidor: la atribución real no cambia, sólo la apariencia. |
| L-05 | **Bienvenida retroactiva a todos** | `systemNotificationsService.js:546-556` | Campaña de lanzamiento (prioridad `high`, enlace `/chat/principal`) incrustada como herramienta permanente. Irreversible por diseño. |
| L-06 | **FAQ de sanciones dentro del panel** | `SanctionsFAQ.jsx` | Copy de producto metido en una pestaña de administración. |

**Un caso que casi entra aquí y no entra:** el aviso de moderación por IA (C-45) y el asistente (C-44) **no** se marcan `DROP_LEGACY` pese a su riesgo, porque existe trabajo previo de producto sobre ambos. Van a `OWNER_DECISION`.

---

# 5 · Hallazgos de seguridad

Diez. Ordenados por gravedad real, no por aparatosidad.

| # | Hallazgo | Evidencia | Consecuencia |
|---|---|---|---|
| **S-01** | **Super-admin por email hardcodeado.** `isSuperAdmin()` compara `request.auth.token.email` con una dirección personal concreta. | `firestore.rules:54-57` | Quien controle esa cuenta es super-admin con independencia de cualquier rol. La dirección, además, está en el historial de git. **AUTH-2 prohíbe autorizar por email; esto es lo contrario.** |
| **S-02** | **Tres vocabularios de rol** incompatibles entre sí. | `firestore.rules:37-50` · `adminService.js:331` · `202608270001:20` | Cualquier traducción entre ellos es una decisión de producto tomada por accidente. |
| **S-03** | **Escalada de privilegios sin segunda aprobación.** `updateUserRole` acepta `'admin'` y escribe. | `adminService.js:329-360` | Un admin puede crear otro admin, o ascenderse a sí mismo, sin rastro obligatorio. |
| **S-04** | **Divergencia de identidad.** `changeUserEmail` escribe `users.email` y **no** toca Firebase Auth. | `adminService.js:271-320` | El email de login y el del perfil dejan de coincidir; «cambiar el email» no cambia con lo que se inicia sesión. |
| **S-05** | **Verificación de permisos decorativa.** `verifyAdminPermission` se ejecuta **en el cliente** y lee el rol con el SDK de cliente. | `adminService.js:596-631` | No protege nada: la autoridad real son las reglas. Pero da la impresión de que sí, y quien lo lea puede omitir la comprobación del servidor. |
| **S-06** | **Escritura destructiva masiva desde el navegador.** `batchUpdateUsers` sin lista blanca; `AdminCleanup` borra por patrón. | `adminService.js:550-584` · `AdminCleanup.jsx:5-33` | Cualquier sesión de admin puede modificar o borrar en volumen sin confirmación de servidor. |
| **S-07** | **Autoría falsa en el foro.** `createThreadAsAdmin` guarda `author_id` = UUID real del staff pero `author_display` = «Usuario Anónimo #…». | `forumService.js:395-402` · `:490-497` | Lo que se ve es anónimo; lo que se guarda es el staff. En un foro anónimo, esa asimetría es el peor de los dos mundos. |
| **S-08** | **Identidad conmutada en `localStorage`.** | `SupabaseAuthProvider.jsx:303-324` | Cualquiera puede editar la clave y restaurar una identidad arbitraria del lado cliente. |
| **S-09** | **Lectura masiva de colecciones en el cliente.** `onSnapshot` sobre `reports`, `tickets` y `users` completos. | `AdminPage.jsx:353-388` · `:490-540` | Los datos de todos los usuarios viajan al navegador de cada admin; también cuesta dinero. |
| **S-10** | **Contenido de usuarios a un proveedor externo.** La pestaña de moderación dice literalmente «Alertas automáticas de contenido sensible detectadas por ChatGPT». | `AdminPage.jsx:3139` · `ModerationAlerts.jsx` | Transferencia de contenido de usuarios a un tercero. Debe ser explícita, informada y decidida. |

**Patrón común:** siete de los diez nacen de lo mismo — **el panel decide y escribe desde el navegador**. Las reglas de Firestore tapan parte, pero la arquitectura no está pensada para que el servidor sea el que decide.

---

# 6 · Firebase → Supabase

| Estado | Nº | Capacidades |
|---|---:|---|
| `SUPABASE_READY` | 10 | C-02, C-11, C-20, C-21, C-23, C-24, C-26, C-39, C-42, C-46 — **la RPC existe** |
| `MUST_REBUILD` | 12 | C-03, C-07, C-09, C-10, C-13, C-14, C-15, C-18, C-30, C-33, C-37, C-41 — hay sustrato, falta la operación |
| `FIREBASE_ONLY` | 10 | C-01, C-08, C-16, C-38, C-43, C-44, C-47, C-48, C-49, C-50 — ningún camino Supabase |
| `NO_LONGER_NEEDED` | 2 | C-22, C-40 |
| *Dentro de su módulo* | 16 | C-04, C-05, C-06, C-12, C-17, C-19, C-25, C-27, C-28, C-29, C-31, C-32, C-34, C-35, C-36, C-45 — no son operaciones de sustrato propio |

> Este eje es **independiente** del de §3: una capacidad puede ser `OWNER_DECISION` y a la vez `MUST_REBUILD` (C-09). Lo uno dice *qué hacer con el producto*, lo otro *cuánto cuesta técnicamente*.

**Lo importante:** las 10 `SUPABASE_READY` son casi todas de **moderación y recompensas** — las áreas donde V1 ya hizo el trabajo. Las 10 `FIREBASE_ONLY` son **identidad, foro, OPIN, historial y asistente** — justo donde el panel V1 tiene más poder y menos control.

**Dependencias concretas de Firebase que bloquean:**

| Dependencia | Afecta a |
|---|---|
| `firebase/firestore` importado directamente | `AdminPage.jsx`, `AdminCleanup.jsx`, `AdminChatWindow.jsx`, `adminService.js` |
| `firebase/auth` (implícito vía `AuthContext`) | identidad y `switchToGenericIdentity` |
| Colección `usernames` como índice | C-16 (cambio de username) |
| `users.role` como autoridad | todas las reglas |
| Cloud Functions | no usadas por el panel (las reglas remiten a ellas en `:318`, pero el panel no las invoca) |
| Storage legacy | no usado por el panel directamente |

---

# 7 · Decisiones del owner

Doce capacidades esperan decisión; se agrupan en **diez preguntas**.

| ID | Pregunta | Capacidades | Recomendación |
|---|---|---|---|
| **OD-A1** | ¿El panel V2 puede cambiar username y email de un usuario? | C-16, C-17 | **Sí, pero sólo por operación de servidor** con verificación de identidad y auditoría. Hoy `changeUserEmail` ni siquiera toca Auth (S-04). |
| **OD-A2** | ¿El staff puede publicar o editar contenido en el foro bajo identidad anónima? | C-31, C-32, C-35, C-36 | **No.** Es autoría falsa (S-07). Si hace falta un canal oficial, que sea una cuenta de sistema identificada como tal. |
| **OD-A3** | ¿El panel conserva el acceso al hilo de conversación desde una denuncia? | C-12 | **Sí, con capacidad propia y auditoría por lectura**, no como efecto lateral de ser admin. |
| **OD-A4** | ¿Se conserva la moderación automática con proveedor externo? | C-45 | **Decidir explícitamente.** Enviar contenido de usuarios a un tercero no puede ser un efecto colateral de una pestaña. |
| **OD-A5** | ¿Se conserva el historial de sala? | C-43 | **P1 como mínimo**, por capacidad separada y con retención definida. |
| **OD-A6** | ¿Se conserva el asistente que consulta datos de usuarios? | C-44 | Ya hay contrato de asistente; decidir si entra en el panel o se queda fuera. |
| **OD-A7** | ¿La publicidad destacada se administra desde el panel V2? | C-26 | Ya decidido que «destacados» = publicidad. Falta si el panel la gestiona en P0 (**no**). |
| **OD-A8** | ¿La gamificación (top participantes) sigue siendo producto? | C-29 | **P2 o fuera.** Expone actividad de usuarios y no sostiene ninguna operación. |
| **OD-A9** | ¿Se permite exportar datos de usuarios a CSV? | C-09 | **No en P0.** Si se permite, con capacidad propia, registro y motivo. |
| **OD-A10** | **¿El panel V2 es requisito de lanzamiento o se opera por SQL manual?** | — | **P0 mínimo sí**: sin panel no hay forma de atender una denuncia ni un ticket en el día uno. |

---

# 8 · Veredicto

`V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_READY`

50 capacidades inventariadas con ruta física, 6 `DROP_LEGACY` con evidencia, 10 hallazgos de seguridad, la cadena Firebase→Supabase por función y 10 decisiones del owner. **Recomendación: no migrar el panel.** Se construye de nuevo sobre 13 módulos, 6 de ellos P0.

Sin modificar frontend, backend, SQL, Supabase, Production ni deploy. Sin crear nuevas capacidades. Nada se ha eliminado.

# V2_TEMPORARY_AVATAR_24H_FRONTEND_BACKEND_CONTRACT_R1

**Fecha:** 2026-10-31
**Ámbito:** contrato exacto backend ↔ frontend para el avatar temporal de 24 h.
**Modo:** diseño + preparación de implementación. No se modificó el contrato canónico `2.0.0-design.2` ni el frontend.

---

## 1. Decisión del owner

- Chactivo V2 no tendrá perfiles visualmente vacíos.
- Una cuenta real sin foto puede usar un avatar sintético temporal durante **24 horas** desde su **primer acceso real a V2**.
- El reloj **no** empieza al crear la cuenta, al migrarla, al iniciar sesión ni al reinstalar la PWA.
- Al expirar: puede entrar y leer; no puede participar.
- Una foto real restaura la elegibilidad normal.
- El contenido histórico sin dueño no es una cuenta: silueta permanente `LEGACY_UNOWNED`, sin perfil.
- El nuevo contacto privado exige foto real incluso durante las 24 h.

---

## 2. Estados

| Estado | Es cuenta | Participa en público | Nuevo privado | Lee | Etiqueta visible |
|---|---|---|---|---|---|
| `REAL_PHOTO` | Sí | Sí | Sí | Sí | `REAL_PHOTO` |
| `TEMPORARY_AVATAR_ACTIVE` | Sí | Sí | **No** | Sí | `TEMPORARY_AVATAR` |
| `TEMPORARY_AVATAR_EXPIRED` | Sí | **No** | **No** | Sí | `TEMPORARY_AVATAR` |
| `LEGACY_UNOWNED` | **No** | No | No | Es contenido | `LEGACY_UNOWNED` |

Estados transitorios del servidor:

- `TEMPORARY_AVATAR_AVAILABLE`: cuenta real sin foto y sin primer acceso registrado; todavía no participa. El shell debe llamar al primer acceso.
- `TEMPORARY_AVATAR_ACTIVE`: `started_at <= now < expires_at`.
- `TEMPORARY_AVATAR_EXPIRED`: `now >= expires_at`.

`LEGACY_UNOWNED` no sale de `photo_requirement_state(profile_id)` para una cuenta; sale de `content_author_photo_state(null)` o de un autor sin perfil.

---

## 3. Modelo de datos

### 3.1 Tabla única

`public.profile_temporary_avatars`

| Columna | Tipo | Regla |
|---|---|---|
| `profile_id` | `uuid` PK | FK `profiles(id) ON DELETE CASCADE` |
| `variant` | `smallint` | `1..50` |
| `selected_at` | `timestamptz` | elección del usuario; no mueve el reloj |
| `started_at` | `timestamptz` | **inmutable** una vez no nulo |
| `expires_at` | `timestamptz` | exactamente `started_at + 24 hours` |
| `created_at` | `timestamptz` | servidor |
| `updated_at` | `timestamptz` | servidor |

Restricciones:

```sql
check (variant between 1 and 50)
check (
  (started_at is null and expires_at is null)
  or (started_at is not null and expires_at = started_at + interval '24 hours')
)
```

Trigger `profile_temporary_avatars_window`:

- Calcula `expires_at` en INSERT y en el primer UPDATE que fija `started_at`.
- Rechaza cambiar `started_at` o `expires_at` cuando ya estaban fijados.
- Rechaza `expires_at` sin `started_at`.
- No toca `variant` ni `selected_at`.

RLS:

- `enable row level security`.
- **Cero políticas de cliente.**
- `revoke all` de `public`, `anon`, `authenticated`.
- `grant all` sólo a `service_role`.
- El cliente nunca lee ni escribe la tabla directamente.

### 3.2 Campos requeridos y equivalencia

| Campo pedido | Implementación |
|---|---|
| `temporary_avatar_variant` | `variant` (1..50) |
| `temporary_avatar_started_at` | `started_at` |
| `temporary_avatar_expires_at` | `expires_at` |
| `photo_requirement_state` | función `photo_requirement_state(uuid)` |

`photo_requirement_state` es derivado, no una columna escribible. Así no puede haber deriva entre la foto real y el reloj.

---

## 4. Autoridades del servidor

Una sola definición por regla. Ningún caller reimplementa el predicado.

### 4.1 `is_eligible(p_uid uuid) -> boolean`

Participación **pública**. Verdadero si:

- perfil real, no guest, no restringido;
- `username` y `display_name` válidos;
- email confirmado;
- recibo de edad vigente y recibo de política vigente;
- y (`temporary_avatar_is_active` **o** foto real + `onboarding_completions` vigente).

No exige `onboarding_completions` para el camino temporal: el cierre de incorporación sigue siendo el rito de la foto real.

### 4.2 `has_ready_photo(p_uid uuid) -> boolean`

Existe `profile_photo_versions.state = 'ready'`.

### 4.3 `temporary_avatar_is_active(p_uid uuid) -> boolean`

`started_at is not null and expires_at > temporary_avatar_now()`.

### 4.4 `can_initiate_private(p_uid uuid) -> boolean`

`is_eligible(p_uid) and has_ready_photo(p_uid)`.

### 4.5 `can_read_content(p_uid uuid) -> boolean`

Perfil existente y no restringido. **No** usa `is_eligible`. Es la autoridad de lectura; un expirado sigue leyendo.

### 4.6 `photo_requirement_state(p_uid uuid) -> text`

Devuelve `REAL_PHOTO`, `TEMPORARY_AVATAR_AVAILABLE`, `TEMPORARY_AVATAR_ACTIVE`, `TEMPORARY_AVATAR_EXPIRED` o `LEGACY_UNOWNED` (sin perfil).

### 4.7 `session_state(p_uid uuid) -> text`

`SIGNED_OUT`, `BLOCKED`, `BOOTSTRAP`, `ELIGIBLE` o `READ_ONLY`.

`READ_ONLY` es el estado de una cuenta autenticada con edad/política cumplidas, sin foto real y con el temporal expirado. **No es `BOOTSTRAP`**: el frontend no debe mandarla a incorporación ni bloquearle la lectura.

### 4.8 `content_author_photo_state(p_profile_id uuid) -> text`

`null` → `LEGACY_UNOWNED`. Si hay perfil, delega en `photo_requirement_state`.

---

## 5. Reloj de primer acceso

### 5.1 Definición de evento

**Primer acceso real a V2** = primera petición autenticada del shell V2 a una superficie de negocio o incorporación, después de que el token de sesión haya sido aceptado.

No es:

- creación de cuenta;
- callback de login;
- importación/migración;
- acceso a V1;
- precarga, health check, asset estático o petición anónima;
- selección de avatar.

### 5.2 RPC

`public.v2_touch_first_access() -> jsonb`

- Requiere `auth.uid()`.
- Es idempotente.
- Si hay foto real: no crea fila ni consume el trial.
- Si es guest/restringido: no inicia.
- Si no hay fila: la crea con variante determinista.
- Si `started_at is null`: lo fija con `temporary_avatar_now()`; el trigger calcula `expires_at`.
- Si `started_at` ya existe: no lo mueve.
- Devuelve `TemporaryAvatarVM`.

`onboarding_get_state()` llama internamente a la misma función, para que la primera lectura de estado también sea un primer acceso. El shell debe llamarla una vez por `scopeRevision`; el servidor es idempotente aunque se llame más.

### 5.3 Prevención de reinicio

| Acción | Efecto |
|---|---|
| Cambiar variante | `variant`/`selected_at`; `started_at` intacto |
| Logout/login | `started_at` intacto |
| Reinstalar PWA | `started_at` intacto |
| Nueva pestaña/sesión | `started_at` intacto |
| Borrar almacenamiento local | `started_at` intacto |
| Cambiar de dispositivo | `started_at` intacto |
| Esperar a que expire | `started_at` intacto; estado `EXPIRED` |
| UPDATE directo de `started_at` | trigger rechaza |
| DELETE directo de la fila | sin grant de cliente |

Un solo trial por cuenta: `started_at` es inmutable y no hay camino de cliente para borrar/recrear la fila. `service_role` queda fuera del modelo de amenaza del usuario, pero el trigger también le impide mover el reloj.

### 5.4 Reloj de servidor

Producción: `temporary_avatar_now()` = `now()`.
Ningún timestamp del cliente se acepta en ninguna RPC.

---

## 6. RPCs y DTOs

### 6.1 `TemporaryAvatarVM`

```ts
type PhotoRequirementState =
  | 'REAL_PHOTO'
  | 'TEMPORARY_AVATAR_AVAILABLE'
  | 'TEMPORARY_AVATAR_ACTIVE'
  | 'TEMPORARY_AVATAR_EXPIRED'
  | 'LEGACY_UNOWNED';

type TemporaryAvatarVM = {
  photoRequirementState: PhotoRequirementState;
  label: 'REAL_PHOTO' | 'TEMPORARY_AVATAR' | 'LEGACY_UNOWNED';
  variant: number | null;          // 1..50, null con foto real/legacy
  startedAt: string | null;        // ISO-8601 UTC
  expiresAt: string | null;        // ISO-8601 UTC
  remainingSeconds: number | null; // 0 si expiró; null sin reloj
  canParticipatePublic: boolean;
  canInitiatePrivate: boolean;
};
```

### 6.2 `v2_touch_first_access() -> TemporaryAvatarVM`

Ver §5.2. Sin argumentos. No acepta `now`, `started_at` ni `variant`.

### 6.3 `set_temporary_avatar(p_variant smallint) -> TemporaryAvatarVM`

- `1..50`; otro valor → `INVALID_INPUT`.
- Requiere perfil.
- Con foto real → `REAL_PHOTO_PRESENT`.
- Inserta o actualiza sólo `variant` y `selected_at`.
- Nunca fija ni mueve `started_at`/`expires_at`.

### 6.4 `onboarding_get_state()` — campos aditivos

Se conservan todos los campos actuales. Se añaden:

```ts
type OnboardingState = {
  // ...campos 2.0.0-design.2 sin cambios...
  sessionState: 'SIGNED_OUT' | 'BLOCKED' | 'BOOTSTRAP' | 'ELIGIBLE' | 'READ_ONLY';
  temporaryAvatar: TemporaryAvatarVM;
  canParticipate: boolean;
  canInitiatePrivate: boolean;
};
```

Con temporal activo:

- `stage` sigue siendo `photo` (la foto real sigue pendiente).
- `requirements.photo.satisfied` sigue siendo `false`.
- `canComplete` sigue siendo `false`.
- `sessionState = 'ELIGIBLE'`.
- `canParticipate = true`.
- `canInitiatePrivate = false`.

Con temporal expirado:

- `stage = 'photo'`.
- `sessionState = 'READ_ONLY'`.
- `canParticipate = false`.
- `canInitiatePrivate = false`.

No se marca `complete` por tener temporal: `complete` es la foto real.

### 6.5 `onboarding_requirement_state` — sin cambios

`photo` sigue significando foto real. El temporal no falsea ese requisito. La participación temporal se expresa en `is_eligible`/`sessionState`, no marcando `photo` como cumplido.

### 6.6 `onboarding_complete` — sin cambios

Sigue exigiendo foto real y todos los requisitos. Un usuario temporal no completa incorporación; participa con el estado temporal.

---

## 7. Contrato de frontend

### 7.1 Estado de sesión

El contrato actual sólo distingue `bootstrap`/`eligible` en `AuthSession.status`. Un expirado no puede ser `bootstrap`, porque `EligibilityGate` lo enviaría a `/incorporacion` y le impediría leer.

Propuesta aditiva para la próxima versión del contrato (engineering-owned):

```ts
type AuthSession = {
  status: 'loading' | 'signed_out' | 'anonymous_denied'
        | 'bootstrap' | 'eligible' | 'read_only' | 'error';
  canParticipate: boolean;
  // ...
};
```

Reglas:

- `ELIGIBLE` → `status: 'eligible'`, `canParticipate: true`.
- `READ_ONLY` → `status: 'read_only'`, `canParticipate: false`.
- `BOOTSTRAP` → `status: 'bootstrap'`, `canParticipate: false`.
- `BLOCKED` → `status: 'read_only'` o un estado de bloqueo explícito; nunca `eligible`.

`sessionDestination` propuesto:

- `eligible` → `/ahora`
- `read_only` → `/ahora` (lectura)
- `bootstrap` → `/incorporacion`
- `signed_out` → `/entrar`

`EligibilityGate`:

- Rutas de negocio: permite `eligible` **y** `read_only`.
- Rutas de incorporación: permite `bootstrap`, `eligible` y `read_only` (el expirado debe poder subir foto).
- No decide participación: eso lo dice `canParticipate` y, en última instancia, el servidor.
- Un `read_only` puede abrir perfil, chat y OPIN; los botones de escritura se muestran deshabilitados con el motivo.

### 7.2 Estados visuales requeridos

| Estado requerido | Dónde | Copy mínimo |
|---|---|---|
| Elegir foto real | `/incorporacion/foto` | El existente: subir mi foto |
| Elegir avatar temporal | incorporación/perfil | "Elige un avatar temporal" + "Podrás usarlo durante 24 horas. Después necesitarás una foto real para seguir participando." |
| Tiempo restante | cabecera/perfil/incorporación | "Avatar temporal · quedan 23 h 59 min" |
| Foto requerida para seguir participando | expirado | "Tu avatar temporal ha terminado. Puedes seguir leyendo, pero para participar necesitas subir una foto." |
| Privado requiere foto real | solicitud privada | "Para iniciar un chat privado necesitas una foto real." |
| Legacy sin perfil | autor histórico | Silueta permanente; sin enlace a perfil; `aria-label="Autor histórico sin perfil"` |

No se rediseña nada: se reutilizan tokens (`bg-brand-soft`, `text-fg`, `text-fg-muted`, `rounded-full`) y el componente `Avatar`.

### 7.3 50 variantes

El servidor sólo guarda un entero `1..50`. El frontend lo mapea a un avatar sintético determinista:

- 10 familias de silueta: `circle`, `squircle`, `diamond`, `shield`, `drop`, `hex`, `star`, `wave`, `arch`, `petal`.
- 5 tintes de la paleta azul/blanco: `#E8F1FF`, `#D6E6FF`, `#BED6FF`, `#9CC1FF`, `#7AAEFF`.
- `variant = (familia - 1) * 5 + tinte`, con `familia 1..10`, `tinte 1..5`.
- ID visual: `temp-01` … `temp-50`.
- Render inline SVG; sin API externa, sin DiceBear remoto, sin imágenes que dependan de red.
- El badge visible dice `TEMPORAL`; nunca se presenta como foto real.

Variante por defecto: la calcula el servidor con los dos primeros bytes de `md5(profile_id)`; el cliente **no** la recalcula como autoridad. Si el servidor devuelve `variant: null` para un temporal (dato corrupto), el cliente usa `temp-01` sólo como fallback visual y no habilita participación por ello.

### 7.4 Puntos de integración mínimos

1. **Bootstrap autenticado:** tras aceptar la sesión, el shell llama `v2_touch_first_access()` una vez por `scopeRevision`; después `onboarding_get_state()`.
2. **Estado de sesión:** el adaptador usa `sessionState` del servidor; no infiere elegibilidad de la presencia de foto ni del temporizador local.
3. **`OnboardingState`:** añadir `sessionState`, `temporaryAvatar`, `canParticipate`, `canInitiatePrivate`.
4. **Avatar:** `PhotoPresentation`/`AuthorVM` necesitan una variante `temporary` con `variant`, `label`, `remainingSeconds`; o un `AvatarPresentation` equivalente. Engineering debe aprobar el cambio aditivo.
5. **Botones de participación:** `canComment`, `canReact`, `canSendChat`, `canPublish`, `canInitiatePrivate` vienen del servidor. El frontend puede ocultar/deshabilitar, pero el servidor rechaza igual.
6. **Countdown:** se calcula desde `expiresAt` para pintar; no decide elegibilidad. Al volver del background se refresca el estado; si el reloj local y el servidor discrepan, manda el servidor.
7. **Seguridad:** bloquear/reportar deben seguir disponibles en `read_only`; no se gatean por participación.
8. **No tocar** `src/contracts/` en esta gate: el contrato canónico es de engineering. La propuesta tipada vive en este documento.

### 7.5 Matriz de enforcement

| Superficie | Temporal activo | Expirado | Foto real |
|---|---|---|---|
| Chat público: enviar | `is_eligible` sí | RLS/`is_eligible` no | sí |
| OPIN: publicar | `is_eligible` sí | RLS no | sí |
| OPIN: comentar/reaccionar | `is_eligible` sí | RLS no | sí |
| OPIN/chat: leer | `can_read_content` sí | `can_read_content` sí | sí |
| Nuevo privado (`requests_send`) | trigger foto real **no** | trigger foto real **no** | sí |
| Privado existente: enviar | `is_eligible` sí | `is_eligible` no | sí |
| Perfil: ver | sí | sí | sí |
| Perfil: editar | permitido | permitido | permitido |
| Bloquear/reportar | sí | sí | sí |

---

## 8. Bloqueadores de integración

| ID | Bloqueador | Estado |
|---|---|---|
| TB-01 | QA no tiene `profile_temporary_avatars`; no hay canal SQL/DDL | **BLOQUEA ejecución QA**, no el diseño |
| TB-02 | `AuthSession.status` no tiene `read_only`; el gate actual redirige a incorporación | **BLOQUEA lectura de expirados en frontend** |
| TB-03 | La política SELECT de `opin_posts` en QA usa `is_eligible`; un expirado vería 0 filas | **BLOQUEA lectura OPIN** hasta aplicar el patch |
| TB-04 | El contrato canónico `2.0.0-design.2` no modela avatar temporal | **BLOQUEA integración tipada**; engineering debe aprobar versión aditiva |
| TB-05 | `onboarding_get_state`/`is_eligible` live deben reemplazarse en QA y certificarse | **PENDIENTE** |
| TB-06 | El trigger de privado debe aplicarse a `private_requests` live | **PENDIENTE** |
| TB-07 | Faltan assets/componente de las 50 variantes | **PENDIENTE de implementación visual**, no de contrato |
| TB-08 | No hay verificación de que el importador de Firebase no escriba `started_at` | **RIESGO**; el contrato lo prohíbe y el verificador lo comprueba |

Ninguno se resuelve en Producción en esta gate.

---

## 9. Lo que NO cambia

- `onboarding_requirement_state`: `photo` sigue siendo foto real.
- `onboarding_complete`: sigue exigiendo foto real.
- `onboarding_accept_policy_age`: sin cambios.
- `private_chat_send`: sin cambios; la conversación existente se rige por `is_eligible`.
- `profiles`: sin columnas nuevas; el reloj vive en su tabla.
- `auth.users`: sin cambios.
- Contenido histórico: sin reescritura, sin adopción de autoría.
- Producción: sin mutación.

---

## 10. Stop

Contrato entregado. No se aplicó a QA ni a Producción. No se modificó el frontend canónico. La implementación requiere aprobación de engineering y una gate de ejecución QA separada.

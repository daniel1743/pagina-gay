# CHACTIVO_V2 · AGENT 1 · QA + AUTH + PROFILE + PHOTO FOUNDATION

**Gate:** `CHACTIVO_V2_AGENT1_QA_AUTH_PROFILE_PHOTO_FOUNDATION`
**Rol:** `AGENT_1_IDENTITY_PROFILE_PHOTO` · **Modo:** `STRICT_PREFLIGHT_PLUS_ISOLATED_DESIGN`
**Fecha:** 2026-10-25 · **Estado:** DISEÑO Y CERTIFICACIÓN ÚNICAMENTE · **Detenido para revisión del owner**

---

## 0. Veredicto en una línea

La V2 tiene el contrato **completo** y la UI **completa** para registro, incorporación, foto obligatoria, desenfoque por defecto y revelado selectivo; **no tiene adaptador alguno** y el backend que haría seguras esas operaciones **no existe**. El entorno QA declarado **no es alcanzable**, por lo que no hay QA certificable hoy. La arquitectura segura está diseñada y verificada como código puro, sin tocar Producción, sin tocar QA, sin tocar el canónico.

---

## 1. Integridad

Recomputado al cierre de este gate sobre `v2-integration/approved` (solo lectura):

```
SOURCE_FILES               = 351
SOURCE_351_MANIFEST_SHA256 = dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23
ALL_FILES                  = 38321
FULL_TREE_DIGEST           = 9d73fb29b971e0ffcb7d5f6add7d867b9466e37d558415c230828e3033aca595
NEWEST_MTIME               = 2026-10-22T19:45:35.908Z
```

- `SOURCE_351_MANIFEST_SHA256` coincide con `integrity_reporting.source_manifest.expected_previous`.
- `FULL_TREE_DIGEST` **no** es la identidad del código fuente: incluye `node_modules/`, `.output/` y `.wrangler/`. Se reporta por separado, nunca como manifest.
- En este gate **no se escribió ni un byte** dentro de `approved/`. La única diferencia de árbol entre inicio y cierre es la ya conocida pre-existente (`.output/` + `.wrangler/deploy/config.json`, ambos generados), reflejada en los 38321 archivos.

**Divulgación de corrección:** en el gate anterior el recibo de preservación etiquetó por error el digest de árbol completo como si fuera el manifest de origen. Ya fue corregido en `v2-integration/preserved/chat-batch-02-20261025/receipt.json`, que ahora lleva los dos campos separados (`source_manifest_sha256` y `full_tree_digest` + `full_tree_digest_note`). Se repite aquí porque un recibo equivocado no se arregla en silencio.

---

## 2. Certificación del proyecto QA

### Veredicto: `QA_IDENTITY_UNVERIFIED`

**Referencia encontrada:** `tjigzcyoogmvdkivypym` (en `.env.qa.local` local; no impreso, no copiado).

| Comprobación | Resultado |
|---|---|
| ¿Distinto de Producción `uvggszuvxdrdbaaedqyr`? | **Sí** — los `ref` no coinciden |
| JWT anónimo: `role` / `ref` | `anon` / `tjigzcyoogmvdkivypym` — coherente consigo mismo |
| Host `tjigzcyoogmvdkivypym.supabase.co` | **ENOTFOUND** |
| Control `uvggszuvxdrdbaaedqyr.supabase.co` | 104.18.38.10 |
| Control `supabase.co` | 76.76.21.21 |

El DNS de la máquina funciona (dos controles resuelven). El proyecto QA **no resuelve**: está borrado, nunca existió, o la referencia es de otro proveedor/región. En consecuencia **no se pudo inspeccionar**: datos reales de usuarios, configuración de Auth, configuración de Storage, esquema/migraciones presentes, ni si es seguro reiniciarlo. No se mutó nada. No se imprimió ningún secreto (solo se decodificó el payload del JWT anónimo para leer `role` y `ref`).

**Por qué no es `QA_NOT_SAFE`:** no hay evidencia de peligro, hay imposibilidad de verificar. **Por qué no es `QA_CERTIFIED_SAFE_FOR_FUTURE_TESTING`:** no se puede certificar lo que no se puede alcanzar.

**Consecuencia operativa:** la preferencia `DEDICATED_SUPABASE_QA_PROJECT` sigue siendo la correcta, pero **hoy es insatisfacible**. No existe entorno donde ejecutar `EXPLICIT_QA_MUTATION_GATE`. Y Vercel Preview **no** es una alternativa: su runtime resolvería contra Producción.

---

## 3. Arquitectura de autenticación (decidido: HÍBRIDA)

Identidad objetivo: **Supabase Auth**. Firebase sigue siendo la identidad viva de la V1 legacy y **no se toca**. `firebase_identity.active_account_migration: FORBIDDEN` se respeta al pie de la letra: no se importan contraseñas, no se suplanta identidad, no se usa `user_migration_map` como puente de sesión. Un usuario V1 que quiera entrar a V2 **se registra de nuevo**.

### 3.1 Reparto de frontera por operación

| Operación (contrato) | Frontera | Motivo |
|---|---|---|
| `auth.signIn` / `auth.signUp` / `auth.signOut` / `auth.requestRecovery` / `auth.completeRecovery` | **Navegador** (cliente Supabase Auth, anon key) | Es exactamente para lo que existe el SDK; no expone privilegio |
| `auth.getState` | Navegador + `onboarding_snapshot()` | Sesión local + estado de servidor |
| `onboarding.getState` | **Navegador** → RPC `onboarding_snapshot()` | Devuelve hechos ya calculados |
| `onboarding.acceptPolicyAge` | **Navegador** → RPC (security definer) | RLS/RPC expresable; sin privilegio |
| `onboarding.complete` | **Navegador** → RPC `onboarding_finalize()` | Idempotente, valida versión de foto |
| `profile.getOwn` / `profile.get` | **Navegador** → RPC `profile_card()` | Banderas calculadas en servidor |
| `profile.updateOwn` | **Navegador**, UPDATE directo con RLS de columna | Sólo `display_name`, `bio`, `comuna` |
| `photo.getRules` | **Navegador** (constantes versionadas) | Sin datos sensibles |
| `photo.beginUpload` | **Navegador** → RPC `photo_begin_upload()` | Crea fila y ruta; el dueño sube a su carpeta |
| `photo.upload` | **Navegador** → Storage `profile-original` | Política INSERT del dueño en su propio `uid/` |
| `photo.getOperation` / `photo.cancel` | **Navegador** → RPC | Estado propio |
| `photo.activate` | **Servidor** (Vercel/Nitro, service role) | Requiere generar el derivado y verificar el original |
| `photo.readBlurred` | **Servidor** firma URL; navegador descarga | Sin política SELECT: solo URLs firmadas |
| `photo.requestReveal` / `respondReveal` / `cancelReveal` / `revokeReveal` / `listRevealRequests` | **Navegador** → RPC | State machine en BD, no en cliente |
| `photo.readOriginal` | **Servidor** | Comprueba grant y firma 60 s |
| CHAT2 / salas / presencia / notificaciones | **Navegador**, RLS | `BLOCKED_BY_AGENT_2` |

Claves privilegiadas: **jamás** en el navegador. El manifiesto de entorno ya lo declara (`privilegedKeysAllowedInClient: false`, `SUPABASE_SERVICE_ROLE_KEY` server-only).

---

## 4. Máquina de estados de incorporación

### 4.1 Los seis estados exigidos

| Estado | Condición verificable en servidor | `AuthSession.status` | `OnboardingState.stage` | Ruta |
|---|---|---|---|---|
| `signed_out` | sin JWT válido | `signed_out` | — | `/entrar` |
| `registered_incomplete` | JWT, `email_confirmed_at` nulo | `bootstrap` | `auth_confirmation` | `/incorporacion` |
| `profile_missing` | confirmado, falta `age`/política o `display_name`/`username` | `bootstrap` | `age_policy` | `/incorporacion` |
| `photo_missing` | perfil completo, sin versión `ready` | `bootstrap` | `photo` / `processing` | `/incorporacion/foto` |
| `onboarding_complete` | todo lo anterior + fila en `onboarding_completions` con la política vigente | `eligible` | `complete` | `/app` |
| `account_restricted` | `access_restricted = true` | `anonymous_denied` | `blocked` | aviso, sin acceso |

Transiciones: `signed_out → registered_incomplete → profile_missing → photo_missing → onboarding_complete`, con dos salidas laterales: `→ account_restricted` desde cualquier punto, y `photo_missing ↔ photo_missing{processing|failed}` (reintento). Ningún estado "salta" a `onboarding_complete` sin la fila de cierre.

### 4.2 La regla crítica: el incompleto no obtiene acceso, y no lo decide el cliente

Se aplica en **tres capas**, y la primera **no es** la de seguridad:

1. **UX** — `EligibilityGate` redirige a `/incorporacion`. Comodidad, no frontera.
2. **RLS** — las políticas de `messages`, `private_messages`, `opin_posts`, `opin_media`, `baul_media_objects`, salas, `notifications` y presencia deben **sustituirse** por `public.is_eligible(auth.uid()) and <condición original>`. Aviso explícito: **RLS es aditiva**; añadir una política permisiva al lado no restringe nada, hay que reemplazar la existente.
3. **RPC** — `profile_card`, `photo_blurred_path` y cualquier lectura nueva lanzan `ONBOARDING_REQUIRED` si `is_eligible(auth.uid())` es falso.

El adaptador puro `toSessionStatus()` replica la misma regla del lado cliente para que la UI no pueda mostrar un estado que el servidor no concedería: `eligible` **sólo** si `stage === 'complete'`.

---

## 5. Arquitectura segura de foto

### 5.1 Decisión: el derivado borroso se almacena aparte (SÍ)

Invariante: **poseer la representación borrosa nunca implica acceso al original.** Se cumple por construcción, no por CSS:

| | Original | Borroso |
|---|---|---|
| Bucket | `profile-original` (privado, 10 MB, jpeg/png/webp) | `profile-blurred` (privado, 4 MB, webp/jpeg) |
| Objeto | distinto | distinto, generado en servidor |
| Política SELECT | **ninguna** | **ninguna** |
| Quién lo lee | servidor con service role, tras `photo_authorize_original()` | servidor con service role, tras `photo_blurred_path()` |
| URL | firmada, 60 s | firmada, 300 s |
| URL pública | imposible (no hay política ni bucket público) | imposible |

Un `presentationHandle` es un hash opaco de `(version_id, version_no)`; quien lo tiene puede pedir el **borroso** si es elegible y no está bloqueado. El handle **no** autoriza el original: eso depende de una fila de grant vigente.

### 5.2 Relación objeto/versión

`profile_photo_versions`: `id`, `profile_id`, `version_no`, `state` (`pending_upload | processing | ready | failed | retired`), `original_bucket/path/mime/bytes`, `blurred_bucket/path/bytes`, marcas de tiempo. Garantías declarativas:

- `CHECK ready_requires_derivative` — no se puede estar `ready` sin derivado.
- Índice único parcial `profile_photo_one_ready` — una sola versión lista por perfil.
- `UNIQUE (original_bucket, original_path)` — una ruta no se reutiliza entre versiones.

### 5.3 Ciclo de vida y los casos exigidos

- **Reemplazo de foto:** `photo_activate` retira la versión lista anterior; un trigger invalida todo `pending`/`granted` de esa versión (`invalidated_reason = 'photo_replaced'`). Un grant viejo **nunca** sobrevive al reemplazo.
- **Bloqueo:** trigger sobre `blocks` invalida los reveals en ambas direcciones; `profile_card` devuelve `photo: none` y todas las banderas de interacción en `false`; `photo_blurred_path` lanza `FORBIDDEN`. Desbloquear **no** restaura nada: el owner debe volver a conceder.
- **Borrado de cuenta:** `profiles` cascadea a versiones, reveals y cierre. **Storage no cascadea** — la purga de objetos es un trabajo aparte y queda declarada como pendiente.
- **URL firmada obsoleta (riesgo residual aceptado):** una URL de original ya emitida sigue viva hasta su TTL aunque el grant se revoque en ese intervalo. Mitigación: TTL 60 s, sin caché, y registro de cada emisión (`read_original`) en la auditoría. No se puede eliminar; se documenta.

### 5.4 Decisiones todavía abiertas (marcadas, no inventadas)

1. **Motor de derivación**: Edge Function Deno vs. server function Nitro con `sharp`. Ambas respetan el diseño (proceso con service role escribe `profile-blurred`); elegir exige una prueba técnica real.
2. **TTL definitivos**: 60 s / 300 s son propuesta.
3. **Restauración tras desbloqueo**: propuesta = no restaurar.

---

## 6. Modelo de revelado / concesión

`photo_reveal_requests` está atada a **una** `photo_version_id` y **un** `viewer_profile_id`.

| Estado | Significado | Quién lo provoca | `canOpenOriginal` |
|---|---|---|---|
| `pending` | solicitado, esperando al dueño | viewer | no |
| `granted` | concedido, opcionalmente con `expires_at` | owner | sí (vigente, no bloqueado) |
| `rejected` | denegado | owner | no |
| `revoked` | retirado después de conceder | owner o viewer | no |
| `invalidated` | foto reemplazada o bloqueo | trigger | no |
| `expired` | pasó `expires_at` | tiempo | no |

- Índices únicos parciales: un `pending` por (owner, viewer, versión) y un `granted` por (owner, viewer, versión).
- `revision` en cada fila → el cliente siempre decide sobre una revisión esperada (sin carreras).
- `photo_reveal_events` registra `request | grant | reject | cancel | revoke | invalidate | read_original` con actor y revisión: **auditable**.
- `photo_authorize_original()` es la única puerta al original y **exige** `request.jwt.claim.role = service_role`; se le revoca el `EXECUTE` a `authenticated`.

**Los cuatro prohibidos, uno por uno:**

| Prohibido | Cómo se cumple |
|---|---|
| CSS blur como frontera de seguridad | El borroso es un objeto distinto generado en servidor. En la ruta V2 no hay CSS que oculte un original |
| Foto original pública | Bucket privado, sin política SELECT, sin URL pública |
| `sessionStorage` como autoridad | La autoridad son las filas; el cliente sólo pinta banderas calculadas |
| Permiso de revelado sólo en cliente | `canOpenOriginal` viene del servidor; el original lo sirve el servidor previa comprobación en BD |

---

## 7. Plan de migraciones (diseño; nada ejecutado)

Ubicación (fuera de Producción y fuera del canónico): `%TEMP%\chactivo-v2-agent1-20261025\migrations\drafts\`

| Archivo | Contenido |
|---|---|
| `README.md` | Advertencia de diseño, orden, decisiones abiertas |
| `001_photo_versions_and_storage.sql` | Buckets privados; `profile_photo_versions`; políticas de Storage (sólo INSERT/DELETE del dueño, **sin SELECT**); RPCs `photo_begin_upload`, `photo_mark_processing`, `photo_activate`, `photo_fail`, `photo_cancel` |
| `002_reveal_domain.sql` | `photo_reveal_requests`, `photo_reveal_events`, trigger de auditoría, invalidación por retiro de versión y por bloqueo, RPCs `photo_request_reveal`, `photo_respond_reveal`, `photo_cancel_reveal`, `photo_revoke_reveal`, `photo_authorize_original` |
| `003_onboarding_receipts_and_eligibility.sql` | `platform_settings`, `profiles.access_restricted`/`age_rule_version`, `onboarding_completions`, `is_eligible()`, RPCs `onboarding_accept_policy`, `onboarding_finalize`, `onboarding_snapshot`, `profile_card`, `photo_blurred_path`, y la lista de **sustituciones de política** comunitaria requeridas |
| `rollback.sql` | Orden inverso 003 → 002 → 001, incluida la purga de buckets |

Nota de honestidad técnica: **no se parsearon con un motor PostgreSQL**. No hay Docker y no hay servidor Supabase alcanzable; `psql` existe pero sin destino donde validar. La sintaxis está revisada a mano, no certificada por el motor. Eso corresponde al gate de ejecución.

Simplificación deliberada: **no** se creó una tabla de recibos por requisito. La política aceptada ya vive en `profiles`, la foto en `profile_photo_versions` y el perfil en `profiles`; duplicarlos sería una segunda fuente de verdad. Sólo se persiste el cierre (`onboarding_completions`), que es lo único no derivable.

---

## 8. Operaciones que YA existen en el contrato V2 (25)

Todas están declaradas en `src/contracts/ports.ts` y **todas** tienen `available: false` en `capabilities.json` (`0/102` disponibles).

| Pantalla / componente | Operaciones que necesita | Ya en contrato |
|---|---|---|
| `components/v2/AuthForms.tsx` | signIn, signUp, requestRecovery, completeRecovery | ✔ |
| `routes/entrar.tsx`, `crear-cuenta.tsx`, `recuperar.tsx`, `restablecer.tsx`, `auth/callback.tsx` | las 5 anteriores + getState | ✔ |
| `components/v2/EligibilityGate.tsx` | auth.getState | ✔ |
| `routes/incorporacion/index.tsx` | onboarding.getState, acceptPolicyAge, complete | ✔ |
| `routes/incorporacion/foto.tsx` + `components/v2/PhotoPipeline.tsx` | getState, photo.getRules, beginUpload, upload, getOperation, activate, cancel | ✔ (7) |
| `components/v2/PhotoPresentation.tsx` | photo.readBlurred, readOriginal, requestReveal | ✔ |
| `components/v2/RevealRequests.tsx` | photo.listRevealRequests | ✔ |
| `components/v2/RequestActions.tsx` | photo.respondReveal, cancelReveal, revokeReveal | ✔ |
| `routes/_app/perfil.tsx` | profile.getOwn, photo.readBlurred | ✔ |
| `routes/_app/u/$personId.tsx` | profile.get | ✔ |
| `components/v2/ProfileEditor.tsx` | profile.updateOwn | ✔ |
| `components/v2/ProfileHeader.tsx` | ninguno directo (recibe modelos) | ✔ |

**Conclusión:** no falta ninguna operación para que las pantallas funcionen. Lo que falta es la implementación detrás de cada una.

---

## 9. Operaciones que faltan (huecos reales, no bugs)

1. **Borrado de cuenta** — no hay operación ni ruta. Sin ella, el cascade de datos y la purga de Storage no tienen disparador de producto.
2. **Reenvío de confirmación de correo** — `auth.signUp` devuelve `confirmationRequired`, pero no hay `resendConfirmation`; quien no recibe el correo queda atascado en `registered_incomplete`.
3. **Notificación de restricción / apelación** — `account_restricted` sólo se manifiesta como `stage: 'blocked'`; el usuario no ve motivo ni vía.
4. **Cambio de contraseña con sesión activa** — `completeRecovery` cubre recuperación; no hay `auth.changePassword`.

Ninguna bloquea el primer gate localhost; las cuatro requieren decisión del owner sobre si entran en V2 o quedan fuera de alcance declarado.

---

## 10. Dependencias de Agent 2

Marcadas `BLOCKED_BY_AGENT_2` — identificadas, **no resueltas**:

| Dependencia | Por qué |
|---|---|
| Sustitución de políticas RLS en `messages`, `private_messages`, salas | Son superficies de CHAT2; el gate de elegibilidad debe integrarse en su RLS, no replicarse |
| `can_start_private_chat` | Depende de si existe hilo privado; lo calcula el port de chat privado |
| `requests.*` / `privateChat.*` / `rooms.*` | Reconciliación de reutilización de servicios CHAT2 |
| `presence.*` | Modelo de presencia propio de CHAT2 |
| `src/bridges/chat2/authBridge.js` | Es el puente legacy Firebase→chat; **no** puede ser el puente de identidad V2 |

No se ejecutó trabajo de contrato-reutilización de Agent 2. Sólo se identificó lo que Agent 1 necesita de él.

---

## 11. Piezas legacy

### Reutilizables como referencia de mecánica (nunca como autoridad)

| Archivo | Qué se reutiliza | Qué NO |
|---|---|---|
| `src/services/supabaseProfileService.js` | forma de las lecturas de perfil, campos esperados | sus consultas directas sin elegibilidad |
| `src/services/supabaseMediaService.js` | convención de rutas `uid/…`, tamaños | bucket público `avatars` |
| `src/services/photoUploadService.js` | secuencia de subida, validaciones de tamaño/tipo | ausencia de versión y de derivado |
| `src/services/r25SafeReadService.js` | patrón de lecturas seguras con timeout | — |
| `src/services/supabaseAuthService.js` | sólo la *forma* de las llamadas al SDK | su modelo de sesión como autoridad |

### NO reutilizables en ningún caso

- `src/contexts/SupabaseAuthProvider.jsx` + `supabaseAuthService` como identidad: la identidad viva es **Firebase** (`src/config/authProvider.js:23`).
- Desenfoque CSS (`ChatMessages.css:936-939`): es presentación sobre el original público — exactamente lo prohibido.
- Revelado por `sessionStorage` / memoria: autoridad en cliente.
- `media_objects` + bucket `avatars` público: puntero sin variantes ni privacidad.
- `user_migration_map` como puente de sesión Firebase→Supabase: prohibido por `active_account_migration: FORBIDDEN`.
- Las políticas RLS legacy (sólo `auth.uid()`): no conocen elegibilidad.

---

## 12. Preparación aislada realizada (Phase 5)

Workspace: `%TEMP%\chactivo-v2-agent1-20261025` (351 archivos fuente copiados del canónico; `node_modules` es un *junction* al workspace de chat02 — volátil, no es artefacto).

| Archivo | Naturaleza |
|---|---|
| `src/v2/adapters/supabase/profileMapping.ts` | Puro. `ProfileReadRow` → `ProfileVM`/`OwnProfileVM`/`PhotoPresentation` |
| `src/v2/adapters/supabase/onboardingState.ts` | Puro. `EligibilityInputs` → `OnboardingState` → `AuthSession.status` |
| `src/v2/adapters/supabase/revealDecision.ts` | Puro. Grant vigente/no vigente, versión, bloqueo, expiración |
| `src/test/agent1-foundation.test.ts` | 21 casos sobre los tres módulos |
| `migrations/drafts/*` | 4 archivos de diseño (§7) |

Comprobación fresca al cierre:

```
vitest run      → Test Files 20 passed (20) · Tests 224 passed (224)
tsgo --noEmit   → exit 0
```

Sin red, sin SDK instalado, sin Supabase, sin cambios en el canónico. `@supabase/supabase-js` no se instaló: el diseño es deliberadamente cero-dependencia hasta que exista QA alcanzable.

---

## 13. Gate propuesto: ejecución de migraciones en QA

**Nombre:** `CHACTIVO_V2_AGENT1_QA_MUTATION_GATE`
**Requisito:** `EXPLICIT_QA_MUTATION_GATE`

### Precondiciones (todas obligatorias)

1. Existe un proyecto QA **alcanzable**: host resuelve y `/auth/v1/settings` responde 200 con la clave anónima.
2. `ref` ≠ `uvggszuvxdrdbaaedqyr`, probado por tres vías: claim `ref` del JWT, `select current_database()` ejecutado una vez desde servidor, y ausencia del ref de Producción en cualquier configuración local.
3. QA **sin datos reales**: `count(*) = 0` en `profiles`, `messages`, `opin_posts`, `baul_cards` (consulta de sólo conteo, sin imprimir filas ni claves).
4. Respaldo lógico o snapshot tomado y verificado **antes** de aplicar.
5. Ejecución **manual** del owner (no hay canal SQL del agente), un archivo por vez.

### Secuencia y aceptación

`001` → verificar (2 buckets privados, tabla, 5 RPCs, 0 políticas SELECT en Storage) → `002` → verificar (2 tablas, 3 triggers, 5 RPCs, `photo_authorize_original` sin EXECUTE para `authenticated`) → `003` → verificar (`is_eligible`, `onboarding_snapshot`, `profile_card`, `photo_blurred_path`) → ensayo de `rollback.sql` en un clon.

### Matriz de aceptación (fixtures sintéticos)

| # | Escenario | Esperado |
|---|---|---|
| 1 | Usuario completo accede a `messages` | permitido |
| 2 | Usuario incompleto accede a `messages` | **denegado por RLS** |
| 3 | Viewer elegible lee `profile_card` de otro | `photo: blurred`, `canOpenOriginal: false` |
| 4 | Reveal `pending` | `revealState: pending`, sin acceso |
| 5 | Reveal `granted` vigente | servidor firma el original una vez, `read_original` auditado |
| 6 | Revocar grant | nueva petición denegada; URL previa muere en ≤60 s |
| 7 | Reemplazar foto | grants previos → `invalidated` |
| 8 | Bloquear | `photo: none`, `FORBIDDEN` en borroso y original |
| 9 | Cuenta restringida | `stage: blocked`, `is_eligible = false` |
| 10 | Llamar `photo_authorize_original` como `authenticated` | `FORBIDDEN` |
| 11 | SELECT directo a Storage como `authenticated` | denegado |
| 12 | `onboarding_finalize` con versión de foto obsoleta | `PHOTO_VERSION_CHANGED` |

Ningún PASS se emitirá sobre la aplicación legacy.

---

## 14. Primer gate implementable en localhost (exacto)

**Nombre:** `CHACTIVO_V2_AGENT1_LOCALHOST_AUTH_PROFILE_PHOTO_IMPLEMENTATION`

**Alcance mínimo:**
- Nuevo workspace aislado (no el canónico). Instalar `@supabase/supabase-js` **allí**.
- Implementar los adaptadores reales de las 25 operaciones contra el **QA certificado** de §13, con el adapter puro de este gate como proyección.
- Conectar `src/v2/runtime.tsx` a un adaptador real **detrás de una bandera explícita**, sin tocar el camino fail-closed por defecto.
- Recorrido completo en `localhost`: registro → confirmación → edad/política → perfil → foto → borroso → solicitar revelado → conceder → abrir original → revocar.
- Capturas del recorrido y registro de cada verificación.

**Fuera de alcance:** deploy, Vercel Preview como entorno de prueba (resolvería contra Producción), merge al canónico, activación de Auth en producción, cualquier escritura en `approved/`.

**Regla de localhost:** en **este** gate no se fabricó ningún cambio de localhost, porque no hay comportamiento implementado que mostrar. A partir de este gate, la revisión en localhost es **obligatoria**.

---

## 15. Lo que este gate NO hizo

- No mutó QA (inalcanzable) ni Producción.
- No creó usuarios, no subió fotos, no activó Auth.
- No instaló el SDK, no hizo peticiones de red.
- No modificó, integró ni commiteó nada del canónico Lovable.
- No resolvió ninguna dependencia de Agent 2.
- No ejecutó SQL en ningún motor.

**Detenido para revisión del owner.** Los tres puntos que requieren decisión antes de avanzar: (1) qué proyecto QA real se certificará; (2) motor de generación del derivado; (3) si los cuatro huecos de §9 entran en V2.

---

## 16. Decisiones del owner y paquete preparado

Gate `CHACTIVO_V2_AGENT1_FOUNDATION_DECISIONS_AND_DRAFT_PRESERVATION`. Resuelve los tres puntos de §15:

| Decisión | Valor |
|---|---|
| QA `tjigzcyoogmvdkivypym` | `REJECT_AS_UNVERIFIED` — no se usa ni se muta; hace falta un QA nuevo o verificado independientemente |
| Derivación de la foto | `NITRO_SERVER_FUNCTION_PLUS_SHARP` en Vercel; original privado, derivado en servidor, credenciales privilegiadas sólo dentro de la frontera |
| `resendConfirmation` | dentro de V2 · **P0** |
| Aviso de cuenta restringida | dentro de V2 · **P0** |
| Cambio de contraseña | dentro de V2 · **P1** |
| Borrado de cuenta | dentro de V2 · **PRE_PUBLIC_LAUNCH** |

Los cuatro huecos se registran en `operations.ts` como `PENDING_CONTRACT_ADDITIONS`, **fuera** de la tabla exhaustiva de 25: declararlos dentro habría exigido tocar el contrato congelado, y este gate no lo toca.

### 16.1 Paquete preservado

`v2-integration/preserved/agent1-auth-profile-photo-20261025/` — 18 archivos, verificación byte a byte, `SHA256SUMS.txt`, `manifest.json` y `receipt.json`. Todos los `.sql` llevan `STATUS: DESIGN_ONLY_NOT_EXECUTED` en la primera línea. El manifiesto y el recibo viven ahí; no se reproduce su hash aquí para no crear una referencia circular con este mismo informe.

### 16.2 Paquete de implementación (workspace aislado)

| Artefacto | Qué prueba |
|---|---|
| `src/v2/adapters/supabase/env.ts` | Rechaza claves privilegiadas en alcance cliente, `role` distinto de `anon`, `ref` que no casa con la URL y proyectos prohibidos |
| `errors.ts` | Traduce tokens y SQLSTATE al conjunto cerrado de `ErrorCode`; nunca devuelve texto de base de datos |
| `operations.ts` | Tabla **exhaustiva** de las 25 operaciones (compilación falla si el contrato añade una y la tabla no); original sólo en `photo.readOriginal`, frontera servidor |
| `session.ts` | Adaptador de sesión contra una interfaz estrecha `AuthClient`, sin SDK en la capa de app |
| `server/photoDerivation.ts` | Orquestación `markProcessing → download → inspect → blur → upload → activate`, con `fail()` saneado en toda ruta de error |
| `sdk/binding.ts` + `sdk/tsconfig.json` | **Prueba en tiempo de compilación** de que `supabase-js@2.118.0` satisface `AuthClient` (exit 0) |
| `src/test/agent1-adapter-contract.test.ts` | 26 casos sobre entorno, errores, tabla de operaciones, sesión y derivación |

`@supabase/supabase-js@2.118.0` está instalado **sólo** en `sdk/`, para la comprobación de tipos. La dependencia de la aplicación pertenece al Gate B.

Comprobaciones frescas: `vitest` 26/26 en el archivo nuevo (y 224/224 en la suite completa antes de añadirlo), `tsgo --noEmit` exit 0, y `tsgo -p sdk/tsconfig.json` exit 0.

### 16.3 Siguiente paso

Gate A (`QA_MUTATION_GATE`) permanece **bloqueado** hasta que exista un QA real certificado; el plan exacto está en `docs/QA_MIGRATION_TEST_PLAN.md` y `docs/IMPLEMENTATION_GATES.md`. Nada de esto se ha ejecutado.

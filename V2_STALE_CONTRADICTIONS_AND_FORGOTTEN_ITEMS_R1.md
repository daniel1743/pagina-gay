# V2 · CONTRADICCIONES OBSOLETAS Y ELEMENTOS OLVIDADOS — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · **Modo:** READ_ONLY · **Fecha:** 2026-10-29

**Regla de este documento:** cuando dos artefactos dicen cosas distintas, no se promedian ni se elige el más conveniente. Se declara cuál es el vigente, con la prueba (campo, valor, marca de tiempo), y se mide qué decisión quedó sin tomar.

---

## PARTE I · CONTRADICCIONES

### C-01 · El contrato está hash-roto (CRÍTICA)

| | |
|---|---|
| Copia canónica `v2-integration/capabilities.json` | SHA-256 `677f2ee8…`, 0 `CERTIFIED_AVAILABLE` |
| Copia embebida `approved/src/contracts/capabilities.json` | SHA-256 `aead91a5…`, **2** `CERTIFIED_AVAILABLE` (`photo.readBlurred`, `photo.readOriginal`) |
| Recibo `approved/delivery/CONTRACTS.sha256` | fija `677f2ee8…` |

Los otros 4 archivos de `src/contracts/` sí coinciden con su hash. **Sólo `capabilities.json` diverge.**

**Vigente:** ninguno. El recibo apunta a la copia canónica; el build usa la otra. **El frontend canónico se construye sobre un contrato que su propio recibo declara inválido.**

**Decisión pendiente:** ¿se certifica foto en el contrato canónico, o se revierte `approved` a 0? No la puede tomar un agente: certificar exige evidencia que el recibo no reconoce.

---

### C-02 · C06 — dos estados de la misma certificación

| Artefacto | Campo | Valor | mtime |
|---|---|---|---|
| `preserved/p0-qa-requests-recert-r1/REQUESTS_RECERT_RUN.json` | `flags.C06_STATUS` | `C06_BLOCKED_MISSING_PRODUCER` | **2026-10-28 19:54** |
| `preserved/p0-c06-private-request-notifications-r1/C06_RECERT_RUN.json` | `flags.C06_STATUS` | `C06_VERIFIED_IN_QA` | **2026-10-28 20:32** |

**Vigente:** el segundo (37 minutos después, supersede). La certificación es real: 43 checks, 0 fallos, `C06_VERIFIED_IN_QA`.

**Riesgo:** el primer artefacto **no está marcado como superado en su propio contenido**. Cualquier lector que abra el archivo viejo primero obtiene el estado opuesto. Ningún índice declara vigencia.

---

### C-03 · «No hay QA» vs «el QA canónico existe»

| Artefacto | Dice |
|---|---|
| `V2_P0_CANONICAL_BACKEND_NEW_QA_EXECUTION_AND_CERTIFICATION_R1.md:17,31` | `V2_P0_CANONICAL_BACKEND_QA_BLOCKED`, `QA_PROJECT_REF = NONE` |
| `CHACTIVO_SUPABASE_ENVIRONMENTS.json` | `qa.project_ref = lbabocnkvdxjuddbaarn`, `classification: QA_CANONICAL`, `source_of_truth: true` |
| `C06_RECERT_RUN.json` | `target = lbabocnkvdxjuddbaarn`, ejecutado |

**Vigente:** el manifiesto (2026-10-28, `gate: V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`). El QA **existe y responde** (13 tablas, 5 buckets, HTTP 200 en auth/storage/openapi).

**Lectura correcta:** «no hay QA *nuevo*» — el límite de 2 proyectos free bloqueó crear otro; el anterior seguía vivo. El documento confundió ambas cosas y esa frase contaminó varios informes.

---

### C-04 · Contenido del QA: vacío el 27, poblado el 28

| Artefacto | Campo | Valor | Fecha |
|---|---|---|---|
| `agent2-stage2-qa-temp-certification-20261027/QA_TEMPORARY_CERTIFICATION.json` | `inventory.public_tables` / `probed_tables.profiles` | `0` / `"ABSENT"` | 2026-10-27 |
| `p0-qa-differential-r1/tools/QA_DIFFERENTIAL_MATRIX.json` | `tables.profiles` | `"PRESENT_DIFFERENT"` | 2026-10-28 |
| `CHACTIVO_SUPABASE_ENVIRONMENTS.json` | `measured_2026_10_28.public_tables_via_postgrest` | `13` | 2026-10-28 |

**Vigente:** 13 tablas. El QA recibió el paquete diferencial entre el 27 y el 28. Cualquier informe que todavía describa el QA como vacío está obsoleto.

---

### C-05 · Ref de QA con un carácter de más (18 archivos)

La cadena `lbabocnkvdxjuddbaaarn` (21 caracteres) no es un proyecto. El manifiesto la registra explícitamente:

```json
"lbabocnkvdxjuddbaaarn": { "classification": "NOT_A_PROJECT_REF",
  "evidence": "21 caracteres; una ref válida tiene 20. Toda observación de NXDOMAIN hecha sobre esta cadena no prueba nada.",
  "rule": "NO_USAR_ES_UN_TYPO", "real_ref": "lbabocnkvdxjuddbaarn" }
```

**Pero sigue apareciendo en 18 archivos**, incluidos los vigentes `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md` y el SQL `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql`.

**Vigente:** `lbabocnkvdxjuddbaarn`. **Riesgo activo:** un script que tome la ref del registro maestro o del SQL apunta a un host inexistente. La corrección existe; la propagación no.

---

### C-06 · Production no corre Supabase Auth — corre Firebase (CRÍTICA)

`CH01_B01_FINAL_END_TO_END_CERTIFICATION.json`:

```json
"authentication": {
  "configuredProvider": "firebase",
  "reason": "VITE_AUTH_PROVIDER ausente en .env y .env.local ⇒ default contractual 'firebase'",
  "supabaseAuthMounted": false,
  "supabaseClientInitialized": true
}
```

Y dentro del mismo archivo, dos divergencias de entorno:

```
VITE_SUPABASE_AUTH_BRIDGE_ENABLED: "true (.env) / false (.env.local)"
VITE_CHACTIVO_IDENTITY_SOURCE:     "firebase (.env.local) · no usado en src/"
```

**Consecuencia:** el contrato V2 entero (`EXPECTED_SUPABASE_URL`, `service_role` server-only, `p_viewer_profile_id` desde el token) supone identidad Supabase. Production **no la tiene montada**. No es un blocker del registro maestro: es una **migración de proveedor de identidad** que ningún documento del camino crítico nombra.

---

### C-07 · Production no tiene los buckets que su propio cliente exige

```json
"storage": {
  "bucketsPresent": [{ "id": "user-media", "public": false, "usedByClient": false }],
  "bucketsRequiredByClient": [
    { "id": "avatars",       "status": "MISSING" },
    { "id": "chat-private",  "status": "MISSING" },
    { "id": "chat-public",   "status": "MISSING" },
    { "id": "card-media",    "status": "MISSING" }
  ],
  "status": "FAIL",
  "impact": "upload/sign de imágenes de chat y avatar fallan con NoSuchBucket"
}
```

**Correcto en el registro maestro:** «avatars no existe». **Incompleto:** tampoco existen los otros tres, y el cliente **V1 vivo** los requiere. Production tiene un fallo de subida de imágenes hoy, no sólo una carencia de V2.

QA, en cambio, tiene los 5: `profile-original`, `profile-blurred`, `card-media`, `chat-public`, `chat-private`. **El QA está mejor equipado que Production.**

---

### C-08 · Realtime en Production: BLOCKED

`CH01_B01_FINAL_END_TO_END_CERTIFICATION.json → realtime.status = "BLOCKED"`, con publicación existente (`messages`, `notifications`, `private_messages`, `room_presence`…) pero sin certificar y `crossUserLeakProven: false`.

**Contradice** cualquier informe que presente realtime como «listo tras un arreglo acotado». El sustrato publicado existe; la certificación de aislamiento no.

---

### C-09 · Stage A: dos recibos de Production opuestos

| Recibo | Estado |
|---|---|
| `R2_5_STAGE_A_PRODUCTION_APPLY_RECEIPT.json` | `STOP_CANDIDATE_GUARD_FAILURE_NO_COMMIT`, `production_mutations = 0` |
| `R2_5_STAGE_A_V3_PRODUCTION_APPLY_RECEIPT.json` | `R2_5_STAGE_A_APPLIED` |

**Vigente:** V3. El primero es un intento abortado. Ambos archivos conviven en la raíz sin índice de vigencia; el nombre no distingue el desenlace.

---

### C-10 · Notificaciones: 21/8/10 en el frontend, 15/7 en el contrato

| Fuente | Eventos | Categorías | Intents |
|---|---:|---:|---:|
| `approved/src/contracts/models.ts:101-117` | **15** | **7** | — |
| `approved/src/components/v2/notifications/taxonomy.ts` | **21** | **8** | **10** |

El propio archivo de taxonomía lo declara: el delta `N-FE-02` no está aplicado al contrato.

**Vigente:** ninguno. El frontend ya renderiza 21 eventos; el contrato sólo puede transportar 15. Seis eventos no tienen nombre legal en el contrato. **Decisión pendiente:** ampliar `models.ts` (cambio de contrato, requiere nuevo recibo) o recortar la UI.

---

### C-11 · `accountDeletion` excluida vs decisión del owner tomada

| Artefacto | Dice |
|---|---|
| `capabilities.json` | `accountDeletion: NOT_NEEDED_V2` |
| `D-ACCDEL-01` (aplicada) | Opción **A**, plazo de **7 días** |
| `approved/src/routes/_app/perfil.tsx:146-147` | Fila «Eliminar cuenta», `danger: true`, **sin `section`** → no interactiva, «Pendiente» |

**El contrato excluye algo que el owner ya decidió.** No es una contradicción de datos: es una decisión de producto tomada y no reflejada en el contrato. Mientras `NOT_NEEDED_V2` siga ahí, ningún implementador la construirá.

---

### C-12 · Versiones de contrato conviviendo

| Cadena | Apariciones |
|---|---:|
| `2.0.0-design.2` | 168 |
| `2.0.0-design.1` | 38 |
| `2.0.0-design.1-presentation.5` | 4 |
| `2.0.0-design.1-presentation.2` | 1 |

**Vigente:** `2.0.0-design.2` (rev `r7-design2-20261022.1`). Las 43 apariciones de `design.1` no están marcadas como obsoletas.

---

### C-13 · Manifiesto de Production detenido el 24 de octubre

| Artefacto | Fecha |
|---|---|
| `R2_5_STAGE_B2A_PRODUCTION_READONLY_BASELINE.json` | **2026-10-24 20:59** |
| `CHACTIVO_R2_5_STAGE_B2A_FULL_CATALOG_CAPTURE_OUTPUT.json` | 2026-10-24 15:11 |

**5 días de antigüedad** respecto a hoy. Production no tiene entrada de manifiesto para ningún artefacto posterior. Cualquier afirmación sobre el estado actual de Production se apoya en una foto de hace 5 días.

---

### C-14 · Despliegue declarado «no ejecutado»

`R2_5_STAGE_B_V2_RELEASE_BASELINE_MANIFEST.json`:

```json
"deploy_plan": { "executed": false }
```

y en `not_emitted`: `R2_5_STAGE_B_CALLER_MIGRATION_DEPLOYED`.

**Vigente:** V2 no está desplegado. Confirmado por dos vías independientes (`vercel.json` de raíz construye V1; este manifiesto declara `executed: false`).

---

### C-15 · `adminPrototype` excluida vs panel admin V1 vivo

El contrato la clasifica `NOT_NEEDED_V2`. El panel admin V1 sigue en producción y depende de `staff_memberships`. Exclusion en el contrato ≠ retirada del producto. Nada impide que ambos coexistan y nadie ha decidido cuál sobrevive.

---

### C-16 · `manifestDiff` con todos los contadores a cero

`CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:53`:

```json
"manifestDiff": { "expected": "CH01_A52_POST_STEP2_MANIFEST.json", "actual": "_post_close2.json",
  "total": 0, "sections": { "tables": 0, "columns": 0, "constraints": 0, "indexes": 0,
  "functions": 0, "policies": 0, "rls": 0, "realtime": 0, "tableGrants": 0, "triggers": 0 } }
```

**Cero diferencias en diez secciones** no prueba ausencia de drift: prueba que **no se comparó contenido**. El mismo archivo admite `limitations`: «sin canal SQL/PAT: `pg_policies`, `pg_proc`, `pg_publication_tables` no se pueden leer en vivo». Un `driftDetected: false` apoyado en una comparación vacía es un falso verde.

---

### C-17 · Afirmaciones «certificadas en QA» sin recibo

Ningún artefacto SQL de raíz declara `executed_in_qa: true`. Todos dicen `PREPARED_NOT_EXECUTED` o equivalente. La certificación conductual **sí** tiene recibos JSON (`FUNCTIONAL_RUN.json`, `REQUESTS_RECERT_RUN.json`, `C06_RECERT_RUN.json`, `behavioral_latest.json`), pero los **paquetes SQL** que las habilitaron no los tienen.

**Consecuencia:** se puede certificar *conducta* (lo hizo el QA) pero no *aplicación* (qué script la produjo). La cadena de custodia tiene un eslabón ausente entre el paquete y el resultado.

---

### C-18 · Moderación: 91/91 pero en local, no en QA

`preserved/moderation-staff-qa-r2-20261029/README.md`:

> «Ejecutado en un clúster **PostgreSQL 17.11 desechable** (`r2verif-pg`, puerto 55434), en local. **Ninguna sentencia se ejecutó contra QA ni Production.**»
> «Que el paquete esté aplicado en QA: **no lo está**.»

**Vigente:** `LOCAL_ONLY`. El paquete corrigió 4 defectos reales en código (AMD-01b, AMD-02b revocación, AMD-02b apelación, grants a `anon`), y ninguno de esos cuatro está aplicado en remoto. **Los cuatro defectos siguen vivos donde importa.**

---

## PARTE II · ELEMENTOS OLVIDADOS

> Criterio: existe, funcionó o existe a medias, y **no aparece en el contrato ni en el registro maestro**. No se propone implementarlos; se declara que están fuera de la contabilidad.

### O-01 · Chat anónimo y foro anónimo (V1, activos)

| Archivo | Estado |
|---|---|
| `src/pages/AnonymousChatPage.jsx` | existe |
| `src/pages/AnonymousForumPage.jsx` | existe, con ruta |
| `src/pages/ForumThreadDetailPage.jsx` | existe |

El contrato V2 clasifica `forum` como `NOT_NEEDED_V2`. El foro anónimo no es una maqueta: tiene página, hilo y detalle. **Si V2 sustituye a V1, desaparece un producto entero sin decisión registrada.**

### O-02 · Vertical `/hetero` completa (V1, activa, indexable)

`src/App.jsx:390-395` y siguientes: `/hetero`, `/hetero/chat`, `/hetero/amistad`, y variantes con barra final, cada una con `HeteroLandingPage` y variante propia. El vertical aparece también en 5+ componentes de navegación.

**V2 no lo menciona en ningún lugar**: ni contrato, ni rutas públicas (`public-routes.json` tiene 14 rutas, ninguna es `/hetero`), ni sitemap. Si V2 entra, seis URLs indexables desaparecen y el producto pierde un segmento entero.

### O-03 · Publicidad destacada, activa en V1

`src/pages/ChatPage.jsx:37,8248` monta `FeaturedChannelsColumn` (`src/components/featured/FeaturedChannelsColumn.jsx`, 241 líneas). El contrato clasifica `featuredAds` como `NOT_NEEDED_V2`.

Es el único módulo del producto que **genera ingresos** y no tiene contrapartida en V2 ni decisión de retirada documentada.

### O-04 · Premium / Pase

`src/components/landing/PremiumCTA.jsx` sigue en la landing V1 (y está en el working tree modificado, según `git status`). El contrato excluye `paidVerification` y no tiene operación de suscripción. El Pase se menciona en documentos del prototipo como concepto y no existe como capacidad.

**Estado:** presencia visual sin capacidad de negocio. Nadie ha decidido si se retira o se construye.

### O-05 · Salas por intención

**`UNVERIFIED`.** No se encontraron cadenas de «intención» ni de intención de sala en `LobbyPage.new.jsx`, `src/components/lobby/` ni `RoomsModal.jsx`. Un informe previo la listó como funcionalidad olvidada; **la evidencia del repo no la sostiene**. Se deja registrada como no verificada, no como existente.

### O-06 · Módulos V1 huérfanos

`events` (`EventoBanner`, `EventReminderPopup`) y `gaming` (`GamingLandingPage`) existen como código y no tienen operación en el contrato; `gaming` no tiene ruta en `public-routes.json`. No están muertos en el repo; sí están fuera de V2.

### O-07 · Seis proyectos Supabase en el manifiesto

`CHACTIVO_SUPABASE_ENVIRONMENTS.json` enumera, además del canónico de Production y el de QA:

| Ref | Clasificación |
|---|---|
| `mlinfiuhkxdhlveflbkj` | `OTHER_PROJECT_NOT_CHACTIVO` — **producción de otro producto**; su `.env.qa` la etiquetaba como `PRODUCTION_PROJECT_REF` |
| `ybvhmbokwobvcrwffwyt` | `UNKNOWN_DO_NOT_TOUCH` |
| `tjigzcyoogmvdkivypym` | `LEGACY_QA_DUPLICATE`, `REMOVED_404` |
| `lbabocnkvdxjuddbaaarn` | `NOT_A_PROJECT_REF` (typo) |

El manifiesto lo hace bien. **Lo olvidado es el cruce de entornos**: un `.env.qa` de otro producto apuntaba a una producción. Es el mismo patrón que causó el incidente de notificaciones en Production.

### O-08 · Soporte por tickets

`tickets` aparece en `p0_objects.not_needed` de la certificación temporal y **no existe en `QA_DIFFERENTIAL_MATRIX.json`**. Sólo V1: `supabase/migrations/202608270018_tickets.sql`. El contrato de soporte V2 (3 categorías, consola) no tiene sustrato en QA ni en Production. **Estado: `UNKNOWN`.**

### O-09 · Archivo OPIN histórico

`tables.opin_posts` = `PRESENT_COMPATIBLE` en QA. **Cero llamadas a OPIN** en `FUNCTIONAL_RUN`, `REQUESTS_RECERT_RUN` y `C06_RECERT_RUN`. Hay esquema, no hay migración, no hay verificación. El corpus histórico de OPIN existe y no tiene destino decidido más allá de «se migra».

---

## PARTE III · LO QUE ESTE DOCUMENTO NO AFIRMA

- **No** afirma que existan más contradicciones que las 18 de arriba; hay superficies que no se midieron (el contenido de `preserved/` en su totalidad, los 132 SQL preservados uno a uno).
- **No** afirma que las contradicciones sean errores de quien las escribió. La mayoría son **supersesiones normales sin índice de vigencia**: el artefacto nuevo es correcto y el viejo sigue en la raíz diciendo lo contrario.
- **No** propone correcciones. El gate prohíbe modificar.
- **No** usa «certificado» para nada que no tenga un recibo con campo explícito.

---

## VEREDICTO

**`STALE_CONTRADICTION_COUNT = 18`** (7 críticas: C-01, C-02, C-06, C-07, C-08, C-10, C-17).
**`FORGOTTEN_ITEM_COUNT = 9`** (1 `UNVERIFIED`, 8 medidas).

El problema dominante no es que alguien se equivocara: es que **el repositorio no tiene índice de vigencia**. Los artefactos se acumulan con nombres que no dicen cuándo fueron superados, y dos de las contradicciones más graves (C-01, C-06) no son documentales sino de **sistema**: el contrato está hash-roto y Production no corre el proveedor de identidad que el contrato exige.

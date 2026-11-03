# V2 · MAPA DE IMPACTO DE LAS RESPUESTAS JURÍDICAS (R1)

**Gate:** `V2_LEGAL_COUNSEL_RESPONSE_IMPACT_MAP_R1`
**Rol:** AGENTE 3 NARANJA — LEGAL GOVERNANCE / IMPACT MAPPING
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL. NO backend. NO Production. NO deploy. NO git add / commit / push.
NO se modifica `v2-integration/approved`, ni contratos, ni textos legales.
NO se responde ninguna de las 15 preguntas. NO se inventa ninguna respuesta.
NO se reabre ninguna decisión del owner.
```

**Qué es.** Para cada una de las 15 preguntas del paquete jurídico: qué estado
tiene hoy, qué riesgos toca, qué documento, qué pantalla y qué capacidad
cambiarían, y **cuál sería el siguiente gate** en cada una de las cuatro
respuestas posibles. Nada más.

**Qué no es.** No diseña la solución. Cuando el abogado responda, este mapa dice
**dónde mirar**, no **qué hacer**.

---

## §0 · Vocabulario, fijado antes de usar

| TÉRMINO | SIGNIFICADO EXACTO |
|---|---|
| `COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH` | sin la respuesta no se puede abrir el switch |
| `OWNER_SETUP_BEFORE_PUBLIC_SWITCH` | depende de un acto del owner (buzón, consola), no de una decisión |
| `ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH` | depende de código que no existe, aunque el abogado responda |
| `SAFE_TO_DEFER_POSTLAUNCH` | puede decidirse después de lanzar sin incumplir nada |
| `UNKNOWN` | no hay evidencia suficiente para clasificar |

```
PUBLIC_SWITCH = el paso D-LAUNCH-03: sustituir la build servida por V2.
PUBLICAR      = poner el texto legal real en /legal/*.  Hoy son placeholders.
```

**Superficies reales medidas para este mapa** (`v2-integration/approved/src/routes`):

| RUTA | QUÉ ES HOY |
|---|---|
| `/legal/terminos` | placeholder — «Texto en preparación» (`legal/$slug.tsx:19-24`) |
| `/legal/privacidad` | placeholder — «Texto en preparación» (`:25-31`) |
| `/legal/normas` | placeholder — «La versión definitiva está en preparación» (`:32-38`) |
| `/legal/seguridad` | placeholder — «Contenido en preparación» (`:39-44`) |
| `/normas-comunidad` | ruta heredada (`D-02 = A`: redirige a `/legal/normas`) |
| `/ajustes/privacidad` | ajustes de privacidad (`ajustes/$section.tsx:14`) |
| `/ajustes/{notificaciones,bloqueos,apariencia}` | **no existe** sección «cuenta» · **no hay botón de baja** |
| `/incorporacion` | atestación 18+ y aceptación (`incorporacion/index.tsx:84,94,105`) |
| `/incorporacion/foto` | foto de perfil |
| `/soporte` | tickets |

---

## §1 · Las 15 fichas

### `Q-01` · Identificación publicable del responsable

```
STATUS                  COUNSEL_PENDING · OI-01 parcial (falta tax id y domicilio publicable)
RISK_IDS_AFFECTED       R-10 (datos del owner) · R-11 (abogacía) · R-14 (switch)
OWNER_DECISIONS         D-LEG-02 = B (ley del domicilio) · COMPANY_CONSTITUTED = NO
LEGAL_DOCUMENTS         B1 §1 · B2 §1 §4.3 §8.2 §14 · B3 §14  (8 bloques en 3 archivos)
FRONTEND_SURFACES       /legal/terminos · /legal/privacidad · /legal/normas
                        /incorporacion (muestra versión del documento aceptado)
BACKEND_CAPABILITIES    onboarding.acceptPolicyAge (versiones) · sin cambio esperado
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  YES   (OS-02)
ANSWER_TYPE             WORDING + DISCLOSURE_REQUIREMENT
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_TEXT_PUBLICATION_R1 (redactar los 8 bloques)
IF_COUNSEL_SAYS_NO         → V2_LEGAL_CONTACT_ONLY_IDENTITY_R1 (¿basta un canal?)
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_OWNER_DATA_RECONCILIATION_R3 (volver a OI-01)
IF_COUNSEL_CANNOT_CONCLUDE → R-10 sigue abierto · R-11 sigue abierto · sin gate nuevo
```

### `Q-02` · Ley aplicable y tribunales

```
STATUS                  COUNSEL_PENDING · redacción bloqueada por OI-01
RISK_IDS_AFFECTED       R-11
OWNER_DECISIONS         D-LEG-02 = B (sin arbitraje como vía principal)
LEGAL_DOCUMENTS         B1 §16
FRONTEND_SURFACES       /legal/terminos
BACKEND_CAPABILITIES    ninguna
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             WORDING
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_TEXT_PUBLICATION_R1
IF_COUNSEL_SAYS_NO         → CONFLICT_REQUIRES_OWNER (choca con D-LEG-02 = B)
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_JURISDICTION_CLAUSE_R1
IF_COUNSEL_CANNOT_CONCLUDE → B1 §16 queda bloqueado · sin gate nuevo
```

### `Q-03` · Base jurídica de 22 categorías

```
STATUS                  COUNSEL_PENDING · ninguna categoría calificada
RISK_IDS_AFFECTED       R-11
OWNER_DECISIONS         ninguna — el owner no puede decidir esto
LEGAL_DOCUMENTS         B2 (inventario completo, C-01…C-22)
FRONTEND_SURFACES       /legal/privacidad
BACKEND_CAPABILITIES    todas las tablas de datos del contrato
PRODUCTION_DEPENDENCY   YES  (la base depende del tratamiento real)
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             LEGAL_STANDARD
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_BASIS_MATRIX_R1 (tabla por categoría)
IF_COUNSEL_SAYS_NO         → no aplica: no es una pregunta de sí/no
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_DATA_INVENTORY_RECONCILIATION_R1 (22 categorías)
IF_COUNSEL_CANNOT_CONCLUDE → B2 no se publica · R-11 sigue abierto
```

### `Q-04` · Encargados y transferencias internacionales

```
STATUS                  COUNSEL_PENDING · OI-02 PARTIAL (8 proveedores, 2 con región)
RISK_IDS_AFFECTED       R-11 · R-13 (migración) · R-15 (buckets)
OWNER_DECISIONS         D-IDENTITY-PROVIDER = SUPABASE (frozen)
LEGAL_DOCUMENTS         B2 §4.3 · B2 §8.2
FRONTEND_SURFACES       /legal/privacidad
                        (si se sirve V1: GA4, Cloudinary, DiceBear, Google Fonts)
BACKEND_CAPABILITIES    photo.* (12) · supabase/functions/ai-moderate
PRODUCTION_DEPENDENCY   YES
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  YES   (OS-03, consolas de proveedores)
ANSWER_TYPE             DISCLOSURE_REQUIREMENT
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_PROVIDER_DISCLOSURE_R1 (tabla publicable)
IF_COUNSEL_SAYS_NO         → no aplica: no es sí/no
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_R3
IF_COUNSEL_CANNOT_CONCLUDE → OI-02 sigue PARTIAL · B2 no se publica
```

### `Q-05` · Cookies y analítica

```
STATUS                  COUNSEL_PENDING · contradicción medida y abierta
RISK_IDS_AFFECTED       R-09 (deriva de deploy: qué build se sirve) · R-11
OWNER_DECISIONS         D-PRIV-01 = APPROVED (autohospedaje de tipografía)
LEGAL_DOCUMENTS         B2 (apartado de cookies)
FRONTEND_SURFACES       ninguna hoy: no hay banner ni superficie de cookies en V2
                        V1 inyecta GA4 (index.html:187)
BACKEND_CAPABILITIES    ninguna
PRODUCTION_DEPENDENCY   YES  (depende de la build servida)
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             LEGAL_STANDARD + YES_NO (¿exige banner?)
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH
                        + ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH (medición)

IF_COUNSEL_SAYS_YES (exige)  → V2_COOKIE_CONSENT_SURFACE_R1 (capacidad nueva)
IF_COUNSEL_SAYS_NO  (no exige) → V2_LEGAL_TEXT_PUBLICATION_R1 (sólo redacción)
IF_COUNSEL_REQUIRES_CHANGE   → V2_BUILD_SERVED_MEASUREMENT_R1 (medir antes de redactar)
IF_COUNSEL_CANNOT_CONCLUDE   → el apartado de cookies no se publica
```

### `Q-06` · Plazos de conservación

```
STATUS                  COUNSEL_PENDING · 5 clases sin plazo · 1 con plazo · 1 indefinida
RISK_IDS_AFFECTED       R-11 · (purga: sin riesgo propio en el registro)
OWNER_DECISIONS         D-07 = B (siete clases, sin números) · D-MOD-06 (24/12 m)
LEGAL_DOCUMENTS         B2 §8 · B2 §14
FRONTEND_SURFACES       /legal/privacidad
BACKEND_CAPABILITIES    ninguna purga existe en el contrato
PRODUCTION_DEPENDENCY   YES  (publicar un plazo sin purga es peor que no publicarlo)
PUBLIC_SWITCH_DEPENDENCY NO  (la tabla no se publica mientras falte)
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             RETENTION_PERIOD
BLOCKER_CLASS           SAFE_TO_DEFER_POSTLAUNCH  (la tabla, no el derecho)
                          · el plazo sí es COUNSEL_REQUIRED antes de publicar tabla

IF_COUNSEL_SAYS_YES        → no aplica: son números, no sí/no
IF_COUNSEL_SAYS_NO         → no aplica
IF_COUNSEL_REQUIRES_CHANGE → V2_RETENTION_CLASSES_R2 (fijar plazos) + purga en ingeniería
IF_COUNSEL_CANNOT_CONCLUDE → la tabla no se publica · D-07 sigue sin números
```

### `Q-07` · Encuentros fuera de plataforma

```
STATUS                  COUNSEL_PENDING · redacción
RISK_IDS_AFFECTED       R-11
OWNER_DECISIONS         bloque D del contrato (prohíbe formular encuentros como inmunidad)
LEGAL_DOCUMENTS         B1 §4.2
FRONTEND_SURFACES       /legal/terminos
BACKEND_CAPABILITIES    ninguna
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             WORDING
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_TEXT_PUBLICATION_R1
IF_COUNSEL_SAYS_NO         → CONFLICT_REQUIRES_OWNER (si pide exención de responsabilidad)
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_ENCOUNTERS_CLAUSE_R1
IF_COUNSEL_CANNOT_CONCLUDE → B1 §4.2 bloqueado
```

### `Q-08` · Licencia de contenido

```
STATUS                  COUNSEL_PENDING · decisión cerrada, redacción no
RISK_IDS_AFFECTED       R-11
OWNER_DECISIONS         D-LEG-01 (lista cerrada permitido/prohibido)
LEGAL_DOCUMENTS         B1 §5
FRONTEND_SURFACES       /legal/terminos
BACKEND_CAPABILITIES    ninguna  (la licencia no cambia capacidades)
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             WORDING
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_LEGAL_TEXT_PUBLICATION_R1
IF_COUNSEL_SAYS_NO         → V2_LEGAL_LICENSE_CLAUSE_R1
IF_COUNSEL_REQUIRES_CHANGE → CONFLICT_REQUIRES_OWNER (la lista es decisión del owner)
IF_COUNSEL_CANNOT_CONCLUDE → B1 §5 bloqueado
```

### `Q-09` · Menores

```
STATUS                  COUNSEL_PENDING · la materia más sensible (LR-07)
RISK_IDS_AFFECTED       R-03 (AMD-13) · R-04A (moderación mínima)
OWNER_DECISIONS         D-LEG-04 (procedimiento) · D-LEG-05 = B (quién confirma)
LEGAL_DOCUMENTS         B2 §12 · B3 §3.5 · B4 §2.11
FRONTEND_SURFACES       /legal/normas · /legal/seguridad · /ajustes/bloqueos
                        denuncia en OPIN y chat
BACKEND_CAPABILITIES    safety.report · safety.block · safety.listOwnReports
                        (0 operaciones de moderación)
PRODUCTION_DEPENDENCY   YES
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             LEGAL_STANDARD + WORDING
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH
                        + ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH (AMD-13, borrado, R-04A)

IF_COUNSEL_SAYS_YES (el procedimiento basta) → V2_LEGAL_TEXT_PUBLICATION_R1
                                                + AMD-13 + R-04A en ingeniería
IF_COUNSEL_SAYS_NO  (exige más)   → V2_MINOR_PROTOCOL_DESIGN_R1
IF_COUNSEL_REQUIRES_CHANGE        → CONFLICT_REQUIRES_OWNER si pide cierre o remoción
                                    automática (prohibida por D-MOD-05 = A)
IF_COUNSEL_CANNOT_CONCLUDE        → B3 §3.5 no se publica · R-03 sigue COUNSEL_DEPENDENT
```

### `Q-10` · Baja de cuenta como requisito de lanzamiento

```
STATUS                  COUNSEL_DEPENDENT · `accountDeletion = NOT_NEEDED_V2`
RISK_IDS_AFFECTED       R-03 · R-14 (switch)
OWNER_DECISIONS         D-ACCDEL-01 = A · D-ACCDEL-02 = 7 DÍAS · D-ACCDEL-03
LEGAL_DOCUMENTS         B2 §12 · B3 §3.5
FRONTEND_SURFACES       /ajustes/privacidad (sin sección «cuenta», sin botón)
                        fail-closed medido
BACKEND_CAPABILITIES    accountDeletion (excluded · NOT_NEEDED_V2 · available: false)
                        AMD-13: dos FK impiden el efecto
PRODUCTION_DEPENDENCY   CONDITIONAL
PUBLIC_SWITCH_DEPENDENCY COUNSEL_DEPENDENT
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             YES_NO (¿requisito de lanzamiento?) + plazo si «no»
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH (como COUNSEL_DEPENDENT)

IF_COUNSEL_SAYS_YES (debe existir) → V2_ACCOUNT_DELETION_MVP_R1
                                      (contrato + AMD-13 + borrado de foto)
                                      R-03 pasa a P0 el mismo día
IF_COUNSEL_SAYS_NO  (puede ser por petición) → V2_SUPPORT_DELETION_FLOW_R1
                                      R-03 baja al backlog · D-ACCDEL-01 = A sigue SIN IMPLEMENTAR
IF_COUNSEL_REQUIRES_CHANGE          → CONFLICT_REQUIRES_OWNER si pide plazo distinto de 7 días
IF_COUNSEL_CANNOT_CONCLUDE          → R-03 sigue COUNSEL_DEPENDENT · sin gate nuevo
```

### `Q-11` · Borrado de foto y derivados

```
STATUS                  COUNSEL_PENDING · el objeto sobrevive a la baja
RISK_IDS_AFFECTED       R-02 (procesador de foto) · R-03
OWNER_DECISIONS         ninguna vigente: D-PHOTO-DERIV-01 fue rebajada a ingeniería
LEGAL_DOCUMENTS         B2 §12 · B3 §3.5
FRONTEND_SURFACES       /incorporacion/foto · /ajustes/privacidad
BACKEND_CAPABILITIES    photo.beginUpload/upload/activate/cancel (12 ops)
                        no existe operación de borrado del objeto
PRODUCTION_DEPENDENCY   YES
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             YES_NO + RETENTION_PERIOD
BLOCKER_CLASS           ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES (obligatorio)  → V2_PHOTO_HARD_DELETE_R1
IF_COUNSEL_SAYS_NO  (no obligatorio) → V2_LEGAL_TEXT_PUBLICATION_R1 (retirar la frase)
IF_COUNSEL_REQUIRES_CHANGE          → V2_PHOTO_DERIVATIVE_LIFECYCLE_R1
IF_COUNSEL_CANNOT_CONCLUDE          → la frase de borrado no se publica
```

### `Q-12` · Canal de privacidad

```
STATUS                  PENDING_SETUP · responsable humano resuelto, buzón no
RISK_IDS_AFFECTED       R-12 (buzón)
OWNER_DECISIONS         D-SUP-02 (no se publica un canal sin buzón verificado y atendido)
LEGAL_DOCUMENTS         B2 §8.2 · B3 §14
FRONTEND_SURFACES       /legal/privacidad · /soporte
BACKEND_CAPABILITIES    ninguna  (no hay operación de derechos)
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  YES   (OS-01)
ANSWER_TYPE             OWNER_SETUP
BLOCKER_CLASS           OWNER_SETUP_BEFORE_PUBLIC_SWITCH

IF_COUNSEL_SAYS_YES        → V2_PRIVACY_CHANNEL_PUBLICATION_R1
IF_COUNSEL_SAYS_NO         → no aplica: la pregunta es de forma, no de sí/no
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_RIGHTS_CHANNEL_R1
IF_COUNSEL_CANNOT_CONCLUDE → B2 §8.2 bloqueado · el buzón puede crearse igual
```

### `Q-13` · Preaviso de cambios materiales

```
STATUS                  COUNSEL_PENDING · plazo no fijado
RISK_IDS_AFFECTED       R-11
OWNER_DECISIONS         D-LEG-03 = A (versionado y constancias)
LEGAL_DOCUMENTS         B1 · B2 · B3 (cláusula de cambios)
FRONTEND_SURFACES       /legal/* · /ajustes/privacidad (constancias)
BACKEND_CAPABILITIES    onboarding.acceptPolicyAge (versiones) — ya permite ejecutar cualquier plazo
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY NO
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             RETENTION_PERIOD
BLOCKER_CLASS           SAFE_TO_DEFER_POSTLAUNCH

IF_COUNSEL_SAYS_YES        → no aplica: es un plazo
IF_COUNSEL_SAYS_NO         → no aplica
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_NOTICE_CLAUSE_R1
IF_COUNSEL_CANNOT_CONCLUDE → se publica sin plazo comprometido · sin gate nuevo
```

### `Q-14` · Comunicación a autoridades

```
STATUS                  COUNSEL_PENDING · el sistema no lo hace por decisión
RISK_IDS_AFFECTED       R-04B · R-11
OWNER_DECISIONS         D-MOD-05 = A (ninguna acción automática de cuenta)
LEGAL_DOCUMENTS         B3 §9.4 · B4
FRONTEND_SURFACES       /legal/seguridad
BACKEND_CAPABILITIES    ninguna, y por decisión no debe haberla
PRODUCTION_DEPENDENCY   NO
PUBLIC_SWITCH_DEPENDENCY NO
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             LEGAL_STANDARD
BLOCKER_CLASS           SAFE_TO_DEFER_POSTLAUNCH

IF_COUNSEL_SAYS_YES        → no aplica: son supuestos, no sí/no
IF_COUNSEL_SAYS_NO         → no aplica
IF_COUNSEL_REQUIRES_CHANGE → V2_LEGAL_AUTHORITIES_PROCEDURE_R1
IF_COUNSEL_CANNOT_CONCLUDE → B4 no se publica · sin gate nuevo
```

### `Q-15` · Estándar de diligencia de la moderación mínima

```
STATUS                  COUNSEL_PENDING · R-04A es P0 y no está construida
RISK_IDS_AFFECTED       R-04A (P0) · R-04B
OWNER_DECISIONS         D-MOD-05 = A (allow / review / block pre-publicación)
LEGAL_DOCUMENTS         B3 §3.5 · B3 §7
FRONTEND_SURFACES       composición de OPIN · chat · salas (publican contenido)
BACKEND_CAPABILITIES    0 operaciones de moderación de 102
                        (reports y moderation_actions existen como tablas)
PRODUCTION_DEPENDENCY   YES
PUBLIC_SWITCH_DEPENDENCY YES
OWNER_SETUP_DEPENDENCY  NO
ANSWER_TYPE             LEGAL_STANDARD
BLOCKER_CLASS           COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH
                        + ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH (R-04A)

IF_COUNSEL_SAYS_YES (suficiente) → V2_MODERATION_MINIMUM_LAUNCH_CONTRACT_R1
IF_COUNSEL_SAYS_NO  (exige más)  → CONFLICT_REQUIRES_OWNER si exige acción
                                    post-publicación o automática (prohibidas por D-MOD-05)
IF_COUNSEL_REQUIRES_CHANGE       → V2_MODERATION_SCOPE_RECONCILIATION_R1
IF_COUNSEL_CANNOT_CONCLUDE       → B3 §3.5 no se publica · R-04A sigue P0 sin construir
```

---

## §2 · Clasificación de la respuesta esperada

Una pregunta puede tener **dos tipos**: cuando la hay, el primero es el primario.

| `QUESTION` | `ANSWER_TYPE` |
|---|---|
| `Q-01` | **`WORDING`** + `DISCLOSURE_REQUIREMENT` |
| `Q-02` | **`WORDING`** |
| `Q-03` | **`LEGAL_STANDARD`** |
| `Q-04` | **`DISCLOSURE_REQUIREMENT`** |
| `Q-05` | **`LEGAL_STANDARD`** + `YES_NO` |
| `Q-06` | **`RETENTION_PERIOD`** |
| `Q-07` | **`WORDING`** |
| `Q-08` | **`WORDING`** |
| `Q-09` | **`LEGAL_STANDARD`** + `WORDING` |
| `Q-10` | **`YES_NO`** |
| `Q-11` | **`RETENTION_PERIOD`** + `YES_NO` |
| `Q-12` | **`OWNER_SETUP`** |
| `Q-13` | **`RETENTION_PERIOD`** |
| `Q-14` | **`LEGAL_STANDARD`** |
| `Q-15` | **`LEGAL_STANDARD`** |

```
WORDING                    = 4   (Q-01 Q-02 Q-07 Q-08)
LEGAL_STANDARD             = 5   (Q-03 Q-05 Q-09 Q-14 Q-15)
RETENTION_PERIOD           = 3   (Q-06 Q-11 Q-13)
DISCLOSURE_REQUIREMENT     = 1   (Q-04)
YES_NO                     = 1   (Q-10)
OWNER_SETUP                = 1   (Q-12)
COUNSEL_JUDGMENT           = 0
                           ---
                            15
```

Las preguntas con dos tipos (`Q-01`, `Q-05`, `Q-09`, `Q-11`) se deben contestar
en **dos partes separadas**: la parte de sí/no no se puede deducir de la parte de
redacción, y viceversa.

**Ninguna pregunta espera `COUNSEL_JUDGMENT` puro.** Todas admiten una respuesta
verificable; si el abogado devuelve una opinión sin forma de comprobarla, la
pregunta vuelve a `COUNSEL_PENDING` y no se marca como resuelta.

---

## §3 · Clasificación de bloqueo

| CLASE | PREGUNTAS | N |
|---|---|---|
| `COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH` | `Q-01` `Q-02` `Q-03` `Q-04` `Q-05` `Q-07` `Q-08` `Q-09` `Q-10` `Q-15` | **10** |
| `OWNER_SETUP_BEFORE_PUBLIC_SWITCH` | `Q-12` | **1** |
| `ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH` | `Q-11` | **1** |
| `SAFE_TO_DEFER_POSTLAUNCH` | `Q-06` `Q-13` `Q-14` | **3** |
| `UNKNOWN` | — | **0** |

**Conteos por dimensión** (no son una partición: una pregunta puede impactar en
varias):

```
QUESTIONS_WITH_PUBLIC_SWITCH_IMPACT  = 12   (todas menos Q-06, Q-13, Q-14)
QUESTIONS_WITH_ENGINEERING_IMPACT    = 5    (Q-05, Q-09, Q-10, Q-11, Q-15)
QUESTIONS_WITH_OWNER_SETUP_IMPACT    = 3    (Q-01, Q-04, Q-12)
QUESTIONS_WITH_LEGAL_TEXT_ONLY_IMPACT= 6    (Q-02, Q-03, Q-07, Q-08, Q-13, Q-14)
COUNSEL_QUESTIONS_MAPPED             = 15
```

---

## §4 · Conflictos ya detectados (antes de que llegue ninguna respuesta)

Un conflicto se registra aquí **sólo** si una respuesta jurídica plausible
chocaría con una decisión cerrada del owner. No se resuelven: se marcan.

| ID | CONFLICTO | LADOS | ESTADO HOY |
|---|---|---|---|
| **`C-1`** | Baja de cuenta | `accountDeletion = NOT_NEEDED_V2` (`capabilities.json:1087`) **contra** `D-ACCDEL-01 = A` (flujo propio en V2) | **abierto** — lo decide `Q-10` |
| **`C-2`** | Remoción automática ante menores | cualquier exigencia de cierre o retirada automática **contra** `D-MOD-05 = A` (`AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN`) | **latente** — lo dispara `Q-09` o `Q-15` |
| **`C-3`** | Cookies y analítica | `D-PRIV-01` + medición `ESSENTIAL_ONLY` **contra** GA4 vivo en la build V1 (`index.html:187`) | **abierto** — lo decide `Q-05` + medición |
| **`C-4`** | Borrado de derivado de foto | el texto promete borrar «la foto original y su derivado» **contra** `D-PHOTO-DERIV-01`, rebajada a ingeniería | **abierto** — lo decide `Q-11` |

```
CONFLICTS_ALREADY_DETECTED = 4
```

**Regla aplicada en todo el mapa:** si la respuesta del abogado exige algo que
una decisión del owner prohíbe, se marca `CONFLICT_REQUIRES_OWNER` y **no se
reinterpreta la decisión**. El árbitro es el owner, no el abogado y no este gate.

---

## §5 · Los 4 elementos del owner

Ninguno es una decisión de producto: son datos y accesos.

| ITEM | QUÉ FALTA | POR QUÉ SE NECESITA | DATO SENSIBLE | ¿SIN ABOGADO? | BLOQUEA SWITCH |
|---|---|---|---|---|---|
| **`OS-01`** | buzón verificado y atendido | sin canal no hay derecho ejercitable (`LR-08`); `D-SUP-02` impide publicar uno que no exista | `NO` | **`PARTIAL`** — se puede crear ya; la **forma y el plazo** los fija `Q-12` | **SÍ** |
| **`OS-02`** | identificación fiscal y domicilio **publicable** | 8 bloques de `B1`/`B2`/`B3` dependen de ello (`LR-01`) | **`YES`** — pero **no se solicita en este gate**; el owner ya declaró que no se registra RUT aquí | **`PARTIAL`** — el owner tiene el dato; **qué se publica** lo fija `Q-01` | **SÍ** |
| **`OS-03`** | consola de 5 proveedores para las regiones | 6 de 8 proveedores no tienen región verificable (`LR-09`) | `NO` | **`YES`** | **SÍ** |
| **`OS-04`** | evidencia de revocación de las 3 claves de IA | hoy es atestación, no verificación (`R-16`) | `NO` | **`YES`** | **SÍ** (producción) |

```
OWNER_SETUP_ITEMS = 4
SENSITIVE_PERSONAL_DATA_REQUESTED = NO   (OS-02 ya está declarado; no se pide nada nuevo)
```

---

## §6 · Lo que este mapa demuestra

| AFIRMACIÓN | VEREDICTO |
|---|---|
| «Responder las 15 preguntas desbloquea el lanzamiento» | **FALSO.** 5 de ellas exigen además código que no existe (`Q-09`, `Q-10`, `Q-11`, `Q-15`, `Q-05`) |
| «Todo es cuestión de redacción» | **FALSO.** 6 preguntas cambian texto; 5 cambian capacidades; 3 cambian datos del owner |
| «Las decisiones del owner ya resuelven el legal» | **FALSO.** `LR-01..LR-11` siguen abiertas; `D-ACCDEL-01 = A` no está implementado y `D-MOD-05 = A` no está construido |
| «Hay tiempo hasta el lanzamiento» | **FALSO para 10 preguntas.** Son `COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH` |

**La conclusión operativa:** el camino crítico no es «abogado → textos». Es
«abogado → textos **y** código en paralelo», porque `Q-09`, `Q-10`, `Q-11`, `Q-15`
y `Q-05` dependen de ingeniería que hoy no existe, y ninguna respuesta jurídica la
crea.

---

## §7 · Salida

```
COUNSEL_QUESTIONS_MAPPED                     = 15
QUESTIONS_WITH_PUBLIC_SWITCH_IMPACT          = 12
QUESTIONS_WITH_ENGINEERING_IMPACT            = 5    (Q-05 Q-09 Q-10 Q-11 Q-15)
QUESTIONS_WITH_OWNER_SETUP_IMPACT            = 3    (Q-01 Q-04 Q-12)
QUESTIONS_WITH_LEGAL_TEXT_ONLY_IMPACT        = 6    (Q-02 Q-03 Q-07 Q-08 Q-13 Q-14)

BLOCKER_DISTRIBUTION
  COUNSEL_REQUIRED_BEFORE_PUBLIC_SWITCH      = 10
  OWNER_SETUP_BEFORE_PUBLIC_SWITCH           = 1    (Q-12)
  ENGINEERING_REQUIRED_BEFORE_PUBLIC_SWITCH  = 1    (Q-11)
  SAFE_TO_DEFER_POSTLAUNCH                   = 3    (Q-06 Q-13 Q-14)
  UNKNOWN                                    = 0

CONFLICTS_ALREADY_DETECTED                   = 4    (C-1 baja · C-2 remoción automática
                                                     · C-3 cookies/GA4 · C-4 derivado)
OWNER_SETUP_ITEMS                            = 4    (OS-01..OS-04)
NEW_OWNER_DECISIONS_REQUIRED_NOW             = 0
APPROVED_TREE_CHANGED                        = NO
LEGAL_TEXT_CHANGED                           = NO
CONTRACT_CHANGED                             = NO
PRODUCTION_CHANGED                           = NO
SQL_EXECUTED                                 = NO
DEPLOY                                       = NO

VEREDICTO: V2_LEGAL_COUNSEL_RESPONSE_IMPACT_MAP_READY
```

**STOP.**

# V2_COOKIES_RETENTION_ACCOUNT_DELETION_OWNER_DECISION_PACKET_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / PRODUCT UX
**Fecha:** 2026-10-29
**Origen:** `V2_COOKIES_RETENTION_ACCOUNT_DELETION_RECONCILIATION_R1.md`
**Modo:** `OWNER_DECISION_PREP` → **`APPLIED` el 2026-10-29**. Las tres decisiones están tomadas por el owner y registradas abajo; **0 `PENDING`**. Cero SQL, cero backend, cero Production.

> **Resuelto.** `D-ACCDEL-01 = A`, `D-ACCDEL-02 = 7 DÍAS`, `D-PRIV-01 = APPROVED`. Las recomendaciones del agente se conservan como historia del packet; **en `D-ACCDEL-01` el owner eligió distinto de la recomendación** (`A` en lugar de `C`) y esa elección es la que vale. Detalle de la aplicación en `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md`.

**Decisiones nuevas:** 3 — `D-ACCDEL-01`, `D-ACCDEL-02` (condicional a la primera), `D-PRIV-01`.
**Decisiones existentes que este packet NO reabre:** `D-MOD-06` (24 / 12 meses), `D-07` (retención, `PENDING` en el packet legal), `D-SUP-01`, `D-SUP-02`, `D-PWA-01`.

---

## D-ACCDEL-01

| Campo | Contenido |
|---|---|
| `DECISION_ID` | `D-ACCDEL-01` |
| `QUESTION` | ¿La eliminación de cuenta vuelve al producto V2, y de qué forma? |
| `OPTIONS` | **A.** Sí, self-service con periodo de gracia y cancelación. **B.** Sí, self-service inmediata salvo retenciones legales/técnicas. **C.** No en el producto: supresión sólo vía soporte / ejecución manual. |
| `AGENT_RECOMMENDATION` | **C**, con una condición bloqueante explicada abajo. |
| `PRODUCT_IMPACT` | **C**: cero código en la app; la fila de `/perfil` sigue «Pendiente» y la supresión la ejecuta una persona. Exige un **canal de contacto operativo** y un runbook de operador con verificación de identidad. **A**: nueva vertical (programación de la baja, ventana de cancelación, aviso), la experiencia más completa, la más cara. **B**: sin ventana, pero exige definir **qué excepción sobrevive**, y eso es `D-07`, que está abierto. |
| `LEGAL_IMPACT` | El derecho de supresión tiene que ser **operable**, no sólo escrito. **C** sólo lo cumple si el canal existe: hoy no existe (`D-SUP-02` prohíbe publicar correo hasta verificar buzón; el canal de tickets no está certificado). **B** sin excepciones decididas es una promesa que la empresa no podría cumplir. **A** es la opción que menos depende de terceros. |
| `FRONTEND_IMPACT` | **C**: hoy ninguno. Cuando el canal exista, `/soporte` gana un motivo y la fila de `/perfil` pasa de «Pendiente» a enlace. **A/B**: contrato nuevo (`accountDeletion` deja de ser `NOT_NEEDED_V2`), ruta `/cuenta-eliminada`, confirmación de dos pasos y estado posterior. |
| `BACKEND_IMPACT` | **C**: un mecanismo de borrado **real** y verificable (`BC-09` del brief legal: hoy sin confirmar) y un proceso humano auditable. **A**: job programado, estado intermedio cancelable, avisos; vertical nueva para Agent 2. **B**: borrado en línea con excepciones por clase de dato. |
| `WHY_THIS_RECOMMENDATION` | Es la única opción **compatible con el manifiesto tal como está** (`accountDeletion = NOT_NEEDED_V2`), coincide con la recomendación ya emitida en el packet legal (`D-06 = C`), no abre la puerta de un solo sentido de la retención y es reversible: se puede pasar a A más adelante. |
| `BLOCKING_CONDITION` | Si el owner **no** certifica un canal de contacto antes del lanzamiento, la recomendación cambia a **A-mínima sin gracia** (baja inmediata salvo retenciones legales), porque un derecho no puede depender de un canal que no existe. Esta condición no es asesoría legal: es la consecuencia operativa de `D-SUP-02`. |
| `OWNER_DECISION` | **`A`** — 2026-10-29. La baja vuelve a V2 como flujo propio, **sin** depender de soporte. La recomendación `C` queda superada y con ella desaparece la condición bloqueante: el flujo ya no necesita un canal de contacto para existir. |

---

## D-ACCDEL-02

> Sólo aplica si `D-ACCDEL-01 = A`. Si se elige B o C, esta decisión **no se abre**.

| Campo | Contenido |
|---|---|
| `DECISION_ID` | `D-ACCDEL-02` |
| `QUESTION` | ¿Cuánto dura el periodo de gracia de una baja self-service, y cómo se cancela? |
| `OPTIONS` | **A.** Inmediata (0 días). **B.** 7 días. **C.** 14 días. **D.** 30 días. *En todas: la ventana debe poder cancelarse y debe avisarse de la fecha de ejecución.* |
| `AGENT_RECOMMENDATION` | **Ninguna todavía.** No propongo un número: la ventana depende de lo que el backend pueda **garantizar** (¿hay borrado real? `BC-09`; ¿se puede cancelar sin ambigüedad?) y de la obligación aplicable, que no es una decisión de producto. |
| `PRODUCT_IMPACT` | Una gracia corta reduce el riesgo de baja accidental mal resuelta; una gracia larga mantiene datos vivos más tiempo del que la persona cree. |
| `LEGAL_IMPACT` | La gracia **no** suspende el derecho: si se publica un plazo, tiene que ejecutarse. Es una de las dos puertas de un solo sentido del proyecto (junto con la retención). |
| `FRONTEND_IMPACT` | Estado intermedio en `/cuenta-eliminada` («baja programada, cancelar»), con fecha visible y sin contador engañoso. |
| `BACKEND_IMPACT` | Estado intermedio persistido, cancelación idempotente, ejecución programada y comprobable. |
| `OWNER_DECISION` | **`7 DÍAS`** (opción B) — 2026-10-29. Aplica porque `D-ACCDEL-01 = A`. La ventana es cancelable y la fecha de ejecución se muestra siempre; el número lo calcula el servidor, nunca el cliente. |

---

## D-PRIV-01

| Campo | Contenido |
|---|---|
| `DECISION_ID` | `D-PRIV-01` |
| `QUESTION` | ¿Se mantiene Google Fonts como origen de la tipografía, o se sirve Inter desde el propio dominio? |
| `OPTIONS` | **A.** Mantener Google Fonts y explicarlo en la política de privacidad. **B.** Servir Inter desde Chactivo (`public/` o `@fontsource`), eliminar los dos `preconnect` y la hoja externa. **C.** Mantener ahora y decidir después del lanzamiento. |
| `AGENT_RECOMMENDATION` | **B.** |
| `PRODUCT_IMPACT` | Ninguno visible: mismas familias y pesos (Inter 400–800). Sin cambio de paleta ni de jerarquía; la fidelidad al prototipo se mantiene si se copian exactamente esos pesos. |
| `LEGAL_IMPACT` | **B** elimina la única transferencia a un tercero que la política tendría que explicar (§A.3 del informe). Con A, la política tiene que declarar el proveedor, la finalidad y el país — contenido que hoy no existe y que depende de `OI-02` (proveedores/región, no aportado). |
| `FRONTEND_IMPACT` | **B**: dos `<link rel="preconnect">` y una hoja externa menos en `src/routes/__root.tsx:84-86`; los archivos de fuente entran al bundle estático; hay que revisar que `font-display` siga siendo el mismo para no provocar saltos de texto (CLS). |
| `BACKEND_IMPACT` | Ninguno. Los archivos son estáticos del propio sitio. |
| `OWNER_DECISION` | **`APPROVED`** (opción B) — 2026-10-29. **Aplicada en código** en este mismo gate: Inter variable servida desde `public/fonts/`, sin `preconnect` ni hoja externa. Ver `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md`. |

---

## Lo que este packet NO decide

- **No propone plazos de retención.** Siguen en `D-07` (`PENDING`) y en `D-MOD-06` (`24 / 12` meses, ya aprobada y sin cambios).
- **No decide si hace falta un banner de cookies.** No hace falta: la medición es `ESSENTIAL_ONLY` (§A del informe). Crear uno declararía un tratamiento inexistente.
- **No reabre** `D-SUP-01`, `D-SUP-02` ni `D-PWA-01`; los usa como restricciones.

**STOP.** Tres decisiones **resueltas por el owner** (`A` · `7 DÍAS` · `APPROVED`), 0 `PENDING`. Ninguna fue tomada por el agente. Cero SQL, cero Production, cero deploy.

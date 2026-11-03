# V2_ACCOUNT_DELETION_BACKEND_HANDOFF_REQUIREMENTS_R1

**De:** AGENTE 1 CIAN — FRONTEND V2
**Para:** AGENT 2 — BACKEND / AGENT 3 — SEGURIDAD Y MODERACIÓN
**Fecha:** 2026-10-29
**Origen:** `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1`
**Modo:** `REQUIREMENTS_ONLY`. **Este documento no define SQL, ni tablas, ni políticas, ni funciones.** No hay mutación de backend.

**Decisiones que implementa:** `D-ACCDEL-01 = A` · `D-ACCDEL-02 = 7 DÍAS` · (`D-PRIV-01` no tiene parte de backend).
**Decisiones que respeta sin tocar:** `D-MOD-06` (24 meses acciones/apelaciones/sanciones/membresías · 12 meses lecturas de contexto) y la primacía de `legal_hold`.

---

## 1. Estado del contrato hoy

| Hecho | Evidencia |
|---|---|
| `accountDeletion` es **una sola entrada** del manifiesto, no un dominio | `src/contracts/capabilities.json:1087` |
| Está clasificada `NOT_NEEDED_V2`, `available: false` | misma entrada |
| Su nota dice: «any future addition needs its own scope» | `missing` de esa entrada |
| El contrato tiene 102 operaciones y **ninguna** de borrado | recuento por grupos |
| `auth.signOut` **sí** existe | grupo `auth` |

**Consecuencia:** volver a V2 no es «activar» una operación apagada, es **añadir alcance**. Ese cambio de contrato es de ingeniería, no del agente. Este documento define qué tiene que existir para que ese alcance se pueda certificar.

---

## 2. Operaciones requeridas

| Operación | Cliente | Estado que produce | Idempotente |
|---|---|---|---|
| `accountDeletion.getStatus` | sí | lectura | sí (lectura) |
| `accountDeletion.request` | sí | `active → pending_deletion` | **sí**: si ya está pendiente, devuelve el estado existente sin reprogramar |
| `accountDeletion.cancel` | sí | `pending_deletion → active` | **sí**: cancelar dos veces no puede fallar de forma distinta ni mover fechas |
| `accountDeletion.execute` | **no** (`serverOnly`) | `pending_deletion → deleted` | **sí** |

`execute` sigue el patrón de `push.delivery.serverOnly`: existe en el manifiesto, pero **no es invocable desde el cliente**. Un cliente que puede disparar su propio borrado irreversible es una operación destructiva expuesta sin necesidad.

---

## 3. Modelo mínimo de estado

```
status:        'active' | 'pending_deletion' | 'deleted'
requestedAt:   ISO-8601 UTC | null
scheduledFor:  ISO-8601 UTC | null      // = requestedAt + 7 días exactos, calculado en servidor
cancelledAt:   ISO-8601 UTC | null      // última cancelación; no borra requestedAt
completedAt:   ISO-8601 UTC | null
```

Reglas del modelo:

1. **`scheduledFor` lo calcula sólo el servidor.** El cliente lo pinta tal cual. Si el cliente pudiera sumar 7 días, habría dos políticas de gracia y la escrita sería la del navegador.
2. **7 días son 7×24 h exactas desde `requestedAt`**, no «hasta el final del séptimo día natural». La diferencia entre ambas lecturas es de hasta 24 h y es justo el tipo de desfase que una persona descubre tarde.
3. `status` es la única verdad. `requestedAt`/`scheduledFor` nulos con `status = 'pending_deletion'` es un estado inválido y debe leerse como error, nunca como «sin fecha».
4. `cancelledAt` no se limpia al volver a `active`: sirve para auditoría. Un segundo `request` escribe un `requestedAt` nuevo.
5. Ningún campo se deriva de contenido del usuario (no hay «nombre en la pantalla de cierre»): la ruta pública `/cuenta-eliminada` no recibe datos personales.

---

## 4. Transiciones

```
            request                       execute (a scheduledFor)
  active ───────────► pending_deletion ───────────────────────► deleted
     ▲                     │
     └──── cancel ─────────┘
```

| Transición | Permiso | Rechazos que el frontend sabe mostrar |
|---|---|---|
| `request` desde `active` | sesión válida | `AUTH_REQUIRED` (con marca de reautenticación si se exige), `BACKEND_NOT_READY`, `FORBIDDEN` |
| `request` desde `pending_deletion` | — | no es error: devuelve el estado vigente |
| `cancel` desde `pending_deletion` | sesión válida | `CONFLICT` si ya se ejecutó (la ventana cerró) |
| `cancel` desde `active` | — | `CONFLICT` («no hay nada que cancelar»), no un éxito silencioso |
| `execute` | sólo servidor | se salta si hay `legal_hold`; no es un error de negocio |

**Nunca un éxito vacío.** Toda respuesta lleva `Result` con código y mensaje, como el resto del contrato: un `ok: true` sin estado devuelto obliga al frontend a inventar el estado siguiente.

---

## 5. Reautenticación (condicional)

- Si el backend exige confirmación de identidad antes de aceptar `request`, tiene que **declararlo en la respuesta**, con un marcador estable (p. ej. `reason: 'reauth_required'`), no con un texto libre.
- Hoy **no existe** operación de reautenticación en el contrato. Mientras no exista, el frontend muestra una pantalla honesta y sale (`V2_ACCOUNT_DELETION_FRONTEND_CONTRACT_R1.md`, paso 3). No se pinta un formulario de contraseña sin operación detrás.
- Si se decide exigirla, la operación nueva es de ingeniería y de este handoff, no del frontend.

---

## 6. Fronteras que el backend no puede mezclar

| Concepto | Qué hace | Plazo | Fuente |
|---|---|---|---|
| **Baja de cuenta** | cierra la cuenta de la persona | 7 días de ventana | `D-ACCDEL-01/02` (este gate) |
| **Retención de moderación** | conserva acciones, apelaciones, sanciones, lecturas de contexto | **24 meses** / **12 meses** | `D-MOD-06` — **no se toca** |
| **Legal hold** | impide ejecutar el borrado mientras exista | el que fije la obligación | `D-07`; prevalece sobre todo lo demás |
| **Archivo histórico OPIN** | oculta contenido sin borrarlo | sin decisión (`D-07`) | `ARCHIVAL_HIDE ≠ REMOVE`, ya fijado |

Reglas operativas:

1. **`execute` no borra un registro de moderación dentro de su plazo.** La baja cierra la cuenta; no reescribe el historial de una sanción.
2. **`legal_hold` gana.** Con hold activo, `execute` no corre; `getStatus` devuelve `pending_deletion` con `scheduledFor` vencido y el frontend muestra «Estamos terminando el proceso» (paso 6 del contrato de UI). El backend **no** debe inventar una fecha nueva.
3. **Ocultar no es borrar.** El archivo histórico puede seguir mostrando contenido con la autoría desvinculada del perfil; eso no es una baja incompleta.
4. **La baja no es una sanción.** `stage: 'blocked'` es el cierre por parte del servicio; `pending_deletion` es el cierre por parte de la persona. Son estados distintos y no pueden compartir campo.

---

## 7. Efectos sobre el resto del contrato

| Operación existente | Efecto tras `deleted` |
|---|---|
| `auth.getState` | **no** puede devolver `eligible`; la sesión deja de ser válida |
| `auth.signIn` con las credenciales de la cuenta borrada | rechazo explícito, no «usuario no existe» ambiguo |
| `auth.signUp` con el mismo correo | la decisión de si admite re-registro **no está tomada**; hoy es una pregunta abierta para el owner |
| `profile.getOwn` · `people.list` · `privateChat.*` · `requests.*` | no hay perfil que servir |
| `opin.*` | el contenido puede seguir en el archivo; la autoría ya no resuelve perfil |
| `safety.*` | reportes y blocks del actor borrado siguen su plazo de moderación |
| `notifications.*` | sin destinatario: no se generan avisos nuevos |

---

## 8. Criterios de certificación (lo que Agent 2 tiene que poder demostrar)

1. **Idempotencia real:** dos `request` seguidos devuelven **el mismo** `scheduledFor`; dos `cancel` seguidos no fallan distinto.
2. **Reloj único:** `scheduledFor − requestedAt` es exactamente 7×24 h en UTC, medido en servidor.
3. **Borde de ventana:** `cancel` en `scheduledFor − 1 s` funciona; en `scheduledFor + 1 s` falla con `CONFLICT`, no con éxito.
4. **Ejecución sin cliente:** `execute` no es invocable desde el cliente (el manifiesto lo declara `serverOnly`).
5. **Legal hold:** con hold activo, `execute` no completa y el estado sigue pendiente.
6. **Retención intacta:** tras `deleted`, los registros de moderación dentro de `D-MOD-06` siguen existiendo.
7. **Sesión:** tras `deleted`, `auth.getState` no devuelve `eligible`.
8. **Error nunca vacío:** toda respuesta de error lleva código y mensaje.
9. **Sin canal de cliente a Storage ni a tablas:** el frontend sigue hablando sólo por `ports`.

---

## 9. Lo que este handoff deliberadamente no incluye

- **Ningún SQL**, ni nombre de tabla, ni función, ni política, ni migración.
- **Ningún plazo de retención nuevo:** 7 días es la ventana de cancelación, no un plazo de conservación.
- **Ninguna decisión de re-registro** con el mismo correo, ni de exportación de datos: son decisiones separadas.
- **Ningún cambio de manifiesto** ejecutado por el agente: `capabilities.json` es de ingeniería y hoy sigue con `accountDeletion = NOT_NEEDED_V2`.

**STOP.** Sin SQL. Sin mutación de backend. Sin Production. Sin deploy.

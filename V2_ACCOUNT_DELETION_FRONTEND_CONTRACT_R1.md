# V2_ACCOUNT_DELETION_FRONTEND_CONTRACT_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY
**Fecha:** 2026-10-29
**Origen:** `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1`
**Modo:** `DESIGN_CONTRACT`. Cero SQL, cero backend, cero Production, cero deploy.

**Decisiones del owner que este contrato implementa:** `D-ACCDEL-01 = A` (la baja vuelve a V2 como flujo propio, no depende de soporte), `D-ACCDEL-02 = 7 DÍAS` (ventana cancelable), `D-PRIV-01 = APPROVED` (Inter servido desde el propio dominio, ya aplicado en código).

---

## 0. La regla que gobierna todo el contrato

**Mientras no existan operaciones certificadas, la baja no se muestra como algo que se puede hacer.**

Hoy `accountDeletion` está en el manifiesto como **una sola entrada** `NOT_NEEDED_V2`, `available: false`, con la nota «cualquier adición futura necesita su propio alcance» (`src/contracts/capabilities.json:1087`). El contrato tiene `auth.signOut` pero **ninguna** operación de borrado. Por tanto:

- La fila «Eliminar cuenta» de `/perfil` **no cambia**: sigue sin enlace, sin botón y con «Pendiente» (`src/routes/_app/perfil.tsx:147`, asegurado por `settings-legal-reconciliation.test.tsx:77-91`).
- **No se crean rutas todavía**, ni `/cuenta/eliminar` ni `/cuenta-eliminada`. Una ruta que existe y responde «no disponible» es peor que una ruta que no existe: la segunda no promete nada.
- Este documento es el contrato que se implementa **cuando** Agent 2 certifique las operaciones del handoff (`V2_ACCOUNT_DELETION_BACKEND_HANDOFF_REQUIREMENTS_R1.md`). Ninguna pantalla de aquí se adelanta a esa certificación.

La única pieza que sí se escribió en este gate es la de `D-PRIV-01` (tipografía), porque no depende del backend.

---

## 1. Superficies

| Superficie | Ruta | Layout | Sesión | `head` |
|---|---|---|---|---|
| Entrada | fila de `/perfil` → enlace | `_app` | sí (elegible) | heredado de `/perfil` |
| Flujo | `/cuenta/eliminar` | `_app` | sí (elegible) | `privateHead('Eliminar tu cuenta')` |
| Cierre | `/cuenta-eliminada` | raíz | **no** | `publicHead` + `noindex` |

`/cuenta-eliminada` va **fuera** de `_app` a propósito: después de la baja no hay sesión, y `EligibilityGate` exige `status === 'eligible'` para todo lo que cuelga de `_app`. Una pantalla de cierre detrás de un gate de sesión sólo la vería quien ya no la necesita.

---

## 2. Las diez etapas

### Paso 1 — Entrada desde Perfil/Ajustes

- La fila «Eliminar cuenta» del bloque Ajustes de `/perfil` es la única entrada. Deja de ser `<div>` con «Pendiente» y pasa a `<Link to="/cuenta/eliminar">` **sólo** cuando `accountDeletion.getStatus` esté certificada `available: true`.
- Se conserva el icono `Trash2Icon`, el tono `danger` y el subtítulo actual: «Cerrar la cuenta y qué ocurre con tus datos». El subtítulo describe el tema, no anuncia mecánica.
- No hay entrada desde el menú de cuenta ni desde `/soporte`: la baja es una acción de ajustes, no una petición de soporte (`D-ACCDEL-01 = A` rompe expresamente esa asociación).

### Paso 2 — Consecuencias (estado `active`)

`/cuenta/eliminar`, `<h1>Eliminar tu cuenta</h1>`. Tres bloques con `<h2>`, en este orden:

| Bloque | Texto exacto |
|---|---|
| Qué se elimina | «Se elimina tu perfil (nombre, descripción y ciudad), tus fotos, tus conversaciones privadas y tus solicitudes de chat. Tus publicaciones en OPIN dejan de estar visibles.» |
| Qué puede conservarse | «Hay registros que podemos conservar aunque cierres la cuenta: denuncias, sanciones y apelaciones durante los plazos de moderación; lo que la ley nos obligue a guardar; y el archivo histórico de OPIN, donde tu contenido puede seguir apareciendo sin tu perfil.» |
| Cuánto tarda | «Tu cuenta se elimina **7 días después** de que lo pidas. Durante ese plazo puedes cancelar y todo vuelve a como estaba. Pasados los 7 días no se puede deshacer.» |

**Regla de copy, no negociable:** nunca «todos tus datos», nunca «borrado inmediato», nunca «borrado definitivo de todo». La baja **no** borra los registros que la moderación o la ley conservan, y el texto lo dice antes de pedir la confirmación, no después.

El número 7 se pinta desde `scheduledFor` que devuelve el servidor. La pantalla **nunca** calcula `requestedAt + 7 días` por su cuenta: si lo hiciera, habría dos políticas de gracia y la del cliente sería la que la persona lee.

### Paso 3 — Reautenticación, sólo si el backend la exige

El contrato actual no tiene operación de reautenticación. Por eso esta etapa es **condicional y fail-closed**:

- Si `accountDeletion.request` responde `AUTH_REQUIRED` con la marca `reauthRequired`, la pantalla muestra un bloque honesto: «Por seguridad necesitamos confirmar que eres tú antes de continuar.» con salida a `/perfil`.
- **Nunca** se pinta un campo de contraseña que no tenga operación detrás. Un formulario que no puede validar nada entrena a la persona a entregar su contraseña a una caja muerta.

### Paso 4 — Confirmación explícita

`ConfirmDialog` (`src/components/v2/ui/ConfirmDialog.tsx`), `tone="danger"`, `size="sm"`:

- **Título:** «¿Programar la eliminación de tu cuenta?»
- **Cuerpo:** una casilla obligatoria con etiqueta visible: «Entiendo qué se elimina y qué puede conservarse.»
- **Confirmar (deshabilitado hasta marcar la casilla):** «Programar eliminación»
- **Cancelar:** «Cancelar»
- El botón **no** dice «Eliminar»: durante los 7 días no se elimina nada. Decir «Eliminar» y luego no eliminar es la mentira más barata de este flujo.

Mientras trabaja: `workingLabel="Programando…"`, el modal no se cierra y la casilla no se puede desmarcar. Si falla, `ConfirmDialog` ya pinta `role="alert"` con «No pudimos completar la acción…» (`:66-71`); el texto no promete que no se pidió nada — la persona tiene que poder volver a leer el estado.

### Paso 5 — Estado pendiente (`pending_deletion`)

Misma ruta, otro contenido. `<h1>Tu cuenta se eliminará el {scheduledFor}</h1>` — fecha local, completa y sin ambigüedad («martes 5 de noviembre de 2026»), servida por el backend.

- Línea de contexto: «Pediste la eliminación el {requestedAt}.»
- `<h2>Qué pasa mientras tanto</h2>`: «Tu cuenta sigue funcionando con normalidad. Si no cancelas, se elimina automáticamente ese día; no hace falta que entres.»
- Acción primaria: «Cancelar la eliminación».

**Sin cuenta atrás.** Un contador que avanza minuto a minuto convierte una fecha en presión y además envejece mal en una pestaña abierta. La fecha es suficiente y verificable.

### Paso 6 — La ventana de 7 días

Se explica en el paso 2 y se repite una vez en el paso 5. Dos reglas:

- La ventana **no** es un plazo de gracia para «recuperar la cuenta»: es el tiempo para cancelar. El copy no insinúa que durante esos días los datos ya no están.
- Si `scheduledFor` ya pasó y el estado sigue `pending_deletion` (el trabajo del servidor aún no corrió), la pantalla **no** inventa una fecha nueva ni dice «eliminada»: muestra «Tu cuenta está programada para eliminarse. Estamos terminando el proceso.» y mantiene la cancelación si el backend todavía la acepta.

### Paso 7 — Cancelar

`ConfirmDialog` con título «¿Cancelar la eliminación?», cuerpo «Tu cuenta volverá a funcionar como antes y no se eliminará nada.», confirmar «Sí, cancelar la eliminación», tono `primary`. Llama a `accountDeletion.cancel`.

Al volver a `active`: `role="status"` con «Cancelaste la eliminación. Tu cuenta sigue activa.» El foco va al `<h1>` del estado nuevo, no al `<body>`.

### Paso 8 — Completado (`deleted`)

- Si `getStatus` devuelve `deleted` con la sesión aún abierta (carrera normal entre la ejecución del servidor y una pestaña abierta), la app **cierra sesión** con `auth.signOut` y navega a `/cuenta-eliminada` con `replace: true`.
- No se muestra ninguna pantalla intermedia: no hay nada que el cliente pueda hacer con una cuenta que ya no existe, y `auth.getState` dejará de devolver `eligible`.

### Paso 9 — `/cuenta-eliminada`

Ruta pública, sin sesión, `noindex`. `<h1>Cerraste tu cuenta</h1>` y:

- «Tu cuenta y tu perfil se eliminaron.»
- «Conservamos los registros de seguridad y moderación durante los plazos que fija la política de privacidad, y el contenido que la ley nos obligue a guardar.» (texto provisional hasta que exista la política; ver §5)
- Salida única: «Volver al inicio» → `/`.

No muestra fecha, nombre, correo ni identificador: cualquiera puede abrir esa URL. Tampoco ofrece «deshacer»: no hay operación y no la habrá.

### Paso 10 — Sesión, logout y navegación

| Momento | Sesión | Navegación |
|---|---|---|
| Solicitar (paso 4) | **se mantiene**: hace falta para cancelar | queda en `/cuenta/eliminar`, estado pendiente |
| Durante los 7 días | **se mantiene**, uso normal | la fila de `/perfil` muestra el estado pendiente en lugar de «Eliminar» |
| Cierre de sesión manual en la ventana | `signOut` normal | `/entrar`; volver a entrar muestra el estado pendiente |
| Ejecución | se invalida en servidor | la próxima lectura cae en `deleted` → `/cuenta-eliminada` |
| Enlaces profundos después | sin sesión | `EligibilityGate` manda a la incorporación o a `/entrar`, nunca a una pantalla de baja |

---

## 3. Accesibilidad

- Un `<h1>` por estado, nunca dos; los bloques del paso 2 son `<h2>`.
- `ConfirmDialog`→`Modal` ya trae `inert` en el fondo y devuelve el foco al abridor; el flujo **no** implementa su propio diálogo.
- Errores: `role="alert"`. Confirmaciones: `role="status"`. Nunca un `alert` para algo que salió bien.
- La casilla del paso 4 tiene `<label>` visible y `aria-describedby` al texto de consecuencias; el botón confirmar usa `disabled`, no `aria-disabled` sobre un `<button>` real.
- A 390 px: una columna, botones a ancho completo, objetivos de 44 px. A 1280 px: columna centrada de 560 px, mismo orden de lectura.
- Contraste: texto `text-fg` sobre `bg-surface`; el rojo se usa en icono y borde (`text-danger`), no como fondo de texto.

---

## 4. Gating fail-closed

| Condición | Comportamiento |
|---|---|
| `accountDeletion.getStatus` no certificada | la fila de `/perfil` sigue «Pendiente»; `/cuenta/eliminar` no existe |
| `accountDeletion.request` no certificada | el paso 4 no se pinta: la pantalla termina en el paso 2 con salida |
| `cancel` no certificada (pero `request` sí) | el paso 5 **no** promete cancelación: dice «escríbenos» sólo si hay canal; si no, «no podemos cancelarla desde aquí» — nunca un botón muerto |
| `request` devuelve `AUTH_REQUIRED` | paso 3 honesto y salida |
| `request`/`cancel` devuelven cualquier error | `ResourceView`/`ConfirmDialog`: mensaje con `role="alert"`, sin inventar éxito |
| Manifest deja de certificar en caliente | la próxima lectura apaga la superficie; el estado pendiente sigue visible porque es un hecho del servidor |

---

## 5. Dependencias que este contrato **no** resuelve

1. **La política de privacidad sigue vacía.** Los textos de §2 y §9 remiten a «los plazos que fija la política» y hoy esa política dice «Texto vigente en preparación». Se puede implementar el flujo con ese texto condicional, pero el paso 2 no puede publicarse como definitivo hasta que `D-07` cierre los plazos.
2. **`D-06` del packet legal** («Cuenta: qué se dice a quien quiere eliminarla») recomienda `C` — supresión manual por soporte. Con `D-ACCDEL-01 = A` aprobada, esa recomendación queda **desalineada** y su documento tendrá que actualizarla antes de redactar los legales.
3. **El correo de aviso** no existe: no hay envío de correo en el contrato. El flujo no promete «te avisaremos por correo».
4. **La FAQ** (`preserved-content.ts:496`) dice «Si la opción de eliminación está disponible…». Sigue siendo verdad hoy y **deja de serlo** el día que el flujo entre: hay que reescribirla en el mismo cambio que certifique las operaciones, no después.

---

## 6. Veredicto de este documento

`ACCOUNT_DELETION_FRONTEND_CONTRACT_READY`, aplicable **sólo cuando** las operaciones del handoff estén certificadas. Mientras no lo estén, el estado del frontend no cambia y sigue siendo honesto: la fila dice «Pendiente» y no hay ninguna ruta que finja lo contrario.

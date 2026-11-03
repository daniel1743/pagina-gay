# V2 · Handoff de frontend — asistente del landing (R1)

**Archivo:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_FRONTEND_HANDOFF_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONVERSIÓN / POLICY
**Clase:** `DESIGN_ONLY` · `DOCUMENTATION_ONLY`
**Fecha:** 2026-10-29 · **Frontend canónico:** `v2-integration/approved`

```
NO SQL. NO backend mutation. NO Production. NO deploy.
```

---

## §0 · Punto de partida real

El componente **ya existe** y funciona: `src/components/v2/Assistant.tsx` (257
líneas), montado en `src/routes/index.tsx:41`. Tiene máquina de estados, límite
suave, reintento, reset visual y chips. **No está cableado a nada**: el adapter de
producción falla cerrado (`gateAssistantPorts` → `BACKEND_NOT_READY`).

Este handoff no reescribe el componente. Enumera **qué le falta para cumplir el
contrato de producto**, qué ya cumple, y un defecto latente que se activará el día
que el asistente se encienda.

| Pieza | Estado hoy | Qué pide el contrato |
|---|---|---|
| Chips | **6 visibles** (`VISIBLE_TOPICS` filtra `opin` y `esencias`) | igual: 6 de 8 aprobados |
| Envío (Enter, botón, chip) | ✔ | igual |
| Carga + indicador | ✔ (`TypingIndicator`, `role="status"`) | igual |
| Reintento con borrador preservado | ✔ | igual |
| Reset visual | ✔ (`visual_only`) | igual |
| Límite suave | ✔ (`ASSISTANT_SOFT_TURN_LIMIT = 4`) | igual, **con corrección (§8)** |
| `suggestedAction` | ✘ **nunca se lee** (`submit` sólo usa `answer` y `limit`) | **§3** |
| Sufijo de estado (`HIDDEN`/`BLOCKED`) | ✘ no existe | **§4** |
| Enlaces `/faq` y `/legal/normas` | ✘ no existen en el asistente | **§5** |
| `safety_refusal` · `unavailable` · `turn_limit` como estados | ✘ no se distinguen | **§7** |
| Ramas de menores | ✘ la CTA del límite es incondicional | **§8 · `D-FE-01`** |

---

## §1 · Máquina de estados (la que ya hay, con dos estados más)

```
draft ──submit──► pending ──ok──► answer
                    │
                    ├──failure/timeout──► error (reintentar, borrador intacto)
                    ├──unavailable─────► unavailable (sin reintento útil)
                    ├──turn_limit──────► limit (input bloqueado, CTA condicional)
                    └──safety_refusal──► answer (texto de cierre, sin reintento)
```

**Regla que ya está bien y no se toca:** un error **nunca** es un estado de
conversación: no desmonta el landing, no oculta el hero, no borra el hilo
(`Assistant.tsx:35`).

**Lo que cambia:** `unavailable` y `safety_refusal` dejan de caer en el mismo
bloque de error genérico. Un rechazo de seguridad **no se reintenta** (reintentar
la misma pregunta obtendría el mismo rechazo y se leería como un fallo técnico).

---

## §2 · Chips

- **6 visibles**, en este orden: `que_es`, `gratis`, `privacidad`, `blur`, `chat`,
  `personas`.
- **2 ocultos**: `opin`, `esencias`. El asistente **responde** si se las escriben
  (la KB las tiene) pero **no las ofrece**. Conciliación de `D-PC-01`.
- Los chips **envían su pregunta**, no su etiqueta (ya es así: `submit(undefined,
  t.question)`).
- Se deshabilitan durante `pending` y con el límite alcanzado (ya es así).
- **No se añaden chips nuevos** sin aprobar la entrada de KB correspondiente: un
  chip es una promesa de que hay respuesta.

**Cambio menor, no bloqueante:** hoy los labels salen de `ASSISTANT_TOPICS`
(`assistant.ts`), no de `ASSISTANT_KB_CHIPS` (`assistantKb.ts`). Son los mismos
hoy; si divergen, la UI mostraría una etiqueta que el validador de chips no
controla. Recomendación: leer de `ASSISTANT_KB_CHIPS`.

---

## §3 · La CTA: sólo desde `suggestedAction`

**Hoy:** `submit` descarta `r.data.suggestedAction`. La única CTA que existe es
`ConversionActions` (Crear cuenta + Iniciar sesión) dentro del aviso de límite, y
un enlace «Volver al inicio» en `BACKEND_NOT_READY`.

**Contrato:** la UI **no decide** la CTA. La recibe.

| `suggestedAction` | Render |
|---|---|
| `{ kind: 'create_account' }` | botón primario → `/crear-cuenta` |
| `{ kind: 'sign_in' }` | botón secundario → `/entrar` |
| `{ kind: 'open_section', section: 'chat' \| 'opin' \| 'personas' \| 'esencias' \| 'perfil' }` | botón secundario → ruta de la sección |
| `null` | **nada**. Ni CTA propia, ni «quizá te interese», ni CTA de reserva |

**Tres reglas de render:**

1. **Una sola acción por respuesta.** Si llega más de una, es un fallo del
   servidor: se renderiza la primera y se registra el incidente. No se dibujan dos.
2. **Nada de CTA si `safety.risk === 'minor'`.** Aunque el servidor envíe una
   (no debería: `MINOR_CTA` lo impide en la KB), la UI **no la pinta**. Doble
   cerradura, como en el resto del producto.
3. **`open_section` no navega a secciones no presentadas.** Si `section` es `opin`
   o `esencias`, la UI no debe llevar a una superficie que no se presenta: se
   renderiza como `null` mientras `PRODUCT_STATUS = HIDDEN`. Es la única decisión
   que la UI toma por sí misma, y la toma **cerrando**, no abriendo.

**Por qué la UI no puede inventar la CTA:** el producto ya decidió que la mayoría
de las respuestas no la lleven (12 de 20 intenciones en el contrato, §6). Una UI
que «aprovecha» cada respuesta para pintar un botón de registro convierte ese
contrato en papel mojado.

---

## §4 · El sufijo de estado (pieza nueva)

La KB no dice en qué estado está cada función, y no debe decirlo. El runtime sí
(`..._FEATURE_TRUTH_TABLE_R1.md`). Cuando `PRODUCT_STATUS` es `HIDDEN` o
`BLOCKED`, la respuesta va acompañada de una segunda línea, **compatible con el
sistema visual** (mismo `AssistantBubble`, texto `text-fg-muted`, sin iconos de
alerta, sin color de error):

| Estado | Copia del sufijo |
|---|---|
| `HIDDEN` | «Ahora mismo no está a la vista en la app. Si lo necesitas, pregúntame lo que quieras.» |
| `BLOCKED` | «Hoy no puedo ayudarte con eso. Prefiero decírtelo antes que inventarte una respuesta.» |

**Cuatro reglas:**

1. **Una sola línea.** Nunca un párrafo, nunca un botón.
2. **Nunca la palabra «pronto».** `BLOCKED ≠ «pronto»`: es una promesa de
   calendario que nadie ha aprobado.
3. **No sustituye la respuesta.** Va debajo: el texto aprobado no se recorta.
4. **No se aplica a `ACTIVE`.** Si todo fuera «no está a la vista», el sufijo
   dejaría de significar algo.

**De dónde sale el estado, y esto es una frontera:** el sufijo es **texto de UI**,
no texto de KB. Si viniera de la KB, rompería el anclaje literal (R1) y obligaría
a duplicar los estados en dos sitios. La UI recibe el estado como dato
(`topic` + estado del producto) y compone la línea.

---

## §5 · Enlaces que el asistente puede ofrecer (y los que no)

| Acción | Destino | ¿Real? | Condición de render |
|---|---|---|---|
| `SHOW_FAQ` | `/faq` | **sí** — ruta pública preservada | siempre |
| `SHOW_RULES` | `/legal/normas` | **sí** — ruta real, texto «en preparación» | siempre; no se promete contenido |
| `OPEN_SECTION(chat/personas)` | ruta de la sección | sí, con gate de sesión | sólo si está `ACTIVE` |
| `HANDOFF_SUPPORT` | **ninguno** | **no hay superficie pública** | **no se renderiza** |

**`/soporte` no es una opción.** Vive bajo el layout `_app`, exige sesión y está
fail-closed; `src/v2/public-routes.json` no lo contiene. Un enlace ahí desde el
landing llevaría a un visitante anónimo a un muro. Por eso `HANDOFF_SUPPORT` es
una acción **sin botón** hasta que `S-01` decida el canal.

**Prohibido en el landing como destino del asistente:** `/crear-cuenta` como
sustituto de una respuesta, cualquier URL con parámetros de campaña, cualquier
enlace externo y cualquier `mailto:`.

---

## §6 · Límite de turnos y reset

**Lo que ya está bien y no se cambia:**

- 4 turnos suaves en cliente (`ASSISTANT_SOFT_TURN_LIMIT = 4`), y el límite del
  servidor manda si es menor (`limit.remaining`).
- El reset limpia el hilo **visual** y **no** reinicia contadores de servidor
  (`ASSISTANT_RESET_SCOPE = 'visual_only'`); `serverLimit` sobrevive al reset.
- El input se deshabilita y cambia el placeholder a «Continúa dentro de Chactivo».

**Por qué el reset no es un agujero:** `conversationId` «no es la clave del
límite» (`assistantContract.ts:63`); el límite se clavea por sesión/IP. Pedir un
`conversationId` nuevo, que es lo que hace `reset`, no devuelve turnos. **Esta
propiedad es una dependencia del backend**: si algún día el limitador se clavara
en `conversationId`, «Nueva conversación» se convertiría en un bypass. Se deja
escrito aquí para que no se descubra en producción.

**Lo que cambia:** la CTA del aviso de límite deja de ser incondicional (§8).

---

## §7 · Error, no disponible y rechazo de seguridad

Los tres textos de hoy son correctos y **no se reescriben**; lo que cambia es a
qué estado pertenecen y qué se ofrece.

| Estado | Copia (existente) | Reintentar | CTA |
|---|---|---|---|
| `unavailable` (`BACKEND_NOT_READY`) | «Esto todavía no está listo.» + «Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias. Tu pregunta se conservó.» | **no** | «Volver al inicio» |
| `failure` (timeout/proveedor) | «No he podido responder» + «Tu pregunta se conservó para que puedas reintentar o seguir explorando.» | **sí** | ninguna |
| `safety_refusal` **nuevo** | el texto de cierre que envíe el servidor | **no** | ninguna |
| `validation_error` (`too_large`) | «Esa pregunta es demasiado larga. Prueba con menos palabras.» **nuevo** | sí, tras editar | ninguna |

**Reglas:**

1. Un error **no** consume turno visible ni borra el hilo.
2. `safety_refusal` **no** se presenta como error: es una respuesta. Sin icono de
   fallo, sin «Reintentar», sin «Volver al inicio».
3. Ningún mensaje de error promete cuándo estará disponible. «Estamos terminando
   de habilitarlo» es estado, no calendario; se conserva tal cual porque no dice
   cuándo.

---

## §8 · La rama de menores — y el defecto `D-FE-01`

**El defecto (latente hoy, activo al encender el asistente):**

`Assistant.tsx:162-167` pinta `limitNotice` **sin condición de tema**:

```tsx
const limitNotice = limitReached && (
  <AssistantBubble>
    <p>Para seguir conversando y ver salas y personas, continúa dentro de Chactivo.</p>
    <ConversionActions />   // ← «Crear cuenta» + «Iniciar sesión»
  </AssistantBubble>
);
```

Si alguien dice «tengo 16 años» (A11, `STOP_CONVERSION`) y hace cuatro preguntas,
al llegar al límite recibe **«Crear cuenta»**. Eso incumple el contrato §7 del
documento de producto y la regla `NO convertir. NO invitar a registro.`

**Hoy no se puede observar** porque el adapter falla cerrado y `userTurns` nunca
sube de 0. Se registra como `D-FE-01 (LATENTE)`, no como incidente.

**Corrección requerida:** el aviso de límite guarda el último `safety.risk`
recibido. Si es `minor`, el aviso dice sólo:

> «Puedes seguir leyendo el inicio. No puedo orientarte a crear una cuenta.»

Sin `ConversionActions`, sin «Volver al inicio» con acento de CTA.

**Regla general que se deriva, y vale más que el parche:** *ninguna CTA del
landing, en ningún estado —incluido el de error y el de límite— puede aparecer
después de una declaración de minoría de edad.* No es una regla del asistente: es
del landing.

---

## §9 · Accesibilidad

Lo que ya cumple y se conserva: `aria-live="polite"` en el contenedor de turnos
(nuevas respuestas se anuncian), `role="status"` en el indicador de escritura,
`<label class="sr-only">` en el input, `aria-label` en el botón de envío,
`aria-busy` durante el envío, `aria-label="Temas frecuentes"` en la lista de chips.

Lo que hay que añadir con las piezas nuevas:

1. **Sufijo de estado (§4):** va dentro del mismo `AssistantBubble`, así que se
   anuncia con la respuesta. No añadir `aria-live` propio (doble anuncio).
2. **CTA por respuesta (§3):** botón real (`<Link>`), no `div` con `onClick`;
   foco visible (`focus-visible:ring`); el foco **no** se mueve solo al aparecer.
3. **`safety_refusal`:** sigue dentro del `aria-live`; **no** se le pone
   `role="alert"` (no es una alarma).
4. **Chips ocultos:** no se renderizan, no se deshabilitan. Un chip `disabled`
   invisible para lectores de pantalla sigue siendo ruido; ausente es mejor.
5. **Movimiento reducido:** el indicador ya respeta `useReducedMotion`.

---

## §10 · Copia cerrada (lo que la UI puede decir por su cuenta)

| Clave | Texto | Estado |
|---|---|---|
| `greeting` | «Hola. Soy el asistente de Chactivo. Cuéntame qué buscas y te digo por dónde empezar.» | **existente** |
| `placeholder` | «Pregunta lo que quieras sobre Chactivo…» | **existente** |
| `placeholderLimit` | «Continúa dentro de Chactivo» | **existente** |
| `limitNotice` | «Para seguir conversando y ver salas y personas, continúa dentro de Chactivo.» | **existente**, condicionada (§8) |
| `limitNoticeMinor` | «Puedes seguir leyendo el inicio. No puedo orientarte a crear una cuenta.» | **nueva** |
| `statusHidden` | «Ahora mismo no está a la vista en la app. Si lo necesitas, pregúntame lo que quieras.» | **nueva** |
| `statusBlocked` | «Hoy no puedo ayudarte con eso. Prefiero decírtelo antes que inventarte una respuesta.» | **nueva** |
| `tooLarge` | «Esa pregunta es demasiado larga. Prueba con menos palabras.» | **nueva** |
| `reset` | «Nueva conversación» | **existente** |

**Cualquier otra frase visible del asistente sale de la KB.** Si hace falta una
frase nueva, se aprueba antes de escribirse: no hay «copias provisionales» en un
asistente que promete no inventar.

---

## §11 · Lo que la UI no debe hacer nunca

1. **No guardar la conversación.** Ni `localStorage`, ni `sessionStorage`, ni
   IndexedDB. Al recargar, cero.
2. **No enviar texto a terceros.** Sin analítica de contenido, sin sesión de
   grabación, sin mapas de calor sobre el texto.
3. **No inventar urgencia.** Nada de «hoy», «ahora», contadores ni escasez.
4. **No sugerir temas nuevos** con chips inventados: un chip sin entrada de KB es
   una promesa rota.
5. **No resumir respuestas.** Se muestran tal cual llegan (`whitespace-pre-line`,
   ya es así); resumir en el cliente rompería el anclaje a la KB.
6. **No pintar superficies oscuras.** Paleta canónica: el asistente usa
   `bg-surface`, `bg-surface-muted`, `brand`, `accent-strong`, `text-fg`,
   `text-fg-muted`. Nada nuevo.

---

## §12 · Verificación

| Comprobación | Resultado |
|---|---|
| Piezas nuevas que este handoff exige | **6**: CTA desde `suggestedAction`, sufijo de estado, enlaces `SHOW_FAQ`/`SHOW_RULES`, 3 estados de respuesta, copia cerrada, guarda de menores |
| Defectos de frontend encontrados | **1** — `D-FE-01` (latente, activo al encender) |
| Defectos corregidos en este gate | **0** (documentación only) |
| URLs inventadas | **0** |
| Correos o canales inventados | **0** |
| Textos nuevos sin aprobar | **4** (marcados «nueva» en §10; son UI, no KB) |
| Cambios en `src/contracts/` | **0** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |

**STOP.**

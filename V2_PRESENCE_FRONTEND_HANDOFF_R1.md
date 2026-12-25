# V2_PRESENCE_FRONTEND_HANDOFF_R1

**Gate:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1`
**Destinatario:** CIAN — frontend / copy / estados
**Regla de este documento:** describe **qué debe quedar** y **cómo se acepta**. No contiene código, no modifica código, no activa nada.
**Contrato de producto que aplica:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1.md`
**Fecha:** 2026-10-29 · **Contrato canónico:** `2.0.0-design.2`

```
PRESENCE_ACTIVATED = NO
DEPLOY = NO
TRABAJO_DE_ESTE_HANDOFF_EJECUTABLE_HOY = PARCIAL (ver §7)
```

---

## §1 · Las tres superficies reales de presencia

| # | Superficie | Archivo | Qué pinta | Estado hoy |
|---|---|---|---|---|
| 1 | `/ahora` · «Disponibles ahora» | `routes/_app/ahora.tsx:130-159`, render en `:225` | lista de 4 personas `online` | **Oculto** tras `presenceCertified` (`:196`) |
| 2 | Sala | `routes/_app/chat/salas/$threadId.tsx:76,84,85` | `PresenceControls` + aviso si el stream cae | Visible, en modo honesto |
| 3 | `/personas` | `routes/_app/personas.tsx:55,73,130,230` | etiqueta «En línea», chip de filtro y punto verde | Presente en el código; la ruta no se puebla porque `people.list` no está certificada |

**Corrección de registro:** el gate `V2_P0_PHOTO_PRIVACY_REVEAL_FRONTEND_AND_PRESENCE_REVIEW_R1` (§4.1, línea 213) afirma que `/personas` **no** usa presencia. Es falso: la usa en tres sitios y filtra por ella. Las superficies son **tres**, no dos.

---

## §2 · Defecto `F-P-01` — la compuerta del panel lee una capacidad cuando necesitan dos

**Dónde:** `ahora.tsx:196`

```tsx
const presenceCertified = useCapability('presence.join').allowed;
```

y `:225`

```tsx
{presenceCertified && <PeopleSection source={s ? s.people : null} … />}
```

**Qué falla.** El panel necesita **dos** cosas: la señal de presencia (`presence.join`) y una **fuente de lista** (`ahora.getSummary` → `people`, o `people.list`). La compuerta sólo mira la primera. Si ingeniería certifica presencia antes que el resumen —el orden más probable, porque la presencia ya está certificada en QA—, el panel se pinta bajo el título «Disponibles ahora» con la sección en «Aún no disponible». El título promete gente y la sección dice que no puede saberlo.

**Qué debe ser.**

```
PANEL_RENDERED = presence_certified AND people_source_certified
```

Con una sola de las dos, el panel **no se pinta**. No hay estado intermedio honesto: o hay lista, o no hay panel.

**Por qué importa más de lo que parece.** Es el mismo defecto que el propio contrato de B5 anticipó por escrito (§4.3, punto 4 de la revisión previa: *«el panel saldría “Nadie disponible ahora” aun con `presence.join` certificada (falso vacío)»*). Está identificado y sigue sin corregir.

---

## §3 · Copy: seis sustituciones y una adopción

Ninguna de estas sustituciones cambia comportamiento. Todas cambian lo que la persona cree que el producto sabe.

### 3.1 Sustituciones

| # | Archivo:línea | Actual | Nuevo | Motivo |
|---|---|---|---|---|
| 1 | `ahora.tsx:133` | «Nadie disponible ahora» | «Nadie visible en línea en este momento. Vuelve más tarde o revisa Personas.» | Literal del prototipo aprobado (`Ahora.tsx:112`). Dice «visible», no afirma escasez |
| 2 | `personas.tsx:256` | placeholder «Nombre, comuna o interés» | «Nombre, comuna o bio» | No existe campo «interés»; el filtro real usa `displayName`, `city`, `bio` (`:230-232`) |
| 3 | `PresenceControls.tsx:27` | «La presencia en salas se activará cuando el servicio esté certificado.» | «Aún no puedes activar tu presencia. Estamos terminando de prepararla.» | «Certificado» es jerga de ingeniería, no de producto |
| 4 | `ahora.tsx:132` | «Disponibles ahora» | **sin cambios** | Autoridad del prototipo — pero exige el calificador de 3.2 |
| 5 | `ahora.tsx:133` (aria) | — | nombre accesible de la sección: «Personas disponibles» | Prototipo `:107` |
| 6 | `personas.tsx:250` | chip «En línea» | **sin cambios** | Correcto: es lo que mide |

### 3.2 El calificador obligatorio

Toda superficie que diga «Disponibles ahora» debe llevar el significado medido en texto accesible:

```
«Disponibles ahora — personas en línea en este momento»
```

Se implementa como `aria-label` de la sección más una línea de ayuda visible (o el propio estado vacío, que ya lo dice). **Sin calificador, el título sobre-afirma y el panel no pasa aceptación.**

### 3.3 Frases prohibidas en cualquier superficie de presencia

«Hay N personas disponibles» · «Nadie te está esperando» · «Cerca de ti» · «Disponible para quedar» · «Con ganas de conversar» · «Última conexión hace…» · «Activo ahora» (sin `lastActive`) · «Consigue más visitas».

---

## §4 · Estados exigidos

| Estado | Condición | Copy | Salida |
|---|---|---|---|
| `LOADING` | lectura en curso | esqueleto del panel, título dibujado | — |
| `EMPTY` | respondió, cero `online` visibles | «Nadie visible en línea en este momento. Vuelve más tarde o revisa Personas.» | enlace «Personas» |
| `UNAVAILABLE` | fuente de lista no certificada o sin respuesta | «Aún no podemos mostrarte quién está en línea.» | «Reintentar» si `error.retryable` |
| `ERROR` | fallo reintentable | mensaje + «Reintentar» | reintento real |
| `SELF_HIDDEN` | yo tengo `show_online_status = false` | **ningún aviso en el panel** | ajustes |

**Invariante:** `EMPTY ≠ UNAVAILABLE`. Un vacío es «no hay nadie»; una indisponibilidad es «no puedo saberlo». Confundirlos es el falso vacío, y es el defecto que más daño hace en esta superficie.

`SummarySection` (`ahora.tsx:64-83`) ya separa estados por panel y ya está verificado como regresión. **No se toca.** El único cambio es qué texto recibe cada estado.

---

## §5 · Latido: de botón manual a temporizador real

**Hoy:** `PresenceControls.tsx:31-33` sólo ofrece «Renovar presencia» a mano. Con TTL de 120 s, la persona desaparece a los dos minutos salvo que pulse un botón cada dos minutos.

**Debe ser:**

| Aspecto | Regla |
|---|---|
| Modo | latido automático mientras la superficie está **visible** |
| Intervalo | **por debajo** del TTL publicado. Se toma del contrato, no se hardcodea |
| Se detiene | al desmontar, al ocultarse la pestaña (`document.hidden`), al cerrar sesión, al cambiar `scopeRevision` |
| Reanudación | nunca silenciosa tras un `NOT_FOUND`: si el lease murió, se vuelve al estado «Activar presencia» |
| Fallo del latido | se muestra; no se finge éxito |
| Manual | «Renovar presencia» se conserva como respaldo |

**Lo que sigue prohibido:** inventar el estado «en línea» cuando la operación no está certificada, y cualquier temporizador que pinte presencia sin lease real. El temporizador **llama a la operación**; no la simula.

---

## §6 · Aceptación

Cada ítem se mide con identidad real. Un ítem pasa sólo si la UI esperada aparece, el dato es real y la acción se completa.

| ID | Caso | Esperado | Falla si |
|---|---|---|---|
| `P-FE-01` | presencia sin certificar; resumen sin certificar | **el panel no existe** | se pinta cualquier parte de «Disponibles ahora» |
| `P-FE-02` | presencia certificada; lista no | **el panel no existe** (`F-P-01`) | aparece el título con «Aún no disponible» debajo |
| `P-FE-03` | todo certificado, cero personas `online` | `EMPTY` con el literal del prototipo + enlace «Personas» | se usa «Nadie disponible ahora» · aparece un contador · no hay salida |
| `P-FE-04` | la lista falla y es reintentable | `ERROR` + «Reintentar» que vuelve a pedir | no hay botón · el botón no hace nada |
| `P-FE-05` | una persona `offline` en el payload | **no se lista** | aparece en el panel |
| `P-FE-06` | una persona `hidden` | **ausente** | aparece como «desconectado» |
| `P-FE-07` | una persona bloqueada por mí | **ausente** | aparece de cualquier forma |
| `P-FE-08` | una persona que me bloqueó | **ausente** | aparece de cualquier forma |
| `P-FE-09` | identidad no elegible en el payload | **ausente** | aparece |
| `P-FE-10` | fila del panel | abre **perfil**; no envía solicitudes | hay un botón de mensaje directo |
| `P-FE-11` | `canOpenProfile = false` | fila **no navegable** | enlace roto o navegación igual |
| `P-FE-12` | activo presencia, espero > TTL sin tocar nada | sigo `online` mientras la pestaña está visible | caigo a `offline` por falta de latido |
| `P-FE-13` | oculto la pestaña | el latido se detiene | sigue latiendo en segundo plano |
| `P-FE-14` | vuelvo tras el timeout | botón «Activar presencia» | se reactiva solo, o se muestra «online» sin lease |
| `P-FE-15` | dos pestañas | sigo una sola persona `online` | aparezco duplicado en la lista |
| `P-FE-16` | busco en `/personas` por un texto que sólo está en la bio | encuentra | el placeholder sigue prometiendo «interés» |
| `P-FE-17` | recargo `/ahora` dos veces el mismo día | mismo orden de la lista | el orden cambia entre recargas |
| `P-FE-18` | `realtime.presence` cae | `/ahora` no se degrada | el panel muestra error por un stream que no usa |

---

## §7 · Qué es ejecutable hoy y qué no

| Trabajo | ¿Ejecutable ya? | Por qué |
|---|---|---|
| `P-FE-01`, `P-FE-02` (`F-P-01`, compuerta doble) | **SÍ** | Es lógica de gating; no depende de backend |
| Copy de §3.1 (1, 2, 3) | **SÍ** | Literales; el estado vacío y el buscador ya se pintan |
| Calificador accesible §3.2 | **SÍ** | Sólo texto |
| `P-FE-03`, `P-FE-04`, `P-FE-17`, `P-FE-18` | **Parcial** | Se pueden preparar; medirlos exige datos |
| Latido §5 | **NO** | Depende de que `presence.*` esté `CERTIFIED_AVAILABLE` con evidencia |
| `P-FE-05` … `P-FE-09` (supresión) | **NO** | Depende del backend (§K.1 del contrato). **El cliente no debe implementarlo como filtro**: un filtro de cliente no es supresión |
| `P-FE-10` … `P-FE-15` | **NO** | Exigen identidad real y lease certificado |

**Advertencia sobre `P-FE-05`…`P-FE-09`:** es tentador añadir en React `items.filter(p => !blocked)`. **No se hace.** El estado de bloqueo no está en `PersonVM`, y aunque estuviera, filtrar en cliente deja la fuga en el payload. La supresión es del servidor; este handoff sólo verifica que la lista **no trae** a quien no debe.

---

## §8 · Lo que este handoff no hace

No modifica código. No cambia `capabilities.json` — es contrato de ingeniería (`AGENTS.md`), y el frontend no puede poner `available: true` sin evidencia. No activa presencia. No toca `/personas` más allá de dos literales. No introduce campos nuevos en los modelos: si `availability` vuelve, vuelve por decisión del owner (`P-01`) y por contrato de ingeniería, no por este documento.

**STOP. NO activar Presence. NO SQL. NO Production. NO deploy.**

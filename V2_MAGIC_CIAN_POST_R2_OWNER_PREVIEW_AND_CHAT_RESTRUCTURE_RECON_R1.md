# V2 · Vista del owner post‑R2 + recon de la reestructuración de Chat

**Gate:** `V2_MAGIC_CIAN_POST_R2_OWNER_PREVIEW_AND_CHAT_RESTRUCTURE_RECON_R1`
**Agente:** AGENTE 1 CIAN — INDEPENDENT VISUAL QA + MAGIC RESTRUCTURE RECON
**Modo:** `READ_ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Canonical:** `v2-integration/approved`
**Autoridad visual Magic:** `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`
→ SHA‑256 `C4D20D79…085FE` · design id `4ihzjfkcut2kujfyzysfuz` · árbol renderizado en `%TEMP%\magic-ahora-r2`

```
PRIVADOS = FROZEN_100 (no se modifica, no se reabre, no se clasifica como BROKEN)
```

---

## PASO 0 · Disco

```
SPACE_FREE_AL_INICIAR   = 1645 MB
SPACE_FREE_AL_CERRAR    = 76 MB     (C: prácticamente lleno)
DISK_CLEANUP            = NO  (no autorizado en este gate)
BUILD                   = SKIPPED_LOW_DISK
```

El consumo lo produjo la propia certificación (8 capturas + 3 barridos de Chrome headless con
perfiles nuevos). **No se borró nada.** Con 76 MB libres conviene que el owner libere espacio antes
del siguiente gate: cualquier build o instalación fallará.

---

# FASE A · Vista del owner de `/ahora` tras el fix de Esencias

Estado medido después de `V2_REVIEW_AHORA_ESSENCES_OVERFLOW_LOCAL_FIX_R1`
(`ahora.tsx` = `39bf1240…`, mtime 2026‑10‑30 18:56:58).

| Comprobación | 1440×900 | 390×844 |
|---|---|---|
| Tira de Esencias `display` | `grid` | `flex` (riel con scroll) |
| `clientWidth` / `scrollWidth` | **1174 / 1174** | 324 / 1310 |
| ¿Desborda la tira? | **NO** | sí, por diseño (riel horizontal) |
| Tarjetas | 6 | 6 |
| Última tarjeta dentro del contenedor | **sí** | sí (alcanzable deslizando) |
| `scrollWidth` del documento | 1440 = viewport | 390 = viewport |
| Secciones | 6/6 | 6/6 |

```
ESSENCES_OVERFLOW_FIXED        = YES
ESSENCES_LAST_CARD_REACHABLE   = YES
DOCUMENT_HORIZONTAL_OVERFLOW   = NO
```

El fix cambió la tira a `lg:grid lg:grid-cols-3 lg:overflow-visible`, así que en escritorio la 6.ª
tarjeta ya no queda cortada; en móvil se conserva el riel con scroll, que es intencional y no
desborda el documento.

### URL exacta de revisión

```
V2_AHORA_REVIEW_URL =
  http://127.0.0.1:4390/__review?embed=1&path=/ahora&audit=full&theme=light&plan=free&res=normal&notif=granted&stage=complete
  → HTTP 200 · sin login · 6 secciones
```

### LOOK HERE — sólo los seis elementos pedidos

1. **Continuar donde ibas** — fila superior, 2 columnas, con chip de solicitud.
2. **Disponibles ahora** — panel lateral; en escritorio en filas.
3. **Esencias** — tira de 6 con «Tu esencia» en borde discontinuo; **aquí está el fix**: la 6.ª
   tarjeta ya entra completa a 1440.
4. **OPIN para ti** — 3 columnas en escritorio; tarjetas con imagen demo.
5. **Salas** y **Novedades** — lado a lado en escritorio, apiladas en móvil.
6. **Etiquetas «Solo revisión visual»** — cromo del arnés, no producto.

```
ESENCIAS_VISIBLE_IN_REVIEW            = YES
OPIN_VISIBLE_IN_REVIEW                = YES
ESENCIAS_ACTIVE_IN_PRODUCTION         = NO
OPIN_ACTIVE_IN_PRODUCTION             = NO
```

Ambas viven dentro de la rama `audit=full` de `ahora.tsx:71-74`; en producción `/ahora` sigue con
3 bloques. Las 2 capturas V2 de esta fase (desktop y móvil) están en la evidencia.

---

# FASE B · Reestructuración actual de Chat: Magic (autoridad) vs V2

## Método

Se compararon las siete superficies sobre las dos apps vivas —Magic `:4395` (autoridad, sesión de
prototipo) y V2 `:4390` (`/__review?audit=full`)— midiendo geometría y texto del DOM y leyendo el
contrato (`src/contracts/models.ts`) para separar *lo que falta en el contrato* de *lo que falta en
el render*.

### Cuatro trampas del instrumento (para no leer de más)

1. **La sesión del prototipo Magic vive en memoria.** Cualquier `Page.navigate` la pierde y devuelve
   a `/entrar`. La comparación válida exige navegar por clics SPA y cambiar de viewport con
   `Emulation.setDeviceMetricsOverride`, sin recargar.
2. **Las pestañas de Magic son `role="tab"`; las de V2 son enlaces `<nav>` con `aria-current`.** No
   es un defecto: `ChatTabs` documenta la decisión (sin roles de pestaña falsos). Visualmente ambas
   son un control segmentado con indicador inferior. **No se reporta como delta.**
3. **Los chips de identidad del panel «En la sala» en V2 son fixtures** (`fixtures.ts:250-253`:
   `Conversando / Disponible / Fin de semana / Ahora / Hace 5 min`). No son producto; no se comparan
   contra los roles demo de Magic.
4. **`expiresAt` es `null` en el fixture de solicitudes** (`fixtures.ts:182`). V2 **sí** implementa
   «Vence en N días» (`RequestsPane.tsx:20-29,76,84`), pero en revisión nunca se ve. Es un hueco del
   fixture, no del producto.

## Estado de las siete superficies

| # | Superficie | Estado V2 | Nota |
|---|---|---|---|
| 1 | Chat shell (aside 380 / hilo / 3.ª columna 300 a `xl`) | **MATCHES** | mismas anchuras y mismo placeholder «Elige una sala» |
| 2 | Salas | **OUTDATED_BY_MAGIC_RESTRUCTURE** | filas con descripción; la autoridad muestra último mensaje + hora + actividad |
| 3 | Solicitudes | **PARTIAL** | misma estructura, acciones y orden; falta el contenido de la solicitud |
| 4 | Privados | **FROZEN_100 · baseline Magic cambiado** | ver D‑06; no se toca |
| 5 | Navegación / tabs / sidebar | **MATCHES** | 3 secciones en el mismo orden, badges de conteo reales |
| 6 | Conversación abierta | **PARTIAL** | cabecera, normas, burbujas, reacciones y compositor en su sitio; falta identidad del autor |
| 7 | Responsive móvil | **MATCHES** | lista a pantalla completa, hilo overlay, sin desborde horizontal |

```
CHAT_MAGIC_RESTRUCTURE_DETECTED = YES
SALAS_CURRENT_V2                = OUTDATED_BY_MAGIC_RESTRUCTURE
REQUESTS_CURRENT_V2             = PARTIAL
PRIVADOS_MAGIC_BASELINE_CHANGED = YES   (no se modifica: FROZEN_100)
```

**Qué cambió en Magic** (autoridad del 27‑oct frente al snapshot del 20‑oct): las filas de sala
pasaron de mostrar la descripción a mostrar **quien habló, qué dijo y a qué hora**, con punto de
actividad; las tarjetas de solicitud incorporaron **nota entre comillas, origen y vencimiento**; los
mensajes muestran **rol y presencia** del autor; y Privados ganó presencia, «Foto privada», «Cuenta
eliminada» y «Bloqueado». V2 portó el diseño **anterior**.

## Deltas con impacto de owner

| ID | Área | Magic actual | V2 actual | Nivel | Corregible ahora | Bloqueo |
|---|---|---|---|---|---|---|
| **D‑01** | Salas · fila | `Andrés: Recuerden: buena onda…` + `18:24` + punto verde | `Sala abierta para conversar en vivo.` (descripción), sin hora ni actividad | **HIGH** | NO | **CONTRATO**: `RoomVM = {id,title,description,canRead,canSend}` — no hay último mensaje ni actividad |
| **D‑02** | Solicitudes · tarjeta | Nota de la solicitud en caja gris: «Vi tu OPIN del San Cristóbal. ¿Conversamos?» | La tarjeta **no tiene nota**: sólo nombre, ciudad, estado y botones | **HIGH** | NO | **CONTRATO**: `PrivateRequestVM` no trae mensaje |
| **D‑03** | Solicitudes · origen | `Desde tu OPIN «Subir el San Cristóbal…»` / `Desde Personas` | `Concepción` (ciudad) | MEDIUM | NO | **CONTRATO**: no hay campo de origen; `reasonCode` no lo codifica |
| **D‑04** | Solicitudes · vencimiento | `Vence en 7 días` / `Vence en 2 días` / `Expirada` | no visible en revisión | MEDIUM | NO | **DATO**: implementado en `RequestsPane.tsx:20-29`; el fixture trae `expiresAt: null` |
| **D‑05** | Solicitudes · explicador | `Vencen en 7 días` · «Si no respondes, la solicitud expira sola…» · «Si una solicitud no fue aceptada, se puede reenviar más adelante.» | `Vencen solas` · «Cada solicitud tiene su propio plazo…» · «Una solicitud que no avanza no cierra la puerta: se puede volver a pedir.» | MEDIUM | **sí** (texto 3) | **DATO**: el «7 días» no existe en `ProductRules` |
| **D‑06** | Privados · fila | Presencia `En línea`, `Foto privada`, `Cuenta eliminada`, `Bloqueado`, `2 sin leer`; chips `Todos/No leídos/Favoritos`; enlace «Ver cómo» | Sin presencia ni estados; chip numérico de no leídos; sin «Favoritos» | — | **NO** | **FROZEN_100**: se reporta el cambio de baseline, no se reabre |
| **D‑07** | Conversación · autor | `Andrés` + `Versátil` + `● Ahora` en cada mensaje ajeno | Sólo `Andrés` | MEDIUM | NO | **CONTRATO**: `AuthorVM` no tiene rol ni presencia |
| **D‑08** | Conversación · franja de normas | `Normas: Respeto ante todo. Nada de spam ni contenido ilegal.` | Franja con el placeholder «Normas de la comunidad · versión definitiva en preparación» | MEDIUM | NO | **DATO**: texto legal pendiente |

```
DELTAS_OWNER_VISIBLES   = 7   (D-01…D-05, D-07, D-08)
  HIGH                  = 2   (D-01, D-02)
  MEDIUM                = 5   (D-03, D-04, D-05, D-07, D-08)
  FROZEN_ELEMENT        = 1   (D-06 — Privados, no se modifica)
VISUAL_CORRECTABLE_NOW  = 1   (D-05, y sólo la tercera regla)
```

No se reportan diferencias de 1–2 px, sombras, radios, `line-height` ni offsets pequeños. Tampoco se
re‑reportan huecos ya cerrados: el shell de 3 columnas, las pestañas con badge, el placeholder, el
compositor, las reacciones, la respuesta citada, el mensaje retirado por moderación y el separador
de día (`Hoy` / `Ayer`) **coinciden** y no vuelven al informe.

### Lo que separa la causa

- **Cambio de la autoridad Magic** (no regresión de V2): D‑01, D‑02, D‑03, D‑05, D‑07. V2 es fiel al
  prototipo del 20‑oct; la autoridad se movió después.
- **Regresión de V2**: ninguna detectada en chat.
- **Depende de datos, no de diseño**: D‑04 y D‑08.

## TOP 3 para el owner

```
CHAT_TOP_1 = Solicitudes · la tarjeta no muestra la nota de la solicitud (D-02)
CHAT_TOP_2 = Salas · la fila no muestra el último mensaje, la hora ni la actividad (D-01)
CHAT_TOP_3 = Conversación · el mensaje no muestra rol ni presencia del autor (D-07)
```

Los tres son perceptibles de inmediato y los tres están bloqueados por contrato, no por diseño.

```
NEXT_CHAT_IMPLEMENTATION_AREA = Solicitudes · tarjeta de solicitud (nota + origen)
```

Es el área que concentra el impacto mayor y la única donde parte del trabajo es local (D‑05 y el
`expiresAt` del fixture) mientras el resto exige ampliar `PrivateRequestVM`. No se asigna
implementación: la decisión de contrato es de ingeniería.

## URLs de revisión de Chat

```
CHAT_REVIEW_URL_1 = http://127.0.0.1:4390/__review?embed=1&path=/chat/salas&audit=full&theme=light
CHAT_REVIEW_URL_2 = http://127.0.0.1:4390/__review?embed=1&path=/chat/solicitudes&audit=full&theme=light
CHAT_REVIEW_URL_3 = http://127.0.0.1:4390/__review?embed=1&path=/chat/salas/r0&audit=full&theme=light
```

---

## Capturas (10 de 10 permitidas)

| # | Archivo | Bytes | SHA‑256 (12) |
|---|---|---:|---|
| 1 | `v2-ahora-postfix-1440x900.png` | 138 355 | — |
| 2 | `v2-ahora-postfix-390x844.png` | 77 137 | — |
| 3 | `chat-magic-1440-chat-salas.png` | 88 058 | `9F9F40B6CE0C` |
| 4 | `chat-v2-1440-chat-salas.png` | 80 738 | `607E4FF48D84` |
| 5 | `chat-magic-1440-chat-solicitudes.png` | 120 083 | `7770590C3301` |
| 6 | `chat-v2-1440-chat-solicitudes.png` | 90 355 | `24FD94A8E4B9` |
| 7 | `chat-magic-1440-chat-salas-principal.png` | 229 305 | `31220787ACCA` |
| 8 | `chat-v2-1440-chat-salas-r0.png` | 192 805 | `8D1EDA61959F` |
| 9 | `chat-magic-390-salas.png` | 74 250 | `50E9664FBD58` |
| 10 | `chat-v2-390-salas.png` | 58 017 | `6C3A2F4C49BF` |

Carpeta: `V2_AHORA_R2_EVIDENCE/`. Privados quedó sin captura a propósito: es `FROZEN_100` y su
evidencia es de DOM y de contrato, no fotográfica.

---

## TYPECHECK / BUILD

```
TYPECHECK = PASS   (.\node_modules\.bin\tsgo.exe --noEmit → exit 0, sin diagnósticos)
BUILD     = SKIPPED_LOW_DISK   (76 MB libres; no se intentó)
```

---

## NO MUTATIONS

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO
PACKAGE_INSTALL    = NO
DISK_CLEANUP       = NO
SQL_EXECUTED       = NO
GIT_WRITE          = NO
```

El servidor de revisión (`4390`) sigue en pie. El prototipo Magic (`4395`) se usó con su usuario
demo en un perfil temporal de Chrome, sólo para fotografiar y medir. Archivos escritos: este informe,
la evidencia (10 PNG) y los scripts de medición en `V2_AHORA_R2_EVIDENCE/`.

---

## OUTPUT

```
SPACE_FREE = 76 MB          (BUILD omitido; se recomienda liberar disco antes del próximo gate)

ESSENCES_OVERFLOW_FIXED = YES
ESSENCES_LAST_CARD_REACHABLE = YES
DOCUMENT_HORIZONTAL_OVERFLOW = NO
V2_AHORA_REVIEW_URL =
  http://127.0.0.1:4390/__review?embed=1&path=/ahora&audit=full&theme=light&plan=free&res=normal&notif=granted&stage=complete
ESENCIAS_VISIBLE_IN_REVIEW = YES
OPIN_VISIBLE_IN_REVIEW = YES
ESENCIAS_ACTIVE_IN_PRODUCTION = NO
OPIN_ACTIVE_IN_PRODUCTION = NO

CHAT_MAGIC_RESTRUCTURE_DETECTED = YES
CHAT_SURFACES_AUDITED = 7
  (shell · salas · privados · solicitudes · navegación/tabs · conversación abierta · móvil)
SALAS_CURRENT_V2 = OUTDATED_BY_MAGIC_RESTRUCTURE
REQUESTS_CURRENT_V2 = PARTIAL
PRIVADOS_MAGIC_BASELINE_CHANGED = YES
PRIVADOS_CLASSIFIED_BROKEN = NO
V2_CHAT_REGRESSION_FOUND = NO

DELTAS_OWNER_VISIBLES = 7
DELTAS_HIGH = 2
DELTAS_MEDIUM = 5
DELTAS_FROZEN = 1
VISUAL_CORRECTABLE_NOW = 1

CHAT_TOP_1 = Solicitudes · la tarjeta no muestra la nota de la solicitud
CHAT_TOP_2 = Salas · la fila no muestra último mensaje, hora ni actividad
CHAT_TOP_3 = Conversación · el mensaje no muestra rol ni presencia del autor
NEXT_CHAT_IMPLEMENTATION_AREA = Solicitudes · tarjeta de solicitud (nota + origen)

CHAT_REVIEW_URL_1 = http://127.0.0.1:4390/__review?embed=1&path=/chat/salas&audit=full&theme=light
CHAT_REVIEW_URL_2 = http://127.0.0.1:4390/__review?embed=1&path=/chat/solicitudes&audit=full&theme=light
CHAT_REVIEW_URL_3 = http://127.0.0.1:4390/__review?embed=1&path=/chat/salas/r0&audit=full&theme=light

SCREENSHOTS_CAPTURED = 10 / 10
TYPECHECK = PASS
BUILD = SKIPPED_LOW_DISK
PREVIEW_SERVER_STATUS = RUNNING

CODE_CHANGED = NO
APPROVED_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

```
VEREDICTO: V2_MAGIC_CIAN_POST_R2_OWNER_PREVIEW_AND_CHAT_RESTRUCTURE_RECON_READY
```

**STOP.**

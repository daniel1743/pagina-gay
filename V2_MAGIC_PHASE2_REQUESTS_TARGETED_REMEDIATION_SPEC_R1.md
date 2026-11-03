# V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1` |
| Agente | `AGENTE 1 CIAN` |
| Rol | `INDEPENDENT VISUAL QA / REMEDIATION SPEC` |
| Modo | `READ_ONLY EXACT_DELTA_MAPPING` |
| Canónico | `v2-integration/approved` |
| `SOURCE_HASH` sellado en R1 | `50f99e297a751933f82311b57f462b8c04f8e39459d7ee01f953799b887e4f3d` (798 archivos) |
| `SOURCE_HASH` actual | `7da98224cd133d82de5e63e5d995d445414dcbb1a9bb2822f16fa136dabd9fc0` (798 archivos) — ver §A.1 |
| `REQUEST_SLICE_SHA256` | `4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7` |
| Entradas | informe de prueba visual R1 + `parity-register.json` + `chat-panes-{captures,probe,states}.json` |
| Superficie | SOLICITUDES únicamente |
| Salida máquina | `V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1_EVIDENCE/requests-spec.json` |

No se modificó ningún archivo de `approved/`. Este documento es una especificación para CODEX.

---

## A. Método

1. Los 21 deltas se tomaron del `parity-register.json` ya sellado (no se re-auditó Magic ni V2).
2. Cada delta se abrió en sus partes: **VISUAL / DATA / CONTRACT / OWNER DECISION**. Un delta solo
   queda bloqueado si **todas** sus partes lo están.
3. Los valores `CURRENT_VALUE` son los **medidos** en esta evidencia (rects por CDP, `deviceScaleFactor=1`),
   no estimaciones. Los `TARGET_VALUE` son los de Magic medidos en el mismo viewport.
4. Se leyó el código real de `approved/` para anclar cada cambio a una línea existente.

### Anclas medidas (px CSS)

| Viewport | Magic panel | Magic tarjeta | V2 panel | V2 tarjeta |
|---|---:|---|---:|---|
| 390×844 | 390 | `x=12 w=366 h=222` | 390 | `x=12 w=366 h=118` |
| 430×932 | 430 | `x=12 w=406 h=170` | 430 | `x=12 w=406 h=118` |
| 768×1024 | 340 | `x=12 w=315 h=222` | 339 | `x=8 w=323 h=118` |
| 1280×800 | 380 | `x=12 w=355 h=222` | 379 | `x=8 w=363 h=118` |
| 1440×900 | 380 | `x=12 w=355 h=222` | 379 | `x=8 w=363 h=118` |

Magic alterna 222/202/152 según cuánto ocupe la cita del mensaje; V2 es constante en 118.

### A.1 Integridad durante este gate

Al recomputar el árbol de `approved/` al cerrar la especificación, el hash **no** coincide con el sellado
en R1. El diff por archivo (798 archivos en ambos lados, 0 añadidos, 0 borrados) identifica **2 rutas**:

| Ruta | sha256 | mtime |
|---|---|---|
| `src/components/v2/ProfileHeader.tsx` | `920db51e…6b753` | 2026-10-30 15:33 |
| `src/routes/_app/perfil.tsx` | `4a796864…cde44a6` | 2026-10-30 15:34 |

**No fueron escritas por este gate** (aquí sólo se leyó y se midió) y ambas son **Perfil**, superficie
excluida de este lote. Se dejan intactas, como manda la regla de no corregir archivos ajenos. Conclusión:
`APPROVED_CHANGED_BY_THIS_GATE = NO`, `APPROVED_CHANGED_BY_OTHER_SESSION = YES (2 archivos de Perfil)`.

Como `approved/` puede seguir moviéndose por trabajo legítimo de Perfil, esta especificación ancla sus
cambios a un **segmento estable** en vez de al árbol completo:

```text
REQUEST_SLICE_SHA256 = 4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7
  sobre: RequestsPane.tsx, RequestActions.tsx, views.tsx, ChatParts.tsx, ChatShell.tsx,
         ui/SegmentedTabs.tsx, ui/Badge.tsx, ui/Button.tsx, ui/OperationalButton.tsx,
         chat-format.ts, contracts/models.ts
```

Los anclajes de línea de este documento (`RequestsPane.tsx:34-41, 56`; `RequestActions.tsx:13-15`) se
leyeron sobre ese segmento y siguen vigentes: `RequestsPane.tsx` no cambia desde 13:59 y
`RequestActions.tsx` desde el 2026-10-22.

---

## B. Los 21 deltas, clasificados

| ID | ELEMENT | SEVERITY | CLASIFICACIÓN |
|---|---|---|---|
| RQ-01 | MESSAGE_QUOTE | HIGH | `BLOCKED_BY_CONTRACT` |
| RQ-02 | TIMESTAMP | MEDIUM | `VISUAL_CORRECTABLE_NOW` |
| RQ-03 | STATUS_BADGE_POSITION | MEDIUM | `VISUAL_CORRECTABLE_NOW` |
| RQ-04 | STATUS_BADGE_CONTENT | MEDIUM | `BLOCKED_BY_DATA` |
| RQ-05 | SECONDARY_LINE_CONTENT | MEDIUM | `BLOCKED_BY_CONTRACT` |
| RQ-06 | FILTER_TABS_COUNT_BADGE | MEDIUM | `VISUAL_CORRECTABLE_NOW` |
| RQ-07 | OVERFLOW_MENU | MEDIUM | `BLOCKED_BY_CONTRACT` |
| RQ-08 | AVATAR_CONTENT | MEDIUM | `OWNER_DECISION_EXCLUSION` |
| RQ-09 | ACTION_ORDER | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-10 | ACTION_ICONS | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-11 | ACTION_ROW_PLACEMENT | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-12 | CARD_HORIZONTAL_INSET | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-13 | CARD_INNER_PADDING | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-14 | FILTER_TABS_CONTAINER | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-15 | NAME_TYPOGRAPHY | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-16 | SECONDARY_LINE_TYPOGRAPHY | LOW | `VISUAL_CORRECTABLE_NOW` |
| RQ-17 | NAME_AGE_SUFFIX | LOW | `BLOCKED_BY_CONTRACT` |
| RQ-18 | EXPIRY_SUBLABEL | LOW | `BLOCKED_BY_DATA` |
| RQ-19 | RIGHT_PANEL_EXPLAINER_COPY | LOW | `BLOCKED_BY_CONTRACT` |
| RQ-20 | EMPTY_STATE_DESCRIPTION | LOW | `BLOCKED_BY_CONTRACT` |
| RQ-21 | SECTION_TABS_BADGE_COLOR | LOW | `OWNER_DECISION_EXCLUSION` |

**11 + 2 + 6 + 2 = 21. `UNCLASSIFIED_DELTAS = 0`.**

Deltas con partes mixtas (separadas, no bloqueadas en bloque):

| Delta | Parte visual | Parte bloqueada |
|---|---|---|
| RQ-02 TIMESTAMP | formato, posición, tipografía, `<time>` | **RQ-02.b** color `fg-subtle` de Magic (no legible; se usa `fg-muted`) → `OWNER_DECISION_EXCLUSION` |
| RQ-06 COUNT_BADGE | contador, geometría, rol visual | **RQ-06.b** Magic usa `accent`; V2 usa `accent-strong` → `OWNER_DECISION_EXCLUSION` |
| RQ-01 MESSAGE_QUOTE | ninguna añadible (ver §C) | cita; ver descomposición |

---

## C. RQ-01 · HIGH_DELTA_DECOMPOSED = YES

**Qué se midió.** Magic tarjeta 1 = **222 px**, tarjeta 2 = **202 px**, tarjeta 3 = **152 px**; V2 = **118 px**.
La diferencia (34–104 px) sale de dos bloques que V2 no puede pintar:

| Parte de la tarjeta Magic | ¿Existe en el contrato? | Diferencia |
|---|---|---|
| `<p class="mt-2.5 rounded-xl bg-surface-muted px-3 py-2 text-sm">«{message}»</p>` | **No** — `PrivateRequestVM` no expone texto de solicitud | 34 px (1 línea) a 66 px (2 líneas) |
| `<p class="truncate text-xs text-fg-subtle">{origin}</p>` | **No** — sólo `reasonCode` | 16 px |

**Qué sí es corregible sin inventar contenido.** Nada de dentro de la tarjeta añade altura honesta:
el resto de la geometría (inset 12, padding 14, separación 12, fila inferior 36) **ya está contada
como RQ-12, RQ-13 y RQ-11** y no cambia la altura de V2 (118 px = 14 + 40 + 12 + 36 + 14 + 2 de borde
es, de hecho, la altura mínima que Magic también tendría sin cita).

**Decisión.** `VISUAL_CORRECTABLE = NO` para la región de la cita. Añadir un hueco de 34–84 px, un
borde punteado o un «mensaje no disponible» sería **contenido ficticio**: el producto no tiene ese
texto y fingir que lo espera es peor que no mostrarlo. RQ-01 permanece `BLOCKED_BY_CONTRACT`
hasta que el contrato añada el texto de la solicitud. Su parte visual **está íntegramente cubierta
por los otros 10 corregibles**, así que no queda nada pendiente del lado visual.

---

## D. Los 11 corregibles, uno por uno

Formato: `CURRENT_VALUE → TARGET_VALUE`. Ambos medidos o leídos del código.

### RQ-02 · TIMESTAMP
| Campo | Valor |
|---|---|
| Severity | MEDIUM |
| ELEMENT | Marca de tiempo de la fila |
| MAGIC | `<span class="shrink-0 text-xs text-fg-subtle">{r.createdAt}</span>`, arriba a la derecha, misma fila que el nombre (`justify-between gap-2`); el fixture trae cadenas relativas: `ahora`, `hace 1 h`, `hace 5 días` |
| V2 | **ausente** |
| EXACT_TARGET | `<time dateTime={createdAt}>` a la derecha de la fila de identidad, 12 px, `shrink-0`, `text-fg-muted` |
| CURRENT_VALUE | no se renderiza ningún nodo |
| TARGET_VALUE | `<time>` de 12/16 px, alineado al borde derecho del bloque de texto, alineación vertical con el nombre |
| FILE | `src/components/v2/RequestsPane.tsx` |
| COMPONENT | fila local `RequestPersonRow` (ver §H) |
| SAFE_TO_CHANGE | YES |
| DATA_REQUIRED | NO (`createdAt` ya está en `PrivateRequestVM`, `models.ts:86`) |
| CONTRACT_REQUIRED | NO |
| OWNER_DECISION_REQUIRED | parcial: **RQ-02.b** el color. Magic usa `fg-subtle` (`rgb(124,132,150)`), que el gate de accesibilidad retiró como color de texto legible; V2 usa `fg-muted` (`rgb(80,89,108)`). Se mantiene `fg-muted`. |

Detalle completo del formateador en §E.

### RQ-03 · STATUS_BADGE_POSITION
| Campo | Valor |
|---|---|
| Severity | MEDIUM |
| ELEMENT | Píldora de estado |
| MAGIC | Pie de la tarjeta, **izquierda**: `mt-3 flex flex-wrap items-center justify-between gap-2` → `{statusBadge}` primero; medido en `x=27` (12 de inset + 14 de padding + 1 de borde) |
| V2 | Arriba a la derecha, dentro de `trailing` de `PersonRow`; medido en `x=280 y=255` (1440) |
| EXACT_TARGET | Mover el `<Badge>` al pie de la tarjeta, alineado a la izquierda, como primer hijo de la fila inferior |
| CURRENT_VALUE | `x=280 y=255 w=74 h=24` (1440) · `x=287 y=184` (390) |
| TARGET_VALUE | `y` = borde inferior de la fila de identidad + 12 (`mt-3`); `x` = borde izquierdo de la tarjeta + 15 (1 de borde + 14 de padding) = `x=27` a 1440; alto 24, ancho intrínseco |
| FILE | `src/components/v2/RequestsPane.tsx` |
| COMPONENT | tarjeta de solicitud |
| SAFE_TO_CHANGE | YES (sólo composición; `Badge` no se toca) |
| DATA_REQUIRED / CONTRACT_REQUIRED / OWNER_DECISION_REQUIRED | NO / NO / NO |

### RQ-06 · FILTER_TABS_COUNT_BADGE
| Campo | Valor |
|---|---|
| Severity | MEDIUM |
| ELEMENT | Contador de pendientes en la pestaña «Recibidas» |
| MAGIC | `items={[{ id:'received', label:'Recibidas', badge: pendingReceived \|\| undefined }]}` → se ve `Recibidas 2`; píldora `rounded-full px-1.5 text-[11px] font-bold leading-[18px] text-white bg-accent` |
| V2 | `items` sin `badge`; `SegmentedTabs` ya implementa el slot con **las mismas clases** que Magic (`SegmentedTabs.tsx:55-57`) |
| EXACT_TARGET | `badge` numérico = pendientes recibidas; **no** se pinta 0; **no** se pinta si la lectura está incompleta (regla en §G) |
| CURRENT_VALUE | sin píldora |
| TARGET_VALUE | píldora de 18 px de alto, 11/700, `bg-accent-strong` (ver RQ-06.b), texto «2» con los fixtures actuales |
| FILE | `src/components/v2/RequestsPane.tsx` (sólo el consumidor; **`ui/SegmentedTabs.tsx` no se toca**) |
| SAFE_TO_CHANGE | YES |
| DATA_REQUIRED | NO (se deriva de `requests.list`) · CONTRACT_REQUIRED | NO |
| OWNER_DECISION_REQUIRED | **RQ-06.b** sí: color `accent` vs `accent-strong`. Se mantiene `accent-strong` (decisión de contraste ya tomada). |

### RQ-09 · ACTION_ORDER
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | Rechazar → Aceptar |
| V2 | Aceptar → Rechazar (`RequestActions.tsx:14-15`) |
| EXACT_TARGET | Rechazar primero (secundario), Aceptar segundo (primario) |
| CURRENT_VALUE | `Aceptar`, `Rechazar` |
| TARGET_VALUE | `Rechazar`, `Aceptar` en el DOM (orden de tabulación idéntico al visual) |
| FILE | `src/components/v2/RequestActions.tsx` |
| SAFE_TO_CHANGE | YES — sólo se reordena el JSX; handlers, `loading` y `disabled` intactos |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-10 · ACTION_ICONS
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | `leftIcon={<XIcon className="h-4 w-4" />}` en Rechazar, `leftIcon={<CheckIcon className="h-4 w-4" />}` en Aceptar |
| V2 | sin iconos |
| EXACT_TARGET | `leftIcon={<XIcon className="h-4 w-4" aria-hidden />}` / `leftIcon={<CheckIcon className="h-4 w-4" aria-hidden />}`; `Button` ya acepta `leftIcon` (`ui/Button.tsx:12, 68`) y `lucide-react` ya está importado en el chat |
| CURRENT_VALUE | 0 iconos |
| TARGET_VALUE | 2 iconos de 16 px; el `gap-1.5` de `Button size="sm"` da los 6 px de separación |
| FILE | `src/components/v2/RequestActions.tsx` |
| SAFE_TO_CHANGE | YES — `getByText('Aceptar')` de los tests sigue resolviendo (el `textContent` no cambia; el `<svg>` es vacío) |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-11 · ACTION_ROW_PLACEMENT
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | Botones dentro del padding 14, pegados al borde inferior, a la derecha del badge: `flex gap-1.5` |
| V2 | Fila propia **con su propio padding**: `flex flex-wrap gap-2 px-4 pb-3` (`RequestActions.tsx:13`) |
| EXACT_TARGET | El contenedor de `RequestActions` pierde padding y pasa a `flex flex-wrap items-center gap-1.5`; el pie lo pone la tarjeta: `mt-3 flex flex-wrap items-center justify-between gap-2` |
| CURRENT_VALUE | `gap-2` (8 px) + `px-4 pb-3` |
| TARGET_VALUE | `gap-1.5` (6 px) + sin padding propio; separación superior 12 px desde la tarjeta |
| FILE | `src/components/v2/RequestActions.tsx` (**solo** el contenedor de `RequestActions`; `RevealActions` no se toca) |
| SAFE_TO_CHANGE | YES |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-12 · CARD_HORIZONTAL_INSET
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | 12 px a cada lado en **todos** los viewports: `x=12 w=366/406/315/355/355` |
| V2 | 12 px en móvil, **8 px desde md**: `ul` con `px-3 … md:px-2` (`RequestsPane.tsx:56`) → `x=8 w=323` (768), `x=8 w=363` (1280/1440) |
| EXACT_TARGET | `px-3` fijo: quitar `md:px-2` |
| CURRENT_VALUE | `8px` (md+) · `12px` (móvil) |
| TARGET_VALUE | `12px` en 5/5 viewports → tarjeta `w=315` (768), `w=355` (1280/1440) |
| FILE | `src/components/v2/RequestsPane.tsx:56` |
| SAFE_TO_CHANGE | YES (una clase) |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-13 · CARD_INNER_PADDING
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | `li` con `p-3.5` (14 px en los cuatro lados); la fila de identidad **no** tiene padding propio |
| V2 | `li` sin padding; el padding vive en `PersonRow` (`px-4 py-3`) y en `RequestActions` (`px-4 pb-3`) |
| EXACT_TARGET | `li` con `p-3.5`; fila de identidad sin padding; pie con `mt-3` |
| CURRENT_VALUE | `li` p=0 · fila 16/12 · acciones 16/12 |
| TARGET_VALUE | `li` 14/14/14/14 · fila 0 · pie 12 arriba |
| FILE | `src/components/v2/RequestsPane.tsx` |
| SAFE_TO_CHANGE | YES — **pero no tocar `views.tsx`**: `PersonRow` también lo usan Personas, Ajustes/bloqueados y reveal. La fila se compone localmente (ver §H) |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-14 · FILTER_TABS_CONTAINER
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | `x=12 y=184 w=355 h=44` (1440) · `x=12 y=113 w=366 h=44` (390); ítems 174/179 × 36 |
| V2 | registrado `x=0 w=379 h=44`; ítems `186×36` |
| EXACT_TARGET | Envolver en `<div className="px-3 pb-3 pt-3">` y quitar `className="mx-3 mb-3 mt-1"`; el grupo conserva `fullWidth` |
| CURRENT_VALUE | inset 0 (registrado) y separación vertical 4 px (`mt-1`) |
| TARGET_VALUE | inset 12 · `w=355` (1440) / `366` (390) · separación superior 12 px y **12 px** hasta la primera tarjeta (Magic: pestañas terminan en 228, tarjeta empieza en 240) |
| FILE | `src/components/v2/RequestsPane.tsx:34-41` |
| SAFE_TO_CHANGE | YES, con **verificación obligatoria**: las clases actuales (`flex w-full` + `mx-3`) predicen `x=12 w=379` (12 px de desborde recortado por el aside), no `x=0`; el registro dice `x=0 w=379`. Con el envoltorio `px-3` el resultado es correcto bajo **ambas** lecturas, pero CIAN debe medir el rect antes y después. |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-15 · NAME_TYPOGRAPHY
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | `text-[15px] font-semibold text-fg` |
| V2 | `font-semibold text-fg` sin tamaño → 16 px (`views.tsx:102`) |
| EXACT_TARGET | `text-[15px] font-semibold text-fg truncate` |
| CURRENT_VALUE | 16/600 |
| TARGET_VALUE | 15/600 |
| FILE | `src/components/v2/RequestsPane.tsx` (fila local) |
| SAFE_TO_CHANGE | YES |
| DATA/CONTRACT/OWNER | NO / NO / NO |

### RQ-16 · SECONDARY_LINE_TYPOGRAPHY
| Campo | Valor |
|---|---|
| Severity | LOW |
| MAGIC | `text-xs` = 12 px |
| V2 | `text-[13px]` (`views.tsx:103`) |
| EXACT_TARGET | `text-[12px] text-fg-muted truncate` (se conserva el color V2: el contenido es la ciudad, no el origen) |
| CURRENT_VALUE | 13 px |
| TARGET_VALUE | 12 px |
| FILE | `src/components/v2/RequestsPane.tsx` |
| SAFE_TO_CHANGE | YES |
| DATA/CONTRACT/OWNER | NO / NO / NO |

---

## E. TIMESTAMP · especificación cerrada

| Pregunta del gate | Respuesta verificada |
|---|---|
| **SOURCE FIELD** | `PrivateRequestVM.createdAt: UTC` — `src/contracts/models.ts:86`. ISO-8601 con `Z`. |
| **formatter** | No hay formateador relativo en el repo. `chat-format.ts` tiene `formatClock` (HH:mm) y `formatListTimestamp` (hora si es hoy, día/mes si no) — ninguno coincide con Magic, que usa **duración relativa**. Se añade un formateador local `requestAge(iso, now)` en `RequestsPane.tsx` (no se toca `chat-format.ts`, que es el módulo de Privados). |
| **timezone handling** | Ninguno necesario: diferencia entre instantes (`Date.now() - Date.parse(iso)`). No se corta por día natural, así que no hay ambigüedad de zona ni de DST. Prohibido `toLocale*` aquí. |
| **route/component** | `/chat/solicitudes` → `ChatShell` → `RequestsPane` → `RequestsWithRules` → fila de la tarjeta. |
| **empty/null behavior** | `createdAt` vacío o no parseable → `null` → **no se renderiza el nodo** (jamás `Invalid Date`, jamás `hace 0 min`). Fecha futura (reloj adelantado) → se recorta a `ahora`. |

**Vocabulario objetivo (el de Magic, medido en su fuente):**

| Duración | Texto |
|---|---|
| < 1 min | `ahora` |
| 1 – 59 min | `hace N min` |
| 1 – 23 h | `hace N h` |
| 1 día | `hace 1 día` |
| ≥ 2 días | `hace N días` |

**Forma sugerida (ilustrativa, no normativa en estilo):**

```ts
function requestAge(iso: string, now = Date.now()): string | null {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const min = Math.floor((now - t) / 60_000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}
```

**Valor esperado en el arnés (para que CIAN no lo tome por defecto).** La fixture usa
`ago(min) = new Date(Date.UTC(2026, 9, 22, 14, 0) - min*60_000)` — una fecha **fija**
(`fixtures.ts:43`). Con `now = 2026-10-30` las dos tarjetas deben leer **«hace 8 días»**. No es un
error que no diga «hace 1 h»: es la antigüedad real del dato de revisión, y cambia un día por cada
día que pase la captura. No se toca la fixture.

**Semántica:** `<time dateTime={createdAt}>` (mismo idioma que `ChatParts.tsx:336`). Sin `title`
adicional: Magic no lo tiene y añadiría información no visual.

---

## F. BADGE · especificación cerrada

| Atributo | Magic (medido) | V2 actual | Target |
|---|---|---|---|
| **position** | pie de tarjeta, izquierda, `justify-between` con los botones | `trailing` de la fila, arriba a la derecha | pie, izquierda |
| **offset** | `x = tarjeta + 15` (12 inset + 14 padding + 1 borde) | `x = 280` (1440) | `x = tarjeta + 15` |
| **size** | `h=24`, ancho intrínseco | `24` | `24` (**ya coincide**) |
| **radius** | `6` | `6` | `6` (**ya coincide**) |
| **tipografía** | 12/600, `padding 0 8` | 12/600, `0 8` | igual (**ya coincide**) |
| **color** | neutral `rgb(239,241,246)` / texto `rgb(80,89,108)` | idéntico | igual |
| **color condicional** | `warning` si faltan ≤2 días | no puede evaluarse: `expiresAt = null` | RQ-04, `BLOCKED_BY_DATA` |

**Separación de decisiones de branding:** el color de la **píldora de estado** es neutral y coincide.
El color que sí es decisión del owner es el del **contador de pestañas** (RQ-06.b y RQ-21): Magic
`rgb(255,45,149)` (`accent`) contra V2 `rgb(224,22,124)` (`accent-strong`). No se cambia: `accent` a
11 px sobre blanco no alcanza contraste de texto.

---

## G. FILTER COUNTS · qué existe y qué no

| Pregunta | Respuesta |
|---|---|
| **qué count real existe** | `requests.list({direction:'incoming'})` devuelve `Page<PrivateRequestVM> = { items, nextCursor }` (`models.ts:11`). El número real y verificable es **cuántos `items` tienen `status === 'pending'`**. |
| **qué count puede derivarse honestamente** | Ese mismo conteo **de la página cargada**, y solo se muestra cuando la lectura está **completa** (`nextCursor === null`). Con `limit = app.getRules().pageLimitMax` la página es la que el producto declara como máxima. |
| **qué count no existe** | El total global (`Page` no trae `total`), «nuevas desde tu última visita» (no hay estado de visita) y el conteo de las enviadas (Magic tampoco lo pinta). **No se sintetizan.** |

**Regla de pintado (idéntica en intención a `PendingRequestsBadge`, `ChatShell.tsx:136-142`):**

```text
badge = (lectura poblada AND nextCursor === null AND pending > 0) ? pending : undefined
```

- Nunca `0` (`SegmentedTabs` ya usa `item.badge ? … : null`).
- Nunca un número cuando hay más páginas: un `2` con `nextCursor ≠ null` sería una mentira por omisión.
- **No duplica tráfico**: el registro de recursos comparte lecturas por clave; `PendingRequestsBadge`
  ya hace exactamente esta lectura, así que el contador nuevo no abre una segunda suscripción.
- Sustitución opcional futura (`2+` con `nextCursor ≠ null`) requiere ampliar `badge?: number` a
  `number | string` en el primitivo. **No se recomienda en este lote.**

Implementación sugerida (patrón ya usado en `ChatShell`):

```tsx
function DirectionTabs(props) {
  const rules = useOp('app.getRules', undefined as never);        // hook siempre
  if (rules.status !== 'populated' || !rules.data) return <TabsWithoutBadge {...props} />;
  return <DirectionTabsWithRules limit={rules.data.pageLimitMax} {...props} />;
}
function DirectionTabsWithRules({ limit, ...props }) {
  const incoming = useOp('requests.list', { direction: 'incoming', cursor: null, limit }, ['incoming']);
  const complete = incoming.data != null && incoming.data.nextCursor === null;
  const pending = incoming.data?.items.filter((r) => r.status === 'pending').length ?? 0;
  return <Tabs pending={complete && pending > 0 ? pending : undefined} {...props} />;
}
```

---

## H. ACTIONS y composición de la tarjeta

| Atributo | Target |
|---|---|
| **order** | Rechazar → Aceptar (entrante pendiente). Enviada pendiente: Cancelar (sin cambio). Aceptada: `Abrir conversación` (sin cambio). |
| **icon** | `XIcon` en Rechazar, `CheckIcon` en Aceptar, `h-4 w-4`, `aria-hidden` |
| **size** | `size="sm"` = 36 px alto, radio 12, 14/600 (**ya coincide**) |
| **gap** | 6 px entre botones · 12 px entre el pie y la fila de identidad |
| **variant** | Rechazar `secondary`, Aceptar `primary` (**ya coincide**) |
| **disabled behavior** | Sin cambios: `OperationalButton` decide por capacidad y `loading` sigue mostrando el spinner del `Button` |
| **mobile wrapping** | El pie es `flex-wrap`; los dos botones con icono miden ≈210 px y caben en 338 px útiles a 390 sin partirse. No se envuelve el grupo de botones. |

**Recomposición de la tarjeta** (estructura Magic con los datos que sí existen):

```tsx
<li data-request-row className="rounded-2xl border border-line bg-surface p-3.5 shadow-e1">
  {/* fila de identidad: navegable igual que hoy, sin padding propio */}
  <RequestPersonRow p={request.counterparty} age={age} />

  {/* pie */}
  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
    <Badge tone={request.status === 'accepted' ? 'success' : 'neutral'}>{STATUS[request.status]}</Badge>
    <RequestActions request={request} refresh={list.retry} />
  </div>
</li>
```

**`RequestPersonRow` (local en `RequestsPane.tsx`, ~20 líneas).** Reproduce la fila de Magic:

```tsx
<Link|div className="flex items-center gap-3">        {/* sin px/py */}
  <ChatAvatar photo={p.photo} name={p.displayName} />  {/* 40 px, ya coincide */}
  <div className="min-w-0 flex-1">
    <div className="flex items-center justify-between gap-2">
      <p className="truncate text-[15px] font-semibold text-fg">{p.displayName}</p>
      {age && <time dateTime={createdAt} className="shrink-0 text-[12px] text-fg-muted">{age}</time>}
    </div>
    {p.city && <p className="truncate text-[12px] text-fg-muted">{p.city}</p>}
  </div>
</Link|div>
```

**Por qué no se reutiliza `PersonRow`.** `views.tsx:97` lo comparten **Personas**, **Ajustes/bloqueados**
y **reveal de foto**; cualquier cambio de tipografía o padding ahí se propaga a tres superficies fuera
de este gate. Duplicar 20 líneas es el precio de mantener el radio de impacto en una sola superficie.
Se retira el `hover:bg-surface-muted` de la fila (Magic no lo tiene y dentro de una tarjeta con padding
se ve como un parche flotante); el enlace sigue siendo navegable y con foco visible.

---

## I. Matriz responsiva de los 11

Base: ancho de panel medido — 390, 430, 340, 380, 380 (y su caja de contenido, que descuenta el borde
derecho de 1 px desde md). `card.x = 12`, `card.w = contenido − 24`.

| Delta | 390×844 | 430×932 | 768×1024 | 1280×800 | 1440×900 |
|---|---|---|---|---|---|
| RQ-12 inset | 12/12 (ya) | 12/12 (ya) | **8→12** | **8→12** | **8→12** |
| RQ-12 tarjeta w | 366 | 406 | **323→315** | **363→355** | **363→355** |
| RQ-13 padding | **0→14** | **0→14** | **0→14** | **0→14** | **0→14** |
| RQ-11 pie | **8→6** gap | **8→6** | **8→6** | **8→6** | **8→6** |
| RQ-14 pestañas x/w | **0→12 / 379→366** | **0→12 / 406** | **0→12 / 315** | **0→12 / 355** | **0→12 / 355** |
| RQ-14 y de tarjetas | **161→169** | **161→169** | **232→240** | **232→240** | **232→240** |
| RQ-15 nombre | 16→15 | 16→15 | 16→15 | 16→15 | 16→15 |
| RQ-16 secundaria | 13→12 | 13→12 | 13→12 | 13→12 | 13→12 |
| RQ-02 timestamp | ausente→12 px | idem | idem | idem | idem |
| RQ-03 badge | arriba-der → pie-izq | idem | idem | idem | idem |
| RQ-06 contador | — → «2» | «2» | «2» | «2» | «2» |
| RQ-09 / RQ-10 | orden + iconos | idem | idem | idem | idem |

Ninguno de los 11 usa variantes `md:`/`lg:`: todos son invariantes por breakpoint; lo único que cambia
es el ancho del panel. Los valores 390 y 1440 están **medidos**; 430/768/1280 se **derivan** del ancho
medido del panel en R1 (430 y 340/380 salen de `md:w-[340px]` y `lg:w-[380px]` de `ChatShell.tsx`).

---

## J. Archivos

**`FILES_TO_MODIFY = 2`, `FILES_TO_CREATE = 0`.**

| # | Archivo | Qué cambia |
|---|---|---|
| 1 | `src/components/v2/RequestsPane.tsx` | `requestAge()` + `RequestPersonRow` local + recomposición de la tarjeta (`p-3.5`, pie `mt-3`) + `ul` `px-3` (quita `md:px-2`) + envoltorio `px-3 pb-3 pt-3` de las pestañas + `DirectionTabs`/`DirectionTabsWithRules` con contador |
| 2 | `src/components/v2/RequestActions.tsx` | orden Rechazar→Aceptar, `leftIcon` X/Check, contenedor `flex flex-wrap items-center gap-1.5` sin padding |

**No se toca (lista explícita):**

`views.tsx` (Personas/Ajustes/reveal) · `ChatShell.tsx` · `ChatParts.tsx` (Privados FROZEN_100) ·
`RoomsPane.tsx` · `RevealRequests.tsx` · `ui/SegmentedTabs.tsx` (ya soporta `badge` con las clases de
Magic) · `ui/Badge.tsx` · `ui/Button.tsx` · `chat-format.ts` · `src/contracts/*` · `src/review/fixtures.ts` ·
cualquier ruta, adaptador, puerto, SQL o backend.

**Guardas obligatorias al terminar:**

1. `tsgo.exe --noEmit` → exit 0.
2. `vite build` → exit 0.
3. `src/test/request-actions.test.tsx` (4 casos) y `src/test/a11y-primitives.test.tsx` J3 en verde.
4. Privados: recaptura con los parámetros de Phase 1 → **14/14 PNG byte-idénticos**.
5. `SOURCE_HASH` antes/después del lote.

**Tests nuevos recomendados (no bloqueantes):** `requestAge` (null, inválida, futura, cada umbral) y la
regla del contador (`nextCursor ≠ null` → sin píldora; `0` → sin píldora).

---

## K. Secuencia sugerida para CODEX

1. **RQ-12 / RQ-14 primero** (geometría del contenedor): `ul` y envoltorio de pestañas. Es lo que mueve
   todos los rects; hacerlo antes evita re-medir dos veces.
2. **RQ-13 + RQ-11 + RQ-03** (una sola edición de la tarjeta: padding, pie, badge al pie).
3. **RQ-15 / RQ-16** en la fila local.
4. **RQ-02** (`requestAge` + `<time>`), luego **RQ-06** (contador con su regla).
5. **RQ-09 / RQ-10** al final, es el cambio de menor riesgo.
6. Medir, correr guardas, y entregar para la prueba del owner.

**Observación fuera de alcance (no cuenta en los 21).** Leyendo fuente (no visible en la evidencia):
para una solicitud **aceptada**, Magic pinta un `Button` secundario «Ir al chat» y V2 un enlace de texto
subrayado «Abrir conversación». Ninguna fixture produce ese estado, así que nunca se capturó. No se
clasifica aquí; necesitará su propia captura con un estado aceptado.

---

## L. Criterios de aceptación de la próxima prueba (CIAN)

- 5 viewports (390/430/768/1280/1440) con par Magic/V2 y `SOURCE_HASH` estable durante la captura.
- Rects esperados: pestañas `x=12`; tarjeta `x=12 w=315/355/355`; tarjetas en `y=169/240`; nombre 15/600;
  secundaria 12 px; botones 36 px con icono; pie con badge a la izquierda.
- Textos esperados: «hace 8 días» en ambas tarjetas (fecha fija de la fixture), «Recibidas 2».
- Privados: 14/14 PNG idénticos.

---

## M. OUTPUT

```text
GATE = V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1
AGENT = AGENTE 1 CIAN
MODE = READ_ONLY EXACT_DELTA_MAPPING

REQUESTS_DELTAS_TOTAL = 21

REQUESTS_CORRECTABLE_NOW = 11
REQUESTS_CORRECTABLE_MAPPED = 11/11
  RQ-02 TIMESTAMP · RQ-03 STATUS_BADGE_POSITION · RQ-06 FILTER_TABS_COUNT_BADGE
  RQ-09 ACTION_ORDER · RQ-10 ACTION_ICONS · RQ-11 ACTION_ROW_PLACEMENT
  RQ-12 CARD_HORIZONTAL_INSET · RQ-13 CARD_INNER_PADDING · RQ-14 FILTER_TABS_CONTAINER
  RQ-15 NAME_TYPOGRAPHY · RQ-16 SECONDARY_LINE_TYPOGRAPHY
  (RQ-14 lleva MEASUREMENT_CONFIRMATION_REQUIRED: el rect registrado y las clases actuales no concuerdan;
   la corrección propuesta es correcta bajo ambas lecturas)

REQUESTS_BLOCKED_BY_DATA = 2        (RQ-04, RQ-18)
REQUESTS_BLOCKED_BY_CONTRACT = 6    (RQ-01, RQ-05, RQ-07, RQ-17, RQ-19, RQ-20)
REQUESTS_OWNER_DECISION = 2         (RQ-08, RQ-21) + 2 sub-partes (RQ-02.b, RQ-06.b)

HIGH_DELTA_DECOMPOSED = YES
  VISUAL_CORRECTABLE = NO (no hay píxeles honestos que añadir; RQ-12/13/11 ya son la altura mínima)
  BLOCKED_BY_CONTRACT = cita del mensaje + línea de origen (34–104 px según líneas)
  NO_PROSTHETIC_SPACER = YES

FILES_TO_MODIFY = 2   (src/components/v2/RequestsPane.tsx, src/components/v2/RequestActions.tsx)
FILES_TO_CREATE = 0

PRIVADOS_TOUCHED = NO
ROOMS_TOUCHED = NO
UNCLASSIFIED_DELTAS = 0

READY_FOR_TARGETED_IMPLEMENTATION = YES

CODE_CHANGED = NO
APPROVED_CHANGED_BY_THIS_GATE = NO
APPROVED_CHANGED_BY_OTHER_SESSION = YES (ProfileHeader.tsx, routes/_app/perfil.tsx — Perfil, ajeno a este lote, no corregido)
SOURCE_HASH_SEALED = 50f99e297a751933f82311b57f462b8c04f8e39459d7ee01f953799b887e4f3d
SOURCE_HASH_NOW    = 7da98224cd133d82de5e63e5d995d445414dcbb1a9bb2822f16fa136dabd9fc0
REQUEST_SLICE_SHA256 = 4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_READY
STOP.
```

# GATE: `V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1`

| Campo | Valor |
|---|---|
| Agente | AGENTE 1 CIAN |
| Rol | INDEPENDENT VISUAL QA / OWNER PREVIEW |
| Modo | READ_ONLY EVIDENCE_CAPTURE + PREVIEW |
| Árbol canónico | `v2-integration/approved` |
| Fecha | 2026-10-30 |
| Autoridad Magic | `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip` |
| SHA-256 medido | `c4d20d79…69085fe` — **coincide con el autorizado** |
| Alcance | PERFIL + SETTINGS C1. **C2 fuera de alcance** (otra sesión trabaja ahí) |
| Naturaleza | sólo lectura: no se implementó, no se corrigió, no se tocó código |

---

## §0 · Lo que el owner debe mirar primero

Ocho capturas, dos superficies, móvil 390×844 y escritorio 1440×900, Magic contra V2. Están en
`V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1_EVIDENCE/`.

| # | Archivo | Qué demuestra |
|---|---|---|
| 1 | `MAGIC_PROFILE_MOBILE.png` | prototipo: avatar grande a la izquierda, edad+verificación, «Disponible fines de semana», chips, fotos reales con corazón |
| 2 | `V2_PROFILE_MOBILE.png` | sin hero card; avatar 96 circular centrado con el punto de presencia abajo a la derecha; título 28px; acciones de 44px pegadas al bio; 4 filtros (3 apagados) + nota de 13px; rejilla de 2 columnas |
| 3 | `MAGIC_PROFILE_DESKTOP.png` | prototipo en 1440: 3 columnas de fotos, panel de ajustes a la derecha |
| 4 | `V2_PROFILE_DESKTOP.png` | dos columnas (perfil + panel de ajustes), 4 columnas de fotos a 1280+, «Tu álbum» y «Permisos de foto» debajo |
| 5 | `MAGIC_SETTINGS_MOBILE.png` | prototipo: sin navegación de secciones en móvil (queda el enlace «← Ajustes»); aviso de prototipo superpuesto |
| 6 | `V2_SETTINGS_MOBILE.png` | navegación vertical de ancho completo (4 secciones) + contenido: esto es C1 hecho visible |
| 7 | `MAGIC_SETTINGS_DESKTOP.png` | 220px + contenido, fila activa blanca con sombra, h2 24, descripción 15, radios y filas con descripción |
| 8 | `V2_SETTINGS_DESKTOP.png` | misma geometría medida (220 + 32 + contenido en la misma x), misma tipografía, superficies agrupadas con `divide-y` |

La serie completa de 5 viewports (390/430/768/1280/1440) para las cuatro rutas capturadas está en la misma
carpeta, incluida la variante `-full.png` de página entera.

---

## §1 · Método y premisas corregidas

- **Magic** se ejecutó desde el ZIP autorizado, reextraído en carpeta nueva y vacía; sus 142 archivos son
  byte-idénticos al prototipo usado en los gates anteriores. Se entró con login real y se descartó el
  consentimiento «Sólo necesarias».
- **V2** se sirvió con el *Visual Review Harness* (`/__review?embed=1&path=…`), que monta el router y los
  componentes reales; `/perfil` exige sesión en producción, y el gate autoriza este harness como vía canónica.
- **`/ajustes/perfil` no existe.** `SECTIONS = { privacidad, notificaciones, bloqueos, apariencia }`
  (`src/routes/_app/ajustes/$section.tsx:15`), aunque la SPA devuelva 200 a cualquier ruta. Se capturaron las
  tres secciones equivalentes a las pedidas (`privacidad`, `notificaciones`, `bloqueos`) y además `apariencia`.
- **Medición**, no impresión: cada captura se acompaña de una sonda CDP (`Emulation.setDeviceMetricsOverride`,
  nunca `--window-size`) que registra cajas, tipografía, superficies, `grid-template-columns` y recortes.
- **Dos artefactos del prototipo**, para no confundirlos con defectos de V2: en móvil el punto de presencia de
  Magic flota al borde derecho de la fila (separado del avatar) y «Relaciones» queda cortada al borde de la
  pantalla. No se imitan.
- La captura móvil de Magic en Ajustes arrastra el aviso de prototipo («Instala Chactivo · Vista previa del
  flujo»); es un banner de desarrollo del propio prototipo y es el único texto recortado de esa superficie.

Cobertura: **20/20 combinaciones por lado** (4 rutas × 5 viewports), `scrollWidth == innerWidth` en todas.

---

## §2 · PERFIL — la implementación, medida

| Comprobación | Resultado | Medida |
|---|---|---|
| Avatar 96×96 circular | ✅ | contenedor 96×102; círculo 96, radio nativo (`perfil.tsx:82-83`) |
| Presencia abajo-derecha del avatar | ✅ | punto 14×14 `rgb(22,150,74)`, `dxRight = 0` |
| Sin tarjeta hero grande | ✅ | `heroCard = null` en ambos lados, 5/5 |
| Sin insignia textual «En línea» | ✅ | V2 `false`; Magic `true` |
| Acciones bajo el bio | ✅ | hueco bio→acciones 20px (390/430), 29px (768+) |
| Alto de acciones 44px | ✅ | «Editar perfil» 143×44 · «Ver como otros» 161×44 |
| Separación entre acciones 8px | ✅ | `row-gap: 8px` en ambos |
| Envoltura en móvil | ✅ | `flex-wrap`; 143+8+161 = 312 < 358 |
| Título escritorio 30/36/−0,7 | ✅ | 30px/800/36px/−0,7px desde 768; móvil 28px (decisión D13) |
| Rejilla 2→3→4 | ✅ | `173px 173px`@390 · `193px 193px`@430 · `232px×3`@768 · `175px×4`@1280 y @1440 |
| `aspect-square`, `gap-3`, `rounded-2xl` | ✅ | tiles 173×173 · 12px · 16px |
| Tile deshabilitada honesta | ✅ | «Agregar foto — Fotos adicionales aún no disponibles» |
| Nota de 13px | ✅ | 13/400/19,5 |
| Filas de ajustes ~70px | ⚠️ parcial | `[71,71,71,71,71,87]`@390 y `[71,71,71,71,88,87]`@1440 — las dos filas con chip «Pendiente» crecen |
| «Tu álbum» / «Permisos de foto» | ✅ | presentes (adiciones propias de V2) |
| Sin desbordamiento horizontal | ✅ | 5/5 viewports |

---

## §3 · PERFIL — diferencias que quedan (registro)

| ID | Elemento | Magic | V2 | Viewports | Sev. | Corregible | Dato | Contrato | Owner | Archivo |
|---|---|---|---|---|---|---|---|---|---|---|
| **P-01** | Acción secundaria «Ver como otros» | 169×44 · padding 0 20px | 161×44 · padding 0 16px | 5/5 | LOW | **YES** | NO | NO | NO | `src/routes/_app/perfil.tsx:99` |
| **P-02** | Fila de filtros del perfil | 14px/600 · alto 36 · px-3.5 | 13,5px/600 · alto 32 · px-3 py-1.5 | 5/5 | MED | **YES** | NO | NO | NO | `perfil.tsx:116-125` |
| **P-03** | Filas del panel de ajustes | 70–71px uniforme | 87–88px en las dos filas con «Pendiente» | 390, 430, 1280, 1440 | LOW | **YES** | NO | NO | NO | `perfil.tsx:153-166` |
| **P-04** | Nombre en «Permisos de foto» | sin superficie equivalente | nombre a 11px (390) / 51px (430), cortado a «C…» | 390, 430 | MED | **YES** | NO | NO | NO | `views.tsx:97-111` + `RevealRequests.tsx:24` |
| P-05 | Edad en el título | «Daniel, 28» | «Daniel» | 5/5 | — | NO | NO | **YES** | NO | `contracts/models.ts:49-55` |
| P-06 | Insignia de verificación | check azul | ausente | 5/5 | — | NO | NO | **YES** | NO | `contracts/models.ts:49-55` |
| P-07 | Disponibilidad | «Disponible fines de semana» | ausente | 5/5 | — | NO | **YES** | **YES** | NO | `contracts/models.ts:49-55` |
| P-08 | Chips de intereses | Trekking / Café / Diseño / Cine | ausentes (de ahí 121–145px vs 20–29px) | 5/5 | — | NO | **YES** | **YES** | NO | — |
| P-09 | Fotos reales y «me gusta» | 3 fotos + contador | 2 tiles (difuminada + agregar) | 5/5 | — | NO | **YES** | **YES** | NO | — |
| P-10 | Tercera pestaña y contador | «Relaciones» activa; «Comentarios 3» | «Reacciones» apagada, sin contador | 5/5 | — | NO | NO | **YES** | **YES** (D09) | `perfil.tsx:111-125` |
| P-11 | Título en móvil | 30px | 28px | 390, 430 | LOW | NO | NO | NO | **YES** (D13) | `perfil.tsx:88` |
| P-12 | «Tu álbum» / «Permisos de foto» | no existen | presentes | 5/5 | — | NO | NO | NO | NO | adición V2 (`NOT_A_DELTA`) |
| P-13 | Punto de presencia en móvil | flota al borde derecho (defecto Magic) | anclado al avatar | 390, 430 | — | NO | NO | NO | NO | `NOT_A_DELTA` |
| P-14 | Alineación del avatar en móvil | izquierda | centrado (`self-center sm:self-start`) | 390, 430 | — | NO | NO | NO | NO | `NOT_A_DELTA` |
| P-15 | Columnas terminales de la rejilla | 3 | 4 (lo exige el checklist) | 1280, 1440 | — | NO | NO | NO | NO | `NOT_A_DELTA` |
| P-16 | Alto del documento | 1517 / 900 | 2417 / 1680 | 5/5 | — | NO | NO | NO | NO | `NOT_A_DELTA` |

**Correctibles restantes: 4** (P-01 padding de 4px, P-02 tipografía de la fila segmentada, P-03 ritmo de dos
filas, P-04 truncado del nombre). Ninguna es una decisión de producto disfrazada de defecto: P-10, P-11 y
P-12–P-16 quedan registradas como decisiones, contrato o dato.

*P-02 es la más rentable*: V2 ya tiene el primitivo con las métricas de Magic (`ui/SegmentedTabs.tsx:41`,
`h-9 px-3.5 text-sm`); el perfil se dibuja a mano 4px más bajo y 0,5px más pequeño.

---

## §4 · SETTINGS C1 — la implementación, medida

| Comprobación | Resultado | Medida |
|---|---|---|
| `max-w-5xl` | ✅ | 220 + 32 + 708 = 960 = 1024 − 64 padding |
| Escritorio 220px + contenido | ✅ | nav 220px; contenido arranca en la **misma x** que Magic (412@1280, 492@1440) |
| Hueco 32px | ✅ | 32px |
| Nav vertical desde `md` | ✅ | 768: nav 220×291, 4 items de 43px |
| Móvil: vertical a ancho completo, **sin** pestañas horizontales | ✅ | tarjeta de 358/398px, 4 items de 51px |
| Estado activo visible (superficie/sombra) | ⚠️ parcial | `md+`: blanco + `shadow-e1`; en 390/430 blanco sobre tarjeta blanca → sólo color |
| Título de sección 24px | ✅ | 24/800/32/−0,6 — idéntico a Magic |
| Descripción 15px | ✅ | 15/400/22,5 — idéntico |
| `space-y-8` | ✅ | 32px entre bloques |
| Superficies agrupadas + `divide-y` + `rounded-2xl` | ✅ | blanco, borde 1px, radio 16, divisorias |
| Fila `py-3.5` | ✅ | fila de una línea = 52px (14 + 22,5 + 14) |
| Etiqueta 15px | ✅ | 15/600 |
| Foco visible | ✅ | `styles.css:214` outline 2px brand offset 3; ring interior en la nav (`$section.tsx:137`) |
| Deshabilitado/pendiente honesto | ✅ | nota de privacidad no certificada; chips «Pendiente» en perfil |
| Ninguna capacidad de backend encendida | ✅ | `capabilities.json` intacto; los interruptores operan sobre la capa de revisión |
| Sin desbordamiento horizontal | ✅ | 5/5 viewports × 3 secciones |

---

## §5 · SETTINGS — diferencias que quedan (registro)

| ID | Elemento | Magic | V2 | Viewports | Sev. | Corregible | Dato | Contrato | Owner | Archivo |
|---|---|---|---|---|---|---|---|---|---|---|
| **S-01** | Fila activa de la nav en móvil | sin nav en móvil | blanca sobre blanca: sólo cambia el color | 390, 430 | LOW | **YES** | NO | NO | NO | `$section.tsx:126-141` |
| S-02 | Etiqueta de la 3.ª sección | «Bloqueados» | «Bloqueos» | 5/5 | LOW | NO | NO | NO | **YES** | `$section.tsx:15` |
| S-03 | Composición de la nav | 5 secciones + 2 enlaces legales | 4 secciones | 5/5 | — | NO | NO | NO | **YES** | `NOT_A_DELTA` |
| S-04 | Grupos «¿Quién puede ver…?» | 2 grupos de radios | ausentes | 5/5 | — | NO | NO | **YES** | NO | — |
| S-05 | Descripción por fila | «Si lo desactivas…», «Nunca mostramos…» | sin descripción | 5/5 | — | NO | NO | NO | **YES** | copy de Ajustes |
| S-06 | «Revelar fotos de forma selectiva — Próximamente» | presente y apagada | ausente | 5/5 | — | NO | NO | **YES** | NO | — |
| S-07 | «Mostrar mi comuna», «Recibir comentarios privados» | presentes | ausentes | 5/5 | — | NO | **YES** | **YES** | NO | — |
| S-08 | Separación entre bloques | 0px medido | 32px (`space-y-8`) | 5/5 | — | NO | NO | NO | NO | `NOT_A_DELTA` |
| S-09 | Ancho de la caja del h2 | 477px | 708px | 1280, 1440 | — | NO | NO | NO | NO | `NOT_A_DELTA` (texto idéntico, sin efecto en píxeles) |
| S-10 | Geometría de la columna | nav 220 en x=240, contenido en x=492 | idéntico | 768+, 1280, 1440 | — | NO | NO | NO | NO | `NOT_A_DELTA` |

**Correctibles restantes: 1** (S-01). El resto es contrato, dato, copy o composición de producto. La geometría
C1 está cerrada: **no se encontró ninguna desviación de geometría** frente a Magic en 768/1280/1440.

---

## §6 · Revisión de truncado — 390 y 430 (obligatoria)

| ID | Viewport | Texto | Ancho visible / necesario | Superficie | Clasificación |
|---|---|---|---|---|---|
| T-01 | 390×844 | «Camila» | 11 / 53 px | Permisos de foto | **TRUNCATION_SHOULD_WRAP** |
| T-02 | 390×844 | «Valparaíso» | 11 / 64 px | Permisos de foto | **TRUNCATION_SHOULD_WRAP** |
| T-03 | 430×932 | «Camila» | 51 / 53 px | Permisos de foto | **TRUNCATION_SHOULD_WRAP** |
| T-04 | 430×932 | «Valparaíso» | 51 / 64 px | Permisos de foto | **TRUNCATION_SHOULD_WRAP** |
| T-05 | 390×844 | «Viña del Mar» | 69 / 77 px | Permisos de foto | **TRUNCATION_SHOULD_WRAP** |
| T-06 | 390×844 | fila «Fotos / Comentarios / Mis OPIN / Reacciones» | 358 / 371 px | filtros del perfil | TRUNCATION_CORRECT |
| T-07 | 390 y 430 | «Vista previa del flujo · prototipo» | 127 y 167 / 176 px | banner de Magic | TRUNCATION_CORRECT (no es producto) |
| — | 390 y 430 | **Ajustes completo** (nav + 3 secciones) | 0 recortes | Ajustes | TRUNCATION_CORRECT |

**Causa raíz de T-01…T-05** (una sola, cinco síntomas): en `PersonRow` el bloque del nombre es
`min-w-0 flex-1` con base 0, mientras el `trailing` (`span.text-right`, sin ancho acotado) reclama su
`max-content` de 251px. Flexbox le da su base completa y el nombre recibe el remanente: **11px**. El patrón
`min-w-0 + truncate` está bien puesto en el nombre, pero el que debería ceder es el texto de estado.

**T-06 es correcto**: el contenedor tiene `overflow-x: auto`, no hay «…» y «Reacciones» se lee completa; se
desplaza 13px. Magic corta peor («Relaciones» cortada al borde).

No se corrigió nada: el gate lo prohíbe expresamente.

---

## §7 · Estabilidad de fuentes (condición del gate)

El árbol cambia porque otra sesión trabaja en C2, así que se sellaron porciones.

| Slice | Archivos | SHA-256 antes | SHA-256 después | ¿Cambió durante la captura? |
|---|---|---|---|---|
| PROFILE | 7 (perfil + ProfileHeader/Editor, AlbumPanel, RevealRequests, views, PhotoPresentation) | `8ff9e703…cedb6` | `8ff9e703…cedb6` | **NO** |
| SETTINGS | 7 ($section + FormControls, NotificationOptIn, SafetyActions, FormAlert, ResourceView, views) | `c8b72915…369c40` | `c8b72915…369c40` | **NO** |

Ningún cambio ajeno en C2 invalida esta evidencia: las dos porciones están idénticas antes y después.

---

## §8 · Tipo y construcción

| Comprobación | Resultado | Detalle |
|---|---|---|
| `npm run typecheck` | **PASS** | ejecutado fuera del runner de CODEX |
| Build | **PASS** | `vite build` + nitro (`✓ built in 3.97s`), sin errores |

No se atribuye ningún bloqueo del runner de CODEX a regresión del código.

---

## §9 · Preview local

| Elemento | Estado |
|---|---|
| `PREVIEW_SERVER_STATUS` | **RUNNING** |
| Verificación HTTP (inmediatamente antes de este informe) | `http://127.0.0.1:4390/` → **200** |
| `PREVIEW_URL` | `http://127.0.0.1:4390/` |
| `PROFILE_PREVIEW_URL` | `http://127.0.0.1:4390/__review?embed=1&path=/perfil&theme=light&plan=free&res=normal&photo=blurred&notif=granted` → 200 |
| `SETTINGS_PREVIEW_URL` | `http://127.0.0.1:4390/__review?embed=1&path=/ajustes/privacidad&theme=light&plan=free&res=normal&photo=blurred&notif=granted` → 200 |
| Preview de Magic | **STOPPED** (cerrado tras la captura) |

Honestidad sobre el puerto: en la máquina siguen vivas otras instancias de Vite (`4173`, `4391`, `4392`) que
**no pertenecen a este gate** y no se tocaron. El 4390 es el único servidor que este gate dejó abierto, y es la
V2 canónica.

---

## §10 · Integridad

| Bandera | Valor |
|---|---|
| `CODE_CHANGED` | NO |
| `APPROVED_CHANGED_BY_THIS_GATE` | NO |
| `BACKEND_CHANGED` | NO |
| `SQL_EXECUTED` | NO |
| `PRODUCTION_CHANGED` | NO |
| `DEPLOY` | NO |
| `FIXTURE_CREATED` | NO (se usó el harness existente con sus parámetros públicos) |

Las herramientas de captura y las sondas viven en `%TEMP%/chactivo-magic-p2-ps-r1/tools/`, fuera del árbol
aprobado. La evidencia quedó en `..._EVIDENCE/` (90 archivos, 9,3 MB).

---

## §11 · OUTPUT

```
GATE = V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1
MAGIC_SHA256_CONFIRMED = YES
MAGIC_PREVIEW = STOPPED

PROFILE_VIEWPORTS = 5/5
SETTINGS_VIEWPORTS = 5/5
PROFILE_IMPLEMENTATION_VISIBLE = YES
SETTINGS_IMPLEMENTATION_VISIBLE = YES

PROFILE_CORRECTABLE_DELTAS_REMAINING = 4  (P-01, P-02, P-03, P-04)
SETTINGS_CORRECTABLE_DELTAS_REMAINING = 1  (S-01)
PROFILE_NON_CORRECTABLE_ROWS = 12  (contrato, dato, decisión o no-delta)
SETTINGS_NON_CORRECTABLE_ROWS = 9

PROFILE_TRUNCATION_REVIEW = PARTIAL  (5 casos SHOULD_WRAP en «Permisos de foto», una sola causa)
SETTINGS_TRUNCATION_REVIEW = PASS  (0 recortes a 390/430)
TRUNCATION_FIXED_IN_THIS_GATE = NO

PROFILE_SLICE_CHANGED_DURING_CAPTURE = NO
SETTINGS_SLICE_CHANGED_DURING_CAPTURE = NO
PROFILE_SLICE_SHA256 = 8ff9e703fd7632852676d8564ea4b80ff6645d2330e5a71b8f7b5dcd0c3cedb6
SETTINGS_SLICE_SHA256 = c8b729151ea6c9ed31fc1954fed8aed03d49cd67774616b70622fc648d369c40

AJUSTES_PERFIL_ROUTE_EXISTS = NO  (secciones canónicas capturadas: privacidad, notificaciones, bloqueos, apariencia)

OWNER_SCREENSHOTS = 8
EVIDENCE_FILES = 90

TYPECHECK = PASS
BUILD = PASS
PREVIEW_SERVER_STATUS = RUNNING
PREVIEW_URL = http://127.0.0.1:4390/
PROFILE_PREVIEW_URL = http://127.0.0.1:4390/__review?embed=1&path=/perfil&theme=light&plan=free&res=normal&photo=blurred&notif=granted
SETTINGS_PREVIEW_URL = http://127.0.0.1:4390/__review?embed=1&path=/ajustes/privacidad&theme=light&plan=free&res=normal&photo=blurred&notif=granted

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO: V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_READY
STOP.
```

---

## §12 · Resumen para decidir

1. **El cambio se ve.** Perfil: sin hero card, avatar 96 con presencia, acciones de 44px bajo el bio, filtros
   con nota honesta y rejilla 2→3→4 verificada por `grid-template-columns` en cada viewport. Ajustes: la
   geometría de C1 coincide con Magic al píxel en escritorio (misma x, mismo gap, misma tipografía).
2. **Cuatro correcciones visuales quedan en Perfil**, todas pequeñas y dos de ellas de una sola línea:
   el padding de 4px del botón secundario (P-01), la tipografía de la fila de filtros (P-02, el primitivo con
   métricas Magic ya existe), el ritmo de las dos filas con «Pendiente» (P-03) y el truncado del nombre (P-04).
3. **P-04 es el hallazgo que importa**: en «Permisos de foto» el nombre de la persona se recorta a «C…» porque
   el texto de estado se queda con 251px. Un arreglo de una clase (`min-w-0`/prioridad) lo resuelve, pero
   **no se tocó en este gate**.
4. **Una corrección en Ajustes** (S-01): en móvil la sección activa sólo se distingue por color; en escritorio
   sí tiene superficie y sombra.
5. **Lo que falta no es diseño**: edad, verificación, disponibilidad, intereses, fotos reales, contadores y la
   pestaña «Relaciones» están bloqueados por contrato o dato. C2 sigue fuera de esta captura.

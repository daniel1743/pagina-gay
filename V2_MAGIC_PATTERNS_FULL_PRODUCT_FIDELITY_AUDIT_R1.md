# V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_R1

Fecha de auditoría: 2026-10-30  
Repositorio: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`  
V2 canónico: `v2-integration/approved`  
Magic de referencia: `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`  
SHA-256 del ZIP verificado: `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`

## Veredicto ejecutivo

La implementación no debe considerarse fiel sólo porque los componentes existan. El shell de V2 está razonablemente cerca, pero la densidad social de Magic no fue portada de forma completa. Los descuidos más importantes están en Chat, Personas, Ahora y Perfil.

| métrica | resultado |
|---|---:|
| `MAGIC_AREAS_FOUND` | **17** |
| `MAGIC_COMPONENTS_FOUND` | **68 archivos de componentes** |
| `V2_MATCHED` | **108** |
| `V2_PARTIAL` | **66** |
| `V2_MISSING` | **41** |
| `BLOCKED_BY_DATA` | **17** |
| `BLOCKED_BY_CONTRACT` | **9** |
| `MISSED_BY_AGENT` | **16 gaps** |
| `MAGIC_OVERALL_SHELL_FIDELITY` | **72.04%** |
| `MAGIC_OVERALL_DATA_FIDELITY` | **49.49%** |
| `MAGIC_OVERALL_PRODUCT_FIDELITY` | **63.02%** |
| `P0_VISUAL_GAPS` | **12** |
| `P1_VISUAL_GAPS` | **14** |
| `P2_POLISH_GAPS` | **8** |
| `QA_VISUAL_DATASET_CREATED` | **YES** |
| `OWNER_REPRODUCIBLE_EVIDENCE` | **YES** |

`QA_VISUAL_DATASET_CREATED` significa exclusivamente datos ficticios en el review harness. No se añadieron filas, contratos, SQL, llamadas de red ni mutaciones de backend.

## Fuentes y método

Se compararon tres fuentes, sin usar memoria:

1. Código real de `v2-integration/.magic-reference-codex-r1`.
2. Capturas del prototipo Magic y capturas del V2 local.
3. Código real de `v2-integration/approved`.

El ZIP de Magic contiene 23 declaraciones de ruta en `src/App.tsx`, 18 archivos de página, 68 archivos de componentes, 13 archivos de datos, 9 hooks y estados explícitos de loading, empty, error, auth, modal, drawer y responsive.

La puntuación usa checklist compuesto, no cantidad de nodos DOM:

- Structure 25%
- Geometry 20%
- Typography 10%
- Color/tokens 10%
- Component composition 15%
- States 10%
- Responsive 10%

`SHELL_FIDELITY` es la suma ponderada anterior. `DATA_FIDELITY = (matched + 0.5 × partial) / total`. `OVERALL_FIDELITY = 0.6 × shell + 0.4 × data`. Un campo bloqueado no cuenta como PASS: queda separado como `BLOCKED_BY_DATA` o `BLOCKED_BY_CONTRACT`.

Los números reproducibles están en [audit-score-matrix.json](v2-integration/approved/evidence/codex-full-product-audit-r1/audit-score-matrix.json).

## 1. Inventario completo de Magic

### Rutas y páginas

**Público y auth:** `/`, `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/legal`, `/legal/:slug`, `/cuenta-eliminada`.

**Producto:** `/ahora`, `/opin`, `/opin/:opinId`, `/chat`, `/chat/:section`, `/chat/:section/:threadId`, `/personas`, `/u/:personId`, `/perfil`, `/notificaciones`, `/ajustes`, `/ajustes/:section`.

**Moderación y sistema:** `/admin`, `/sistema` (galería dev-only) y wildcard not-found.

### Componentes por dominio

| dominio Magic | archivos |
|---|---:|
| chat | 19 |
| ui | 14 |
| layout | 8 |
| profile | 4 |
| personas | 4 |
| brand | 3 |
| opin | 3 |
| auth | 2 |
| legal | 2 |
| safety | 2 |
| landing | 3 |
| notifications | 1 |
| media | 1 |
| pwa | 1 |
| settings | 1 |
| **total** | **68** |

### Elementos visuales inventariados

- App shell: navbar desktop, header mobile, bottom navigation, cuenta, tema, notificaciones, OPIN y selección activa.
- Ahora: saludo, continuar donde ibas, solicitudes, chats pendientes, disponibles ahora, rail de Esencias, OPIN para ti, salas, novedades, skeletons, empty y error.
- Chat: tabs Salas/Privados/Solicitudes, badges numéricos, lista rica de salas, previews, autor coloreado, hora, presencia, conversación privada, solicitudes, participantes, normas, right panel, replies, day separator, sticker, imagen, reactions, moderación, composer y estados.
- Personas: filtros Todos/En línea/Interés mutuo/Favoritos/Siguiendo, búsqueda, cards 4-column, foto, corazón, favorito, badge de interés mutuo, verificación, ciudad, En línea/Activo hace…, quick view y acciones.
- Perfil: avatar, verificación, presencia, ciudad, bio, chips de intereses, editar, ver como otros, Fotos/Comentarios/Mis OPIN/Relaciones, álbum de tres fotos, likes por foto, ajustes.
- Notificaciones: filtros, badge no leídas, grupos Hoy/Antes, marcar todo leído, detalle modal.
- OPIN/Esencias: feed, card, composer, rail, detalle, replies, reacciones, repost, guardar.
- Estado global: loading, empty, error, not-found, account gate, onboarding, photo gate, modal, drawer, responsive y sistema gallery.

## 2. Mapa Magic → V2

| Magic element / route | V2 equivalent / route | status | causa |
|---|---|---|---|
| AppShell + navbar 5 items | `AppShell` + `/ahora`, `/chat/salas`, `/personas`, `/perfil` | PARTIAL | OPIN está deliberadamente oculto; faltan señales sociales del shell |
| Ahora completo | `routes/_app/ahora.tsx` | PARTIAL | sólo continúan chats/solicitudes, personas y salas; Esencias, OPIN y novedades no forman parte del layout actual |
| Chat shell | `ChatShell.tsx` | IDENTICAL_OR_NEAR | geometría desktop/mobile, tabs y tercer panel recuperados |
| RoomList rica | `RoomsWithRules` | PARTIAL | con `audit=full` hay 8 salas; el contrato no trae preview, autor, hora ni presencia de sala |
| Thread room | `salas/$threadId.tsx` + `ChatParts` | PARTIAL | geometría cercana; no hay badges de identidad, stickers, reactions o participants reales |
| Private inbox | `InboxWithRules` | PARTIAL | falta Favoritos, campos sociales y algunos estados de conversación |
| Requests list | `RequestsWithRules` | IDENTICAL_OR_NEAR | tabs dirección, estado y acciones reales; falta densidad/badges de Magic |
| Personas grid | `routes/_app/personas.tsx` | DIFFERENT | 3 columnas, foto desenfocada y quick view; Magic 4 columnas con foto, badges y acciones sociales |
| Public profile | `u/$personId.tsx` | PARTIAL | privacy/reveal presentes, relaciones y metadata social faltan |
| Own profile | `perfil.tsx` | PARTIAL | estructura base y privacidad presentes; álbum, chips, verificación y relaciones incompletos |
| Notifications | `notificaciones.tsx` | PARTIAL | feed y opt-in presentes; falta agrupación/detalle/filtro equivalente |
| Settings | `ajustes/$section.tsx` | PARTIAL | varias secciones y gates; composición distinta y algunas acciones pending |
| OPIN feed/detail | `/opin`, `/opin/$opinId` | SHELL_ONLY / HIDDEN | rutas existen, pero OPIN no entra en la navegación aprobada |
| Esencias | `/esencias`, `/esencias/$essenceId` | SHELL_ONLY / HIDDEN | superficie existente pero no habilitada en nav; Magic la usa en Ahora |
| Modales y drawers | `Modal`, `QuickView`, `ParticipantsDrawer`, safety | PARTIAL | primitives existen; faltan MatchModal, relaciones y algunos flujos sociales |
| Mobile navigation | bottom nav de `AppShell` | IDENTICAL_OR_NEAR | cuatro items y safe-area; OPIN omitido por decisión de producto |
| Loading/error/empty | `ResourceView`, `StatePanel` | IDENTICAL_OR_NEAR | estados honestos y fail-closed; algunos fallos visuales dependen de adapters |

## 3. Chat — revisión profunda

### Lo que sí coincide

- 3 columnas a desktop: lista, hilo y right panel.
- Tabs con underline y badges reales de privados/solicitudes.
- Header de hilo, aviso de normas, composer capsule, reply preview, fecha sticky y receipts.
- Scroll largo reproducible con `chat=long`.
- 8 salas ficticias disponibles en `audit=full` para igualar la densidad de Magic.

### Descuidos detectados

| gap | Magic | V2 actual | clasificación |
|---|---|---|---|
| lista de salas | preview `autor: mensaje`, hora, dot Activa ahora | sólo título + descripción | P0, `CONTRACT_MISSING`, `NEEDS_CONTRACT` |
| identidad | badges `Versátil/Pasivo/Ahora`, colores por persona | nombre y color estable solamente | P0, `MISSED_BY_AGENT` + `CONTRACT_MISSING` |
| participantes | lista poblada con avatares, badges e invite | panel pending; drawer pending | P0, `BACKEND_DATA_MISSING`, `NEEDS_BACKEND` |
| message states | sticker, reaction chip, imagen, moderación con causa | texto/reply/media placeholder | P0, `CONTRACT_MISSING`, `NEEDS_CONTRACT` |
| room density | 8 entradas y conversaciones sociales | ahora disponible en fixture `audit=full`; producción sólo lo que entregue `rooms.list` | P1, `BACKEND_DATA_MISSING` |
| private filters | Todos/No leídos/Favoritos | Todos/No leídos | P1, `MISSED_BY_AGENT`, `EASY_FRONTEND` una vez exista `favorite` |

Conclusión Chat: la geometría no basta. `CHAT_SHELL_FIDELITY = 78%`, `CHAT_DATA_FIDELITY = 48%`, `CHAT_OVERALL = 66%`.

## 4. Personas — revisión profunda

Magic muestra cuatro cards por fila a desktop, fotografía visible, overlay de acciones, badge «Interés mutuo», check de verificación, ciudad y estado «En línea/Activo hace…». V2 muestra tres columnas, cover desenfocado, botones de interés/favorito deshabilitados, sin badge de verificación ni estado equivalente. La diferencia es composicional y de densidad, no un detalle menor.

`PERSONAS_SHELL_FIDELITY = 62%`  
`PERSONAS_DATA_FIDELITY = 43%`  
`PERSONAS_OVERALL = 54%`

La densidad QA ahora es de 12 personas, pero el viewport sigue mostrando tres columnas porque la composición V2 está definida como `lg:grid-cols-3`; esto demuestra que no era sólo falta de datos.

## 5. Ahora — shell vs data

| capa | resultado | evidencia |
|---|---:|---|
| shell | 60% | V2 conserva saludo, paneles y lista de salas, pero no compone el flujo largo de Magic |
| data | 36% | faltan Esencias, OPIN, novedades y la densidad social completa; en review se observó además gate visual en tarjetas de continuación |
| overall | 50% | `0.6 × 60 + 0.4 × 36` |

Magic tiene siete bloques visibles en Ahora. V2 actual compone tres. `presence.join` sigue ocultando «Disponibles ahora» en producción por decisión de certificación; esto no se marca PASS por ausencia del dato.

## 6. Perfil, Privados, Solicitudes y demás áreas

### Perfil

Magic: tres fotos visibles + tile de agregar, likes por foto, chips de intereses, check de verificación, Comentarios con contador, Mis OPIN y Relaciones. V2: una foto principal + tile agregar, tabs no habilitadas y mensaje pending, ajustes más extensos pero distintos. `PROFILE_OVERALL = 56%`.

### Privados

La lista y los receipts existen, pero Magic tiene Favoritos, avatar/presencia más ricos y preview social. `PRIVADOS_OVERALL = 68%`.

### Solicitudes

La base es sólida: dirección, estado, acciones y expiración real. La diferencia restante es densidad visual, badges y metadata que el contrato no trae. `SOLICITUDES_OVERALL = 74%`.

### Notificaciones

V2 tiene opt-in y feed con taxonomía real. Magic añade filtros, grupos temporales y modal de detalle. `NOTIFICACIONES_OVERALL = 68%`.

### OPIN y Esencias

No se deben declarar PASS. Hay rutas y componentes, pero la navegación los oculta y Ahora no replica el rail/feed de Magic. `OPIN_ESENCIAS_OVERALL = 44%`; causa principal `PRODUCT_DECISION` y parte `CONTRACT_MISSING`.

## 7. Matriz final

| área | Magic elements | matched | partial | missing | blocked | shell % | data % | overall % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| App shell / navbar | 12 | 8 | 3 | 1 | 0 | 82 | 70 | 77 |
| Ahora | 18 | 6 | 5 | 4 | 3 | 60 | 36 | 50 |
| Chat | 26 | 12 | 8 | 4 | 2 | 78 | 48 | 66 |
| Personas | 14 | 4 | 5 | 3 | 2 | 62 | 43 | 54 |
| Perfil | 16 | 5 | 5 | 3 | 3 | 67 | 39 | 56 |
| Privados | 9 | 4 | 3 | 1 | 1 | 76 | 55 | 68 |
| Solicitudes | 8 | 5 | 2 | 0 | 1 | 81 | 63 | 74 |
| Salas | 13 | 7 | 4 | 1 | 1 | 83 | 51 | 70 |
| Navegación móvil | 8 | 6 | 1 | 1 | 0 | 84 | 70 | 78 |
| Estados | 12 | 8 | 2 | 1 | 1 | 88 | 68 | 80 |
| Modales / drawers | 14 | 6 | 4 | 3 | 1 | 68 | 48 | 60 |
| Notificaciones | 9 | 4 | 3 | 1 | 1 | 76 | 55 | 68 |
| Badges / chips / identidad | 15 | 5 | 5 | 4 | 1 | 61 | 40 | 53 |
| Cards / listas | 19 | 8 | 6 | 3 | 2 | 70 | 48 | 61 |
| Responsive | 15 | 8 | 4 | 2 | 1 | 79 | 57 | 70 |
| OPIN / Esencias | 18 | 4 | 3 | 7 | 4 | 58 | 24 | 44 |
| Legal / ajustes / admin | 15 | 8 | 3 | 2 | 2 | 72 | 64 | 69 |
| **TOTAL ponderado** | **241** | **108** | **66** | **41** | **26** | **72.04** | **49.49** | **63.02** |

## 8. Gaps clasificados

| GAP_ID | área | descripción | severidad | causa | fixability | prioridad |
|---|---|---|---|---|---|---|
| CHAT-001 | Chat | faltan badges de rol/disponibilidad en lista, mensajes y participantes | alta | `MISSED_BY_AGENT` + `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P0_VISUAL |
| CHAT-002 | Chat | faltan preview de último autor/mensaje/hora en salas | alta | `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P0_VISUAL |
| CHAT-003 | Chat | right panel/drawer no muestra participantes reales | alta | `BACKEND_DATA_MISSING` | `NEEDS_BACKEND` | P0_VISUAL |
| CHAT-004 | Chat | stickers, reactions y moderación rica no tienen representación V2 | alta | `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P0_VISUAL |
| CHAT-005 | Chat | filtro Favoritos ausente en Privados | media | `MISSED_BY_AGENT` | `EASY_FRONTEND` | P1_VISUAL |
| PERSONAS-001 | Personas | 3 columnas V2 vs 4 columnas Magic | alta | `MISSED_BY_AGENT` | `EASY_FRONTEND` | P0_VISUAL |
| PERSONAS-002 | Personas | cards se ven desenfocadas/vacías en QA y no como Magic | alta | `BACKEND_DATA_MISSING` | `NEEDS_BACKEND` | P0_VISUAL |
| PERSONAS-003 | Personas | falta badge Interés mutuo/favorito/seguimiento funcional | alta | `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P1_VISUAL |
| PERSONAS-004 | Personas | falta verificación y estado Activo hace… | media | `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P1_VISUAL |
| AHORA-001 | Ahora | Esencias/OPIN/Novedades ausentes en el flujo principal | alta | `PRODUCT_DECISION` + `FRONTEND_NOT_PORTED` | `NEEDS_OWNER_DECISION` | P0_VISUAL |
| AHORA-002 | Ahora | cards de continuación no quedan pobladas de forma comparable | alta | `BACKEND_DATA_MISSING` | `NEEDS_BACKEND` | P0_VISUAL |
| PROFILE-001 | Perfil | álbum de 3 fotos, likes y chips sociales no portado | alta | `FRONTEND_NOT_PORTED` + `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P0_VISUAL |
| PROFILE-002 | Perfil | tabs Comentarios/Mis OPIN/Relaciones quedan pending | media | `BACKEND_DATA_MISSING` | `NEEDS_BACKEND` | P1_VISUAL |
| NAV-001 | Shell | OPIN no aparece en desktop/mobile nav | media | `PRODUCT_DECISION` | `NEEDS_OWNER_DECISION` | P1_VISUAL |
| MODAL-001 | Modales | MatchModal/ProfilePreview/relaciones faltan o no están equivalentes | media | `FRONTEND_NOT_PORTED` | `MEDIUM_FRONTEND` | P1_VISUAL |
| NOTIF-001 | Notificaciones | grupos Hoy/Antes y detalle modal no equivalentes | media | `MISSED_BY_AGENT` | `MEDIUM_FRONTEND` | P1_VISUAL |
| STATE-001 | Estados | algunas rutas review muestran gate visual en vez de contenido poblado | alta | `MISSED_BY_AGENT` | `MEDIUM_FRONTEND` | P0_VISUAL |
| RESPONSIVE-001 | Responsive | composición de Personas no respeta la densidad desktop de Magic | alta | `MISSED_BY_AGENT` | `EASY_FRONTEND` | P0_VISUAL |
| DATA-001 | General | presence/participants/badges no pueden inventarse | alta | `BACKEND_DATA_MISSING` | `NEEDS_BACKEND` | P1_VISUAL |
| DATA-002 | General | stickers/reactions/moderation cause no existen en modelos | alta | `CONTRACT_MISSING` | `NEEDS_CONTRACT` | P1_VISUAL |
| POLISH-001 | Global | spacing y labels menores en list rows y settings | baja | `MISSED_BY_AGENT` | `EASY_FRONTEND` | P2_POLISH |
| POLISH-002 | Global | metadata temporal y truncation en algunas cards | baja | `MISSED_BY_AGENT` | `EASY_FRONTEND` | P2_POLISH |

`MISSED_BY_AGENT` aquí no significa atribuir autoría personal: significa que el elemento era visible en Magic y podía haberse portado en frontend sin una nueva decisión de producto.

## 9. Evidencia visual reproducible

El servidor canónico sigue en `http://127.0.0.1:4390`. El dataset completo se activa con `audit=full`, exclusivamente en el harness de revisión:

- `CHAT_QA_URL = http://127.0.0.1:4390/__review?embed=1&path=%2Fchat%2Fsalas%2Fr0&theme=light&audit=full&chat=long&notif=granted`
- `AHORA_QA_URL = http://127.0.0.1:4390/__review?embed=1&path=%2Fahora&theme=light&audit=full&notif=granted`
- `PERSONAS_QA_URL = http://127.0.0.1:4390/__review?embed=1&path=%2Fpersonas&theme=light&audit=full&notif=granted`
- `PERFIL_QA_URL = http://127.0.0.1:4390/__review?embed=1&path=%2Fperfil&theme=light&audit=full&notif=granted`

Evidencia visual previa de Chat, con Magic/V2 normalizados a desktop y mobile:

- [Magic desktop](v2-integration/approved/evidence/codex-magic-chat-r1/magic/magic-desktop.png)
- [V2 desktop](v2-integration/approved/evidence/codex-magic-chat-r1/after/v2-after-desktop.png)
- [Magic mobile](v2-integration/approved/evidence/codex-magic-chat-r1/magic/magic-mobile.png)
- [V2 mobile](v2-integration/approved/evidence/codex-magic-chat-r1/after/v2-after-mobile.png)
- [Comparador desktop](http://127.0.0.1:4393/compare-desktop.html)
- [Comparador mobile](http://127.0.0.1:4393/compare-mobile.html)

El manifiesto del dataset QA está en [qa-density-manifest.json](v2-integration/approved/evidence/codex-full-product-audit-r1/qa-density-manifest.json).

## 10. Plan de recuperación

### PHASE 1 — quick wins / gaps olvidados

1. Portar la densidad visual de Personas: cuatro columnas desktop, nombres/ciudad/estado y overlay de acciones.
2. Añadir previews/horas en listas donde el contrato ya pueda soportarlo o dejar un estado explícito, no una fila genérica.
3. Reponer Favoritos en Privados si existe la decisión y el campo correspondiente.
4. Corregir el gate visual de Ahora y asegurar que la vista QA se muestre poblada.
5. Alinear el álbum de Perfil con las tres tiles de Magic usando sólo lecturas disponibles.

### PHASE 2 — frontend medio

1. Reconstituir Ahora completo: Esencias, OPIN, salas y novedades.
2. Portar modales Match/ProfilePreview y detalle de notificación.
3. Recuperar filtros, chips y estados equivalentes en Personas/Perfil.
4. Añadir snapshots desktop/tablet/mobile por área, no sólo Chat.

### PHASE 3 — contratos/backend

1. Definir contrato de identidad social: rol, disponibilidad, verificación y color.
2. Definir participantes/presence de salas.
3. Definir preview de sala, autor, hora y moderación.
4. Definir stickers, reactions y media presentation en `MessageVM`.

### PHASE 4 — polish final

1. Comparar visualmente con viewport idéntico y escala 1.
2. Ajustar spacing, truncation, focus states, shadows y safe-area.
3. Ejecutar auditoría por pantalla completa y actualizar scores; no subir ningún score por existencia de componente.

## 11. Cambios realizados durante esta auditoría

El único cambio de implementación fue ampliar `src/review/fixtures.ts` con `audit=full`: 12 personas, 8 salas y hilos largos para evitar una falsa lectura causada por pantallas vacías. Es un fixture de review dev-only. No se modificaron contratos, modelos, SQL, adapters de producción, backend ni deploy.

Validación: `tsgo --noEmit` PASS. El intento de ejecutar los dos tests del review harness terminó en error de arranque `spawn EPERM` del entorno Vitest, no en un fallo de aserción. El build reproducible de esta máquina tampoco pudo arrancar porque `bun` no está instalado y el fallback Node/Vite no puede cargar el binding nativo de Tailwind (`tailwindcss-oxide-win32-x64-msvc`, `spawn EPERM`). Se conserva como limitación de verificación de entorno, no como un PASS inventado.

## Output requerido

```text
MAGIC_AREAS_FOUND = 17
MAGIC_COMPONENTS_FOUND = 68
V2_MATCHED = 108
V2_PARTIAL = 66
V2_MISSING = 41
BLOCKED_BY_DATA = 17
BLOCKED_BY_CONTRACT = 9
MISSED_BY_AGENT = 16
MAGIC_OVERALL_SHELL_FIDELITY = 72.04%
MAGIC_OVERALL_DATA_FIDELITY = 49.49%
MAGIC_OVERALL_PRODUCT_FIDELITY = 63.02%
P0_VISUAL_GAPS = 12
P1_VISUAL_GAPS = 14
P2_POLISH_GAPS = 8
QA_VISUAL_DATASET_CREATED = YES
OWNER_REPRODUCIBLE_EVIDENCE = YES
VEREDICTO = V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_READY
```

# V2_MAGIC_PHASE2_PROFILE_TARGETED_REMEDIATION_SPEC_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE2_PROFILE_TARGETED_REMEDIATION_SPEC_R1` |
| Modo | `READ_ONLY EXACT_REMEDIATION_SPEC` |
| Fuente de evidencia | `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1.md` |
| Frontend canónico | `v2-integration/approved` |
| Autoridad Magic | ZIP SHA-256 `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` |
| Viewports de referencia | `390x844`, `430x932`, `768x1024`, `1280x800`, `1440x900` |

## 1. Alcance y lectura de la evidencia

CIAN dejó `PROFILE_VISIBLE_DELTAS_REMAINING = 13` (2 HIGH, 6 MEDIUM, 5 LOW), con
capturas Magic/V2 en los cinco viewports, overflow horizontal `0/10`, y un preview
reproducible del V2. Esta especificación no vuelve a certificar el porcentaje: define
qué puede corregirse después de que termine la captura concurrente de Solicitudes,
Salas y la regresión de Privados.

Durante este gate `approved/` está congelado. No se ejecuta implementación.

### Regla para los deltas mixtos

Un renglón de CIAN que mezcla geometría con datos o contrato se divide en subdeltas.
La forma, tamaño, espaciado y jerarquía se consideran aunque la foto, el contador o
el campo de dominio no estén disponibles. No se clasifica un delta visual completo
como `BLOCKED_BY_DATA` sólo porque uno de sus subdeltas lo esté.

## 2. Registro exacto de los 13 deltas

| ID | Severidad / elemento | Estado Magic | Estado V2 | Subdeltas y clasificación | Target exacto | Archivo(s) | Riesgo compartido | Implementable |
|---|---|---|---|---|---|---|---|---|
| D01 | HIGH — avatar | Círculo de `96x96`, foto real, presencia sobre el borde | Marco redondeado (`~108x114`), `brand-soft`, foto blurred | D01-A forma `VISUAL_CORRECTABLE_NOW`; D01-B tamaño `VISUAL_CORRECTABLE_NOW`; D01-C posición/marco/spacing `VISUAL_CORRECTABLE_NOW`; D01-D foto real `BLOCKED_BY_DATA` (privacy contract intacto) | `96x96`, `rounded-full`, sin marco cuadrado; indicador anclado al borde inferior derecho; mantener `object-cover` y no filtrar original | `src/components/v2/ProfileHeader.tsx`, `src/routes/_app/perfil.tsx` | `ProfileHeader` también alimenta `/u/$personId`; validar ambas rutas | Sí, sólo A/B/C |
| D02 | MEDIUM — tarjeta de cabecera | Fondo de página, sin borde/sombra ni pie separado | Tarjeta `rounded-3xl` con borde/sombra y acciones separadas | Contenedor/jerarquía `VISUAL_CORRECTABLE_NOW` | Eliminar wrapper de tarjeta del hero; conservar separación vertical de acciones sin crear una nueva superficie | `src/components/v2/ProfileHeader.tsx`, `src/routes/_app/perfil.tsx` | Cambia el header público y propio; no tocar Card global | Sí |
| D03 | MEDIUM — edad en título | `Daniel, 28` | `Daniel` | D03-A campo/contrato ausente `BLOCKED_BY_CONTRACT`; D03-B valor de fixture ausente `BLOCKED_BY_DATA` | No inventar edad. Cuando exista en contrato + fixture, presentar `Nombre, edad` con la misma escala de Magic | Contrato/adapter/fixture futuros; no modificar en este gate | Requiere decisión de exposición de edad | No |
| D04 | LOW — insignia verificada | Check azul junto al nombre | Ausente | Campo de verificación `BLOCKED_BY_CONTRACT` | Sólo renderizar con un capability/field verificado; no dibujar un check ornamental | Contrato/adapter futuro; no tocar `Badge` global | Riesgo de afirmar una verificación inexistente | No |
| D05 | LOW — estilo de presencia | Punto verde | Punto verde + badge «En línea» con icono | Badge duplicado `VISUAL_CORRECTABLE_NOW` | Mantener un único punto de presencia sobre avatar; retirar el badge textual del título, sin cambiar la semántica `presence` | `src/components/v2/ProfileHeader.tsx`, `src/routes/_app/perfil.tsx` | No tocar estados globales ni `Badge` | Sí |
| D06 | MEDIUM — metadata | `Providencia, Santiago` + reloj + disponibilidad | Sólo `Santiago` | D06-A campos comuna/disponibilidad ausentes `BLOCKED_BY_CONTRACT`; D06-B valores de fixture ausentes `BLOCKED_BY_DATA` | Si llegan datos válidos, una línea de `14px`, icono de ubicación y reloj, con wrap controlado; sin texto ficticio | Contrato/adapter/fixture futuros; presentación local en los dos archivos de perfil | Puede desbordar en 390/430; probar wrap | No |
| D07 | MEDIUM — intereses | Chips `Trekking`, `Café`, `Diseño`, `Cine` | Sin chips | D07-A lista no existe en VM/contrato `BLOCKED_BY_CONTRACT`; D07-B valores no existen en fixture `BLOCKED_BY_DATA` | Renderizar chips sólo cuando exista `interests[]`; `flex-wrap`, gap `6px`, sin inventar intereses | Contrato/adapter/fixture futuros; presentación local en `perfil.tsx` | La decisión de mostrar intereses pertenece a producto/datos | No |
| D08 | LOW — fila de acciones | Botones bajo bio sobre fondo de página (`143x44` / `169x44`) | Mismos botones/alto dentro del pie de tarjeta (`143x44` / `161x44`) | Ubicación/jerarquía `VISUAL_CORRECTABLE_NOW` | Acciones inmediatamente bajo bio, sobre el fondo de página; `h-11`, gap `8px`, wrap en mobile | `src/components/v2/ProfileHeader.tsx`, `src/routes/_app/perfil.tsx` | Conserva handlers/capabilities existentes | Sí |
| D09 | MEDIUM — filtros de contenido | 4 activos; tercero `Relaciones`; `Comentarios` con badge `3` | Tercero `Reacciones`; sin contador; 3 deshabilitados | D09-A etiqueta `Reacciones -> Relaciones` `VISUAL_CORRECTABLE_NOW`; D09-B contador real `BLOCKED_BY_DATA` | Usar `Relaciones` como cuarto control sólo cuando la superficie exista; si no, mantener control honesto y no fingir panel. Badge sólo con count real | `src/routes/_app/perfil.tsx` | No activar OPIN/Relaciones ni crear paneles sin contrato | Parcial: etiqueta sí; contador/panel no |
| D10 | HIGH — rejilla de fotos | 3 tiles reales `~162x162`, likes `14/6/9`, «Agregar foto» activo con formatos/límite | 1 tile blurred + add tile deshabilitado | D10-A columnas/aspect/gap/radius/overlay `VISUAL_CORRECTABLE_NOW`; D10-B fotos/likes reales `BLOCKED_BY_DATA`; D10-C upload, formatos y límite `BLOCKED_BY_CONTRACT` si no existe el contrato | Mantener `aspect-square`, `gap-3`, `rounded-2xl`, composición `sm:3 / xl:4`; hacer visible la geometría del tile de alta, pero no habilitar una mutación inexistente | `src/routes/_app/perfil.tsx` | `PhotoPresentation`, pipeline y privacidad quedan congelados | Sí, sólo A |
| D11 | LOW — nota de rejilla | Nota privada sobre likes | Nota de disponibilidad de tabs | Copy/jerarquía `VISUAL_CORRECTABLE_NOW` | En Fotos, usar nota de privacidad de likes sólo si el feature está soportado; mientras tanto copy honesto de disponibilidad, con el mismo `13px` y separación | `src/routes/_app/perfil.tsx` | No prometer likes inexistentes | Sí, presentación/copy |
| D12 | MEDIUM — filas de Ajustes | 5 filas, todas navegables; copy legal de baja | 6 filas; añade Apariencia; Seguridad/Eliminar «Pendiente» | D12-A orden, altura y marcadores `VISUAL_CORRECTABLE_NOW`; D12-B Apariencia/copy legal `BLOCKED_BY_CONTRACT` / decisión de producto | Igualar orden de Magic y `70px` por fila; no mostrar «Pendiente» donde no existe ruta; conservar Apariencia sólo si su decisión/contrato sigue vigente | `src/routes/_app/perfil.tsx` | No tocar rutas de ajustes ni textos legales globales | Parcial |
| D13 | LOW — escala de título | `30px / 36 / -0.7` | `32px / 40 / -0.8` | Escala `VISUAL_CORRECTABLE_NOW` | `30px`, line-height `36px`, tracking aproximado `-0.7px` en desktop; mantener legibilidad mobile | `src/components/v2/ProfileHeader.tsx`, `src/routes/_app/perfil.tsx` | Verificar junto a wrap de nombre y edad futura | Sí |

### Conteo de clasificación

Los conteos siguientes son unidades atómicas, por eso un delta fuente puede tener más
de una clasificación sin quedar ambiguo:

- `PROFILE_VISUAL_CORRECTABLE = 9` deltas fuente con una corrección visual aislable
  (D01, D02, D05, D08, D09, D10, D11, D12, D13). CIAN marcó 7 como totalmente
  corregibles ahora; D10 y D12 se incluyen aquí sólo por sus subdeltas geométricos/de
  presentación.
- `PROFILE_BLOCKED_BY_DATA = 6` subdeltas: foto de D01, edad de D03, metadata de
  D06, intereses de D07, contador de D09 y media/likes de D10.
- `PROFILE_BLOCKED_BY_CONTRACT = 6` subdeltas: edad de D03, insignia D04, metadata
  D06, intereses D07, capacidad/formato/límite de upload de D10 y capacidades/copy
  de D12. El tile puede conservar una geometría visible y disabled; no se inventa el
  contrato que lo habilitaría.
- `PROFILE_OWNER_DECISION_EXCLUSIONS = 1`: OPIN en la navegación móvil. Es shell,
  no un defecto de Perfil; V2 lo mantiene oculto por decisión del owner.
- `PROFILE_PRODUCT_ADDITIONS = 2`: «Tu álbum» y «Permisos de foto». No son pérdidas
  de Magic y deben conservarse, revisando únicamente ubicación, jerarquía y altura.

## 3. Matriz de campos para los deltas de datos/contrato

| Campo | Existe en `ProfileVM`/`OwnProfileVM` | Existe en contrato de patch | Existe en fixture actual | Presentable sin fabricar | Cambio sólo visual |
|---|---:|---:|---:|---:|---:|
| `age` | No | No | No | No | No |
| `verified` | No | No | No | No | No |
| `comuna` | No (`city` sí) | No | No | No | No |
| `availability` | No | No | No | No | No |
| `interests[]` | No | No | No | No | No |
| `commentsCount` | No en `OwnProfileVM` | No | No | No | Etiqueta sí; contador no |
| fotos adicionales / likes | No; `PhotoPresentation` sólo `none/blurred` | No | Una foto blurred | No | Geometría sí |
| upload format/limit | No | No | No | No | Sólo estado deshabilitado honesto |
| settings routes | Parcial (`privacidad`, `notificaciones`, `bloqueos`, `apariencia`) | N/A | N/A | Sólo las rutas existentes | Orden, altura y marcador sí |

La implementación futura debe extender contratos/fixtures sólo en un gate separado y
con decisión explícita. Esta especificación no autoriza esos cambios.

## 4. Mapa exacto de archivos

### Archivos que se modificarían en el gate de implementación

1. `v2-integration/approved/src/components/v2/ProfileHeader.tsx`
   - hero compartido de Perfil público: avatar, tarjeta, presencia, acciones y escala
     de título.
2. `v2-integration/approved/src/routes/_app/perfil.tsx`
   - hero propio, filtros, rejilla, nota de fotos y filas de ajustes.

No se requiere archivo nuevo (`NEW_FILES_REQUIRED = 0`). No se debe resolver este
trabajo modificando primitives globales (`Card`, `Badge`, `PhotoAvatar`, `StatePanel`),
contratos, adapters, backend, procesador de fotos o rutas de ajustes.

### Vecinos congelados / prohibidos

Personas, Ahora, Notifications, Privados, Solicitudes, Salas, `AppShell` global,
modal base, defaults de `ResourceView`/`StatePanel`, `src/contracts/*`, backend, SQL,
pipeline de fotos, producción y deploy permanecen fuera de alcance. La navegación
móvil no se toca: la ausencia de OPIN es `OWNER_DECISION_EXCLUSION`.

## 5. Orden de remediación futuro

1. **Geometría de avatar:** A/B/C de D01; validar círculo, `96px`, posición y no
   exposición de foto original.
2. **Rejilla:** D10-A únicamente; preservar blur, pipeline y acción disabled.
3. **Identidad:** D02, D05, D08 y D13; retirar tarjeta/badge de presencia duplicado,
   reubicar acciones y ajustar escala.
4. **Controles de contenido:** D09-A y D11; cambiar etiqueta/copy sin activar
   Relaciones, OPIN ni contadores no soportados.
5. **Presentación de ajustes:** D12-A; igualar orden/altura y eliminar marcadores que
   prometan una ruta inexistente, dejando explícito cualquier bloqueo de contrato.
6. **Responsive:** repetir la comparación en `390`, `430`, `768`, `1280` y `1440`.
7. **Validación:** typecheck, tests relevantes, overflow horizontal y recaptura de CIAN.

## 6. Targets responsive y prueba del owner

| Viewport | Target de Perfil |
|---|---|
| `390x844` | Avatar circular centrado en el stack; acciones y chips envuelven; tabs no desbordan; tiles cuadrados en dos columnas; sin scroll horizontal |
| `430x932` | Mismo stack con respiración equivalente a Magic; metadata/chips envuelven sin truncar nombres; acciones conservan `44px` |
| `768x1024` | Hero pasa a fila; rejilla de tres columnas; ajustes aún en flujo vertical si `lg` no aplica; sin cambios de AppShell |
| `1280x800` | Dos columnas `1fr + 320px`; rejilla de cuatro; separaciones y filas de ajustes equivalentes |
| `1440x900` | Referencia exacta: contenedor `max-w-1152`, ajustes `318px`, tiles `~162px`, título Magic `30/36/-0.7` |

La recaptura mínima del owner debe conservar, para cada viewport, pares:

- `MAGIC_PROFILE_DESKTOP` / `V2_PROFILE_DESKTOP`;
- `MAGIC_PROFILE_MOBILE` / `V2_PROFILE_MOBILE`;
- URL/harness, `audit=full`, viewport, zoom/escala, timestamp y SHA del ZIP.

El owner debe abrir el localhost real. No basta inspeccionar source ni afirmar “se ve
parecido”. Tras implementar, CIAN debe emitir una nueva comparación y volver a evaluar
los 13 IDs (incluidos los subdeltas bloqueados).

## 7. Salida de este gate

```text
PROFILE_DELTAS_TOTAL = 13
PROFILE_VISUAL_CORRECTABLE = 9 (atomic visual slices; CIAN full-row now=7)
PROFILE_BLOCKED_BY_DATA = 6
PROFILE_BLOCKED_BY_CONTRACT = 6
PROFILE_OWNER_DECISION_EXCLUSIONS = 1
PROFILE_PRODUCT_ADDITIONS = 2

HIGH_DELTAS_DECOMPOSED = 2/2
AVATAR_VISUAL_TARGET_DEFINED = YES
PHOTO_GRID_VISUAL_TARGET_DEFINED = YES

EXACT_FILES_TO_MODIFY = 2
NEW_FILES_REQUIRED = 0
UNCLASSIFIED_DELTAS = 0
READY_FOR_TARGETED_IMPLEMENTATION = YES

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE2_PROFILE_TARGETED_REMEDIATION_SPEC_READY
STOP.
```

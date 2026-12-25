# V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1` |
| Agente | `AGENTE 1 CIAN` |
| Rol | `INDEPENDENT VISUAL QA / OWNER PREVIEW` |
| Modo | `READ_ONLY EVIDENCE_CAPTURE + PREVIEW_SERVER` |
| Frontend canónico | `v2-integration/approved` |
| Autoridad visual | `magic-approved.zip` — SHA-256 `c4d20d79…85fe` **verificado** |
| Evidencia | `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1_EVIDENCE/` (13 PNG + `profile-captures.json`) |
| Fecha | 2026-10-30 |

---

## A. Qué se levantó

| Servidor | Comando | Puerto | Estado |
|---|---|---|---|
| **V2 canónico real** | `node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1` (cwd `v2-integration/approved`) | 4390 | **RUNNING** |
| Magic (referencia, no preview) | `node node_modules/vite/bin/vite.js --port 5210 --strictPort` (cwd = prototipo descomprimido del ZIP) | 5210 | RUNNING |

El prototipo se descomprimió en un directorio temporal propio y sus dependencias se enlazaron con
una unión a una caché aislada; el ZIP se verificó por SHA-256 antes de servir nada
(`c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe`, coincide con la autoridad).

Archivos que CODEX declara haber cambiado, medidos aquí y **no tocados por este gate**:

| Archivo | sha256 | mtime |
|---|---|---|
| `src/components/v2/ProfileHeader.tsx` | `4364f54c3a1b232eb255b2bd8cc11720db1a4fd8a16ad2846d3db71f10f38be5` | 2026-10-30T13:53:30 |
| `src/routes/_app/perfil.tsx` | `fce64caf548e435c5708efd7f8195b9739258fbfcf0ecb11bd83f69f6a32aa91` | 2026-10-30T13:53:37 |

---

## B. Captura

Método: CDP directo (`Emulation.setDeviceMetricsOverride`, `deviceScaleFactor=1`), nunca
`--window-size`. Magic entra por su propio formulario (`daniel@correo.cl`) y navega a `/perfil` por
`pushState`; V2 se captura por el harness de revisión (`/__review?embed=1&path=/perfil`), que monta el
router y los componentes **reales** con fixtures visuales.

| Artefacto exigido | Archivo |
|---|---|
| `MAGIC_PROFILE_REFERENCE.png` | `MAGIC_PROFILE_REFERENCE.png` (1440×900) |
| `V2_PROFILE_AFTER_DESKTOP.png` | `V2_PROFILE_AFTER_DESKTOP.png` (1440×900) |
| `V2_PROFILE_AFTER_MOBILE.png` | `V2_PROFILE_AFTER_MOBILE.png` (390×844) |

Los 5 viewports quedan conservados en ambos lados (`magic-perfil-*` / `v2-perfil-*`), más
`v2-real-perfil-*` (ruta real sin sesión, ver §D).

Sin overflow horizontal en ninguno de los 10 recortes (`scrollWidth == innerWidth`).

---

## C. Comparación medida

### Paridad ya conseguida (no son deltas)

| Elemento | Magic | V2 |
|---|---|---|
| Contenedor de página | `max-w-1152` | `max-w-1152` |
| Columna de ajustes | 318 px de ancho | 318 px de ancho |
| Filas de ajustes | 70 px de alto | 70 px de alto |
| Peso del título | 800 | 800 |
| Tipografía | Inter | Inter |
| Fondo de página / superficie | `#f7f9fc` / blanco | idéntico |

### Deltas visibles restantes (13)

| # | ELEMENT | MAGIC | V2 | SEVERITY | CORRECTABLE_NOW | BLOCKED_BY_DATA | BLOCKED_BY_CONTRACT |
|---|---|---|---|---|---|---|---|
| 1 | Avatar | Círculo 96×96, **foto real**, punto de presencia sobre el borde | Cuadrado redondeado de 24 px de radio, 108×114, relleno `brand-soft` + anillo, **foto desenfocada** | HIGH | YES (forma y tamaño) | YES (la foto) | NO |
| 2 | Contenedor de cabecera | Sin tarjeta: sobre el fondo de página, sin borde ni sombra | Tarjeta `rounded-3xl` con borde 1 px y `shadow-e1`, pie de acciones separado por `border-t` | MEDIUM | YES | NO | NO |
| 3 | Edad en el título | `Daniel, 28` | `Daniel` | MEDIUM | NO | YES | YES |
| 4 | Insignia de verificación | Check azul junto al nombre | Ausente | LOW | NO | NO | YES |
| 5 | Presencia | Sólo punto verde sobre el avatar | Punto verde **y** `Badge` «En línea» con icono junto al nombre | LOW | YES | NO | NO |
| 6 | Línea de metadatos | `Providencia, Santiago` + reloj + `Disponible fines de semana` (14 px) | `Santiago` (14 px); sin comuna ni disponibilidad | MEDIUM | NO | YES | YES |
| 7 | Chips de intereses | `Trekking` `Café` `Diseño` `Cine` | Ninguno | MEDIUM | NO | YES | YES |
| 8 | Fila de acciones | Botones bajo el bio sobre el fondo de página (143×44 / 169×44) | Mismos botones y alto (143×44 / 161×44) dentro del pie de la tarjeta | LOW | YES | NO | NO |
| 9 | Filtros de contenido | 4 activos; 3.º `Relaciones`; `Comentarios` con contador `3` | 4; 3.º `Reacciones`; sin contador; 3 deshabilitados con nota de habilidad | MEDIUM | YES (etiqueta) | YES (el contador) | NO |
| 10 | Rejilla de fotos | 3 fotos reales 162×162 con me gusta `14/6/9` + tile «Agregar foto» **activo** («JPG, PNG o HEIC · hasta 10 MB · la optimizamos a 960 px») | 1 tile desenfocado («Principal», «Otros la ven desenfocada») + tile deshabilitado («Fotos adicionales aún no disponibles») | HIGH | NO | YES | NO |
| 11 | Nota sobre la rejilla | «Los «me gusta» de tus fotos son privados: sólo tú ves cuántos tiene cada una.» | «Comentarios, Mis OPIN y Reacciones se habilitarán cuando el servicio esté disponible.» | LOW | YES | NO | NO |
| 12 | Filas de Ajustes | 5: Privacidad, Notificaciones, Personas bloqueadas, Seguridad y verificación, Eliminar cuenta («Periodo de gracia y datos»); ninguna marcada «Pendiente» | 6: añade **Apariencia**; Seguridad y Eliminar cuenta marcadas «Pendiente»; Eliminar dice «Cerrar la cuenta y qué ocurre con tus datos» | MEDIUM | YES (orden y marcas) | NO | YES (Apariencia y copy legal) |
| 13 | Escala del título | 30 px / interlínea 36 / `letter-spacing` −0,7 | 32 px / 40 / −0,8 | LOW | YES | NO | NO |

### Deltas que son adición de V2, no pérdida de Magic

- **«Tu álbum»** y **«Permisos de foto»** (solicitudes de revelado) existen en V2 bajo la rejilla y no
  existen en Magic. No se cuentan como gap; se reportan porque cambian la altura de la página
  (V2 `docH` 1722 px frente a 900 px en 1440×900, con Magic sin scroll y V2 con scroll).
- En 390×844 la barra inferior difiere (Magic tiene 5 destinos con `OPIN`; V2 tiene 4). Es shell, no
  perfil, y ya está decidido en otro gate.

---

## D. Preview para el owner

`PREVIEW_URL` sirve la aplicación V2 canónica real. **`/perfil` directo no muestra el perfil sin
sesión**: la app renderiza la portada pública (verificado y capturado en `v2-real-perfil-1440x900.png`,
donde aparece «Conversa, conoce, comparte» y «Volver al inicio»). El perfil se revisa en la URL del
harness, que monta los mismos componentes y rutas con fixtures visuales:

- `PROFILE_PREVIEW_URL` → `http://localhost:4390/__review?embed=1&path=%2Fperfil&theme=light`
- Ruta real (requiere sesión) → `http://localhost:4390/perfil`
- Referencia Magic (sólo comparación) → `http://localhost:5210/perfil`

Los dos servidores quedan **RUNNING**; ninguno se detuvo al terminar las capturas.

---

## E. Validación

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | `EXIT 0` |
| `vite build` | `EXIT 0` (Nitro + worker generados) |
| Overflow horizontal | 0 en 10/10 recortes |
| Viewports | 5/5 en ambos lados |

Archivos ajenos en escritura concurrente: no se corrigió ninguno.

---

## F. OUTPUT

```text
GATE = V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1
AGENT = AGENTE 1 CIAN
MODE = READ_ONLY EVIDENCE_CAPTURE + PREVIEW_SERVER

PROFILE_MAGIC_REFERENCE = YES
PROFILE_AFTER_DESKTOP = YES
PROFILE_AFTER_MOBILE = YES

VIEWPORTS_VALIDATED = 5/5
MAGIC_ZIP_SHA256_VERIFIED = YES (c4d20d79…85fe)

PROFILE_VISIBLE_DELTAS_REMAINING = 13
  DELTA_01 AVATAR            HIGH    correctable_now=YES  data=YES  contract=NO
  DELTA_02 HEADER_CARD       MEDIUM  correctable_now=YES  data=NO   contract=NO
  DELTA_03 AGE_IN_TITLE      MEDIUM  correctable_now=NO   data=YES  contract=YES
  DELTA_04 VERIFIED_BADGE    LOW     correctable_now=NO   data=NO   contract=YES
  DELTA_05 PRESENCE_STYLE    LOW     correctable_now=YES  data=NO   contract=NO
  DELTA_06 METADATA_LINE     MEDIUM  correctable_now=NO   data=YES  contract=YES
  DELTA_07 INTEREST_CHIPS    MEDIUM  correctable_now=NO   data=YES  contract=YES
  DELTA_08 ACTIONS_ROW       LOW     correctable_now=YES  data=NO   contract=NO
  DELTA_09 CONTENT_FILTERS   MEDIUM  correctable_now=YES  data=YES  contract=NO
  DELTA_10 PHOTO_GRID        HIGH    correctable_now=NO   data=YES  contract=NO
  DELTA_11 GRID_NOTE_COPY    LOW     correctable_now=YES  data=NO   contract=NO
  DELTA_12 SETTINGS_ROWS     MEDIUM  correctable_now=YES  data=NO   contract=YES
  DELTA_13 TITLE_SCALE       LOW     correctable_now=YES  data=NO   contract=NO

DELTAS_HIGH = 2
DELTAS_MEDIUM = 6
DELTAS_LOW = 5
DELTAS_CORRECTABLE_NOW = 7

OVERFLOW_X = 0 (10/10 captures)

PREVIEW_SOURCE = v2-integration/approved
PREVIEW_SERVER_STATUS = RUNNING
PREVIEW_URL = http://localhost:4390/
PROFILE_PREVIEW_URL = http://localhost:4390/__review?embed=1&path=%2Fperfil&theme=light
PROFILE_ROUTE_REAL = http://localhost:4390/perfil   (requires session; renders public entry without one)
MAGIC_REFERENCE_URL = http://localhost:5210/perfil  (comparison only, not the preview)

TYPECHECK = PASS
BUILD = PASS

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_READY
STOP.
```

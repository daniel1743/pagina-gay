# V2 · Magic — reconciliación de procedencia de la autoridad

Gate: `V2_MAGIC_AUTHORITY_PROVENANCE_RECONCILIATION_R1`
Fecha: 2026-10-30
Modo: **READ_ONLY** — sin capturas, sin implementación, sin build, sin instalar paquetes.

---

## Qué se investigó

El gate R2 reportó `MAGIC_ZIP_SHA256 = a7c9e788…`, que no coincide con la autoridad declarada
`C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`. Había que determinar
exactamente por qué. La respuesta, en una línea:

> **No se comparó contra otra copia: se comparó contra la autoridad. Lo que estaba mal era el
> número que el informe R2 puso al lado de la imagen.**

---

## PASO 1 · La autoridad declarada existe y coincide

```text
EXPECTED_PATH        = C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip
EXPECTED_PATH_EXISTS = YES
TAMAÑO               = 2 645 268 B
MODIFICADO           = 2026-10-27 20:39:58
EXPECTED_PATH_SHA256 = c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe
COINCIDE CON LO DECLARADO = YES (byte por byte, los 64 hex)
```

La autoridad no estaba perdida: estaba en `Downloads`, con el nombre UUID que le puso el
navegador y que el registro de intake nunca capturó.

---

## PASO 2 · Qué archivo produjo realmente las capturas R2

Ruta física exacta del árbol que se renderizó:

```text
MEASURED_R2_MAGIC_PATH = C:\Users\Lenovo\AppData\Local\Temp\magic-ahora-r2
```

Ese directorio es la extracción que alimentó el servidor Vite de `127.0.0.1:4395` que produjo las
cuatro capturas. La prueba no es una etiqueta: se comparó **archivo por archivo** contra los dos
ZIP (excluyendo `node_modules`, el `package-lock.json` generado por la instalación y los dos logs
de Vite).

```text
ARCHIVOS_COMPARADOS             = 149
BYTE-IDENTICOS_CON_AUTORIDAD    = 148   (c4d20d79)
NOMBRE+HASH_EXCLUSIVOS_DE_AUTORIDAD = 32
BYTE-IDENTICOS_CON_REFERENCIA   = 116   (a7c9e788 — son los 116 archivos comunes e idénticos)
EN_NINGUNO                      = 1     (package.json, modificado por mí para instalar)
```

Los 32 archivos que solo existen en la autoridad están **dentro** de la extracción:
`src/components/chat/{ChatNotice,MessageActions,Sticker,EmojiPanel,ImageLightbox,ThreadInfoPanel,IdentityBadges,ChatAvatar}.tsx`,
`src/types/chat.ts`, `src/utils/chatIdentity.ts`, `src/data/{chatIdentity,stickers}.ts` y tres
imágenes nuevas en `public/`. Ese árbol **no puede** venir del ZIP de referencia: no los tiene.

El único archivo que no coincide con ninguno es `package.json`, y es el único que toqué: le quité
la dependencia inválida `date-fns/locale` para poder instalar. Su hash actual
(`d1c6d914…`) no está en ninguno de los dos ZIP.

**Corrección del valor reportado por R2:**

```text
MEASURED_R2_MAGIC_SHA256 reportado por R2 = a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730
MEASURED_R2_MAGIC_SHA256 real             = c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe
```

`a7c9e788…` es el hash de **otro archivo** que sí está en el repo:

```text
a7c9e788…  =  v2-integration\reference\magic-approved.zip   (1 991 281 B, 2026-10-20 19:25)
              registrado por v2-integration\reference\prototype-manifest.json
              como origen de "C:\Users\Lenovo\Downloads\nueva interfaz de chactivo.zip"
c4d20d79…  =  C:\Users\Lenovo\Downloads\153402f9-…zip       (2 645 268 B, 2026-10-27 20:39)
```

Es decir: en el informe R2 puse al lado de la imagen el hash de la **copia de referencia obsoleta**
en vez del de la autoridad que en realidad estaba renderizando. Error de atribución mío, no una
comparación contra el artefacto equivocado.

---

## PASO 3 · Los dos ZIP no son el mismo prototipo

| Comprobación | Autoridad `c4d20d79` | Referencia `a7c9e788` |
|---|---|---|
| Entradas (archivos) | **149** | 133 |
| ZIP completo (SHA-256) | `c4d20d79…` | `a7c9e788…` |
| Digest de árbol determinista | `17a0cb8fbbbb179b92e774f235ce9b18cc8cd9b11077dc2292760ed0bcc3c9e7` | `920ed2c8962194b30adef0e24fa3292a412888f2e07fab90e1f70562454f697d` |
| `README.md` | idéntico | idéntico |
| Design ID del README | `4ihzjfkcut2kujfyzysfuz` | `4ihzjfkcut2kujfyzysfuz` |
| `package.json` | idéntico (incluye la clave inválida `date-fns/locale`) | idéntico |
| Archivos comunes con contenido distinto | **16** | |
| Archivos solo en la autoridad | **16** | — |

Los 16 archivos comunes que cambian: `src/index.css`, `src/data/{rooms,images,inbox}.ts`,
`src/types/social.ts`, `src/pages/{Chat,SystemGallery}.tsx` y diez componentes de chat
(`RoomList`, `RoomThread`, `MessageList`, `MessageBubble`, `ChatComposer`, `PrivateThread`,
`ConversationList`, `ParticipantsList`, `MessageActions`…).

La dirección del cambio es clara: la autoridad (27 oct) es **posterior y más rica** que la
referencia (20 oct). `data/rooms.ts` pasa de 2 844 B a 4 508 B, `MessageList.tsx` de 2 689 a
7 264 B, y `RoomList.tsx` cambia de diseño (añade punto «Activa», nombres de autor con color,
`messageSummary`). La referencia es una foto vieja del prototipo, no una variante equivalente.

### ¿Afecta a `/ahora`?

Aquí está el matiz que decide la reutilización. En la ruta de render de `/ahora`:

| Archivo | ¿Igual entre los dos ZIP? |
|---|---|
| `src/pages/Ahora.tsx` | **sí, byte-idéntico** |
| `src/components/layout/{AppShell,PageHeader,PublicHeader}.tsx`, `navItems.ts` | **sí** |
| `src/components/opin/{EsenciaRail,OPINCard}.tsx`, `src/components/personas/PersonCard.tsx`, `src/components/ui/Avatar.tsx` | **sí** |
| `src/data/{people,opins,config}.ts`, `src/contexts/SocialContext.tsx`, `src/hooks/{usePageData, social/useInboxStore}.ts` | **sí** |
| `src/index.css` | **no** — la única diferencia es el degradado de la burbuja propia del chat (`.bubble-own`, `background-image: linear-gradient(...)`); `/ahora` no lo pinta |
| `src/chat/RoomList.tsx`, `src/data/{rooms,inbox,images}.ts` | **no** — alimentan la sección «Salas con conversación» y parte de «Novedades» |

Conclusión: la **maqueta de `/ahora`** (ancho, seis secciones, orden, navegación, comportamiento
móvil, tokens salvo la burbuja de chat) es idéntica en los dos ZIP; el **contenido demo** de
Salas/Novedades y las fotos no lo son.

---

## PASO 4 · Clasificación

```text
PROVENANCE_VARIANCE = CONTENT_DIFFERENCE
```

Los dos ZIP **no** difieren solo por empaquetado, timestamps u orden: difieren en 16 archivos y 16
altas. Pero —y esto es lo que el árbol de decisión del gate no anticipaba— esa diferencia es entre
**la autoridad y una copia de referencia obsoleta**, no entre la evidencia R2 y la autoridad. La
evidencia R2 se produjo con la autoridad.

---

## Corrección aplicada al informe R2

El informe `V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_R1.md` queda corregido en §2.2 y en
su bloque OUTPUT: el hash de la fuente Magic usada pasa a ser `c4d20d79…`, y `a7c9e788…` queda
identificado como «copia de referencia del 20 de octubre, no autoridad». Las cuatro capturas y
todas las mediciones no cambian: siempre fueron de la autoridad.

---

## Hallazgo secundario, para no repetirlo

`v2-integration/reference/magic-approved.zip` y `prototype-manifest.json`:

- son un **snapshot del 2026-10-20**, anterior en siete días a la autoridad vigente;
- el manifest apunta a `C:\Users\Lenovo\Downloads\nueva interfaz de chactivo.zip`, que **ya no
  existe** (la limpieza de disco del 28 de octubre);
- su nombre (`magic-approved`) invita a tratarlo como autoridad, que es exactamente el error que
  cometí.

No lo toco en este gate (READ_ONLY, y reemplazar la referencia es una acción de implementación).
Pero conviene que el repositorio registre la autoridad real con el nombre y el hash correctos.

---

## OUTPUT

```text
EXPECTED_PATH_EXISTS =
YES

EXPECTED_PATH_SHA256 =
c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe

MEASURED_R2_MAGIC_PATH =
C:\Users\Lenovo\AppData\Local\Temp\magic-ahora-r2   (extraído de C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip)

MEASURED_R2_MAGIC_SHA256 =
a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730   ← reportado por R2 (incorrecto)
c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe   ← real (148/149 archivos)

ZIP_BYTE_IDENTICAL =
NO

EXTRACTED_CONTENT_EQUIVALENT =
NO

VISUAL_SOURCE_EQUIVALENT =
NO   (los dos ZIP difieren en RoomList, data/rooms, data/inbox, data/images y el degradado .bubble-own;
      la maqueta de /ahora sí es equivalente)

README_DESIGN_ID =
4ihzjfkcut2kujfyzysfuz

PROVENANCE_VARIANCE =
CONTENT_DIFFERENCE

R2_MAGIC_COMPARISON_REUSABLE =
YES

OWNER_DECISION_REQUIRED =
NO

CODE_CHANGED =
NO

PRODUCTION_CHANGED =
NO
```

### Por qué `REUSABLE = YES` y `VISUAL_SOURCE_EQUIVALENT = NO` a la vez

No es una contradicción: miden cosas distintas.

- `VISUAL_SOURCE_EQUIVALENT` compara **los dos ZIP entre sí** → no son equivalentes.
- `R2_MAGIC_COMPARISON_REUSABLE` pregunta si **la evidencia R2 se hizo contra la autoridad** → sí,
  148 de 149 archivos del árbol renderizado son byte-idénticos a `c4d20d79…`.

Lo único que cambia es el rótulo del informe, no el contenido de las capturas ni las mediciones.

---

## Veredicto

`V2_MAGIC_AUTHORITY_PROVENANCE_RECONCILED`

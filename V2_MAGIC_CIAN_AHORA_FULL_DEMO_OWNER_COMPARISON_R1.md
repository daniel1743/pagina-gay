# V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1

**MODO** READ_ONLY MAGIC VS V2 COMPARISON · **REPO** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` · **CANONICAL** `v2-integration/approved` · **AUTORIDAD VISUAL** `153402f9-85c7-42cb-8795-d1f302b1e31c.zip` (`c4d20d79…085fe`)
**INPUT** `V2_REVIEW_FULL_DEMO_DATASET_AND_AHORA_MAGIC_POPULATION_R1`
**FECHA** 2026-10-30 · **CAPTURA** 20:59Z

Superficie auditada: **una sola**, `/ahora`. Este gate no revisa otra superficie ni propone prioridades nuevas. Existe para que Daniel mire las dos páginas llenas y responda una pregunta.

---

## §0 · OWNER REVIEW

| | |
|---|---|
| **MAGIC_DESKTOP** | `V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE/magic-ahora-full-1440x900.png` |
| **V2_DESKTOP** | `V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE/v2-ahora-full-1440x900.png` |
| **MAGIC_MOBILE** | `V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE/magic-ahora-full-390x844.png` |
| **V2_MOBILE** | `V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE/v2-ahora-full-390x844.png` |
| **V2_REVIEW_URL** | `http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&notif=granted&stage=complete&audit=full` |

Total de capturas: **4** (ese es el límite de este gate).

### LOOK_HERE — 6 puntos, uno por bloque

1. **Continuar donde ibas** — V2 se ve casi igual que Magic: 4 filas en dos columnas, solicitudes con badge y conversaciones con contador. La única diferencia: V2 añade la hora («hace 8 min») junto al badge; Magic no. Se siente *más* completo, no menos.
2. **Disponibles ahora** — el punto que rompe la paridad. Magic muestra **3 filas anchas** (318 px) con nombre y comuna completos. V2 mete **4 tarjetas de 66 px** en la misma franja y los nombres quedan cortados: «Mati…», «Ca…», «Vale…».
3. **Esencias** — Magic abre con la tarjeta «Tu esencia» (borde discontinuo, «+», 148 px) y luego 4 tarjetas de 200 px con anillo de acento en el autor. V2 muestra 5 tarjetas iguales de 220 px con corazón y conteo; falta la tarjeta de creación.
4. **OPIN para ti** — la diferencia más grande. Magic: **3 columnas**, tarjetas de 395 px con **imagen** arriba, badge de categoría y título. V2: **2 columnas**, tarjetas de texto de 149 px, sin imagen, sin categoría, sin título.
5. **Salas con conversación** — Magic la pone al lado de Novedades, en una mitad de 592 px con 3 salas. V2 la pone a ancho completo (1088 px) arriba de Novedades, con 5 salas.
6. **Novedades** — mismo desfase: en Magic es la mitad derecha (592 px, 2 novedades); en V2 es una franja completa (1088 px, 3 novedades, incluye leídas).

---

## §1 · Método (para que el número sea reproducible)

- **Magic**: servidor del prototipo en `4410`, sesión demo iniciada con el login del prototipo («cualquier correo y contraseña de 8+ caracteres») y navegación por `history.pushState` + `popstate` — una navegación completa pierde la sesión en memoria.
- **V2**: `/__review` con `embed=1` sobre el router real en memoria; `audit=full` activa `density: 'full'` (12 personas, 8 salas) y `ReviewNowSections`, que es el dataset demo completo.
- **Ambos** capturados en la misma sesión de Chrome por CDP, con una espera de asentamiento que exige que el ancho de `main` y del documento se repitan antes de disparar la foto.
- **390 px con viewport CSS puro** (`mobile:false`). La primera pasada usó emulación móvil: el viewport de la barra inferior fija se dimensionó a 977 px y las fotos salieron recortadas por un artefacto del instrumento, no del producto. Todas las capturas se repitieron.
- La URL exacta funciona (HTTP 200); `audit=full` está activo y los datos demo se ven.

---

## §2 · ¿Se ve el demo completo?

| Comprobación | Magic | V2 |
|---|---|---|
| `h2` en el orden esperado | 6/6 | 6/6 |
| Mismo `h1` | «Hola, Daniel» | «Hola, Daniel» |
| Personas demo | 3 | 4 |
| Esencias | 5 (1 de creación + 4) | 5 |
| OPIN | 5 | 5 |
| Salas | 3 | 5 |
| Novedades | 2 | 3 |

**FULL_DEMO_VISIBLE = YES · SECTIONS_VISIBLE = 6/6.** No hay `DEMO_SECTION_MISSING`.

---

## §3 · Densidad comparada

### Escritorio 1440×900

| | Magic | V2 |
|---|---|---|
| Alto del documento | **1812 px** | **1972 px** |
| Ancho de contenido | **1216 px** (`max-w-7xl`) | **1088 px** (`max-w-6xl`; el contenedor mide 1152 con padding) |
| Imágenes en `main` | **27** | **1** |

| Bloque | Magic | V2 | Lectura |
|---|---|---|---|
| Continuar | 836×252 · 4 ítems · 2 col | 732×241 · 4 ítems · 2 col | equivalente; sólo cambia el ancho disponible |
| Disponibles | **360×252 · 3 filas de 318 px** | **340×241 · 4 tarjetas de 66 px** | V2 no cabe: nombres truncados |
| Esencias | 1216×197 · 148 + 4×200 | 1088×270 · 5×220 | V2 más alto y uniforme; falta la tarjeta de creación |
| OPIN | 1216×727 · **3 col · 395 px · imagen 2/2/1/1/1** | 1088×507 · **2 col · 538×149 · 0 imágenes** | anatomías distintas, no sólo densidades |
| Salas | 592×290 · 3 filas | 1088×374 · 5 filas | V2 ocupa el doble de ancho con dos filas más |
| Novedades | 592×290 · 2 | 1088×251 · 3 | V2 pierde el emparejamiento lateral |

Columnas: Magic compone **1fr + 340 px** arriba (Continuar / Disponibles) y **dos mitades** abajo (Salas / Novedades). V2 compone **1fr + 340 px** arriba también, pero apila Salas y Novedades a ancho completo. El balance de columnas es el mismo en la mitad superior y distinto en la inferior.

### Móvil 390×844

| | Magic | V2 |
|---|---|---|
| Alto del documento | 3394 px | 2780 px |
| `body.scrollWidth` | 500 px (**+110**) | 413 px (**+23**) |
| Secciones a 358 px | Esencias, OPIN | las 6 |
| Secciones más anchas que el viewport | Continuar 484, Disponibles 484, Salas 440, Novedades 440 | ninguna; el desborde es de contenido interno |

V2 es más corto (2780 vs 3394) porque OPIN no lleva imágenes: 900 px contra 1698 px del mismo bloque.

---

## §4 · Paridad por bloque

| Clave | Veredicto | Razón (medida) |
|---|---|---|
| **CONTINUE_PARITY** | **HIGH** | Mismos 4 ítems, misma rejilla de 2, mismo orden (solicitudes primero). V2 añade la hora a las solicitudes; eso suma, no resta. |
| **AVAILABLE_PARITY** | **LOW** | Magic 3 filas de 318 px con nombre y comuna legibles. V2 4 tarjetas de 66 px: `scrollWidth > clientWidth` en el nombre en 2 de 4 y en la comuna en 4 de 4. El bloque no comunica lo mismo. |
| **ESSENCES_PARITY** | **MEDIUM** | Misma familia visual (tarjetas horizontales deslizables, mismo orden de información). Faltan la tarjeta de creación con borde discontinuo y el anillo de acento del autor; V2 añade corazón y conteo que Magic no tiene. |
| **OPIN_PARITY** | **LOW** | Magic: 3 columnas, imagen `h-44`, badge de intención, título. V2: 2 columnas, 538×149 de texto puro. No es una diferencia de ajuste: la tarjeta no tiene la misma anatomía. |
| **ROOMS_PARITY** | **MEDIUM** | Misma fila (nombre, gente, estado). V2 ocupa ancho completo y muestra 5 en vez de 3, así que pesa visualmente el doble. |
| **NEWS_PARITY** | **MEDIUM** | Mismo ítem (quién, qué, cuándo, punto de no leído). V2 a ancho completo, 3 ítems incluyendo leídas; Magic 2 y sólo en su mitad. |
| **AHORA_VISUAL_PARITY** | **PARTIAL** | Tres bloques de seis en buena paridad (Continuar, Esencias, Salas/Novedades), dos fuera de rango (Disponibles, OPIN). Con el demo lleno, V2 se reconoce como el mismo producto, pero dos bloques lo delatan. |

---

## §5 · Registro de diferencias visuales

Sólo lo perceptible a simple vista. Sin microdeltas de 1–2 px.

| ID | ÁREA | MAGIC | V2 | OWNER_VISIBLE_DELTA | VISUAL_CORRECTABLE_NOW | BLOCKED_BY_REAL_PRODUCT |
|---|---|---|---|---|---|---|
| **D1** | Disponibles ahora | 3 filas de 318 px: avatar, nombre completo, «comuna · disponibilidad» | 4 tarjetas de 66 px en 340: nombres y comunas truncados («Mati…», «Ca…», «Vale…») | **HIGH** | **YES** — `ahora.tsx:191`, `sm:grid-cols-4` dentro de una columna de 340 px | NO |
| **D2** | Continuar donde ibas (móvil) | Tarjetas de 484 px que desbordan 94 px; sin hora en solicitudes | Tarjetas de 380 px en una pista de 324 (el raíl desplaza bien) pero el cuerpo mide 413 con viewport de 390: se cortan la hora y el badge del borde derecho | **MEDIUM** | **YES** — `ahora.tsx:125` | NO |
| **D3** | OPIN para ti | 3 columnas; tarjeta con imagen, badge de categoría y título | 2 columnas; tarjeta de texto de 149 px, sin imagen, categoría ni título | **HIGH** | **PARCIAL** — la rejilla a 3 columnas sí (`ahora.tsx:273`); imagen, categoría y título no | **YES** — `OpinPostVM` (`src/contracts/models.ts`) no tiene `media`, `title` ni categoría |
| **D4** | Salas + Novedades | Dos mitades de 592 px lado a lado; 3 salas, 2 novedades | Ambas a ancho completo y apiladas; 5 salas, 3 novedades (incluye leídas) | **MEDIUM** | **YES** — `ahora.tsx:293` y el bloque de Novedades | NO (el filtro de leídas es de fixture) |
| **D5** | Ancho de página | `max-w-7xl` → 1216 px útiles | `max-w-6xl` → 1088 px útiles | **MEDIUM** | **YES** — `ahora.tsx:357` | NO |
| **D6** | Esencias | Tarjeta «Tu esencia» (borde discontinuo, «+»), anillo de acento en el autor, sin likes | 5 tarjetas planas con corazón y conteo; sin tarjeta de creación | **MEDIUM** | **PARCIAL** — anillo y likes sí (`ahora.tsx:253`); publicar una esencia no | **YES** — Esencias vive en `src/proposals/`, fuera del contrato |

**OWNER_VISIBLE_DELTAS_REMAINING = 6.** Dos son HIGH (D1, D3) y ambos son corregibles al menos en parte sin tocar backend.

### Lo que NO se registra como delta

- **Avatares vacíos en V2.** Ningún estado de foto del arnés (`photo=blurred`, `reveal_granted`, `reveal_own`) pinta avatares: quedan 21 marcas «Contenido no disponible» y 0 imágenes en `main`. Magic sí muestra fotos. Es una limitación del arnés, y ensuciar la comparación con ella sería tramposo: la diferencia de avatar no es del producto V2.
- **Rótulos «Solo revisión visual»** en Esencias, OPIN y Novedades: son del arnés.
- **H1/subtítulo:** Magic dice «Tienes 4 conversaciones esperándote» y V2 «Tienes 3». Es el conteo del dataset demo, no un desajuste de diseño.
- **`documentElement.scrollWidth` a 976 en móvil** (con `body` en 413): el ancho se hereda del contenido del raíl de Esencias (`scrollWidth` 1148), que sí está correctamente recortado con scroll propio. Se cuenta el desborde real del cuerpo (23 px), no el fantasma del documento.

---

## §6 · Objetivo de decisión del owner

> **¿V2 `/ahora`, cuando está lleno, se siente visualmente equivalente al nivel de producto que muestra Magic?**

**AHORA_VISUAL_PARITY = PARTIAL.**

Con el dataset completo, V2 se lee como el mismo producto: mismo orden, mismos bloques, misma familia de componentes, y Continuar es prácticamente indistinguible. Lo que impide decir «equivalente» son dos bloques: **Disponibles ahora** entrega una tira de miniaturas de 66 px donde Magic entrega filas legibles, y **OPIN para ti** es una tarjeta de texto sin imagen donde Magic es una tarjeta editorial con foto, categoría y título. Esos dos son los que un usuario recordaría al volver a Magic.

---

## §7 · Freeze

Condiciones: las 6 secciones aparecen ✔ · no hay gaps HIGH corregibles ✘ (D1 y D3 son HIGH) · el layout se siente completo ✘ (dos bloques por debajo del nivel del prototipo) · móvil no se rompe ✘ (23 px de contenido cortado en Continuar).

**AHORA_FREEZE_RECOMMENDATION = NO.**

---

## §8 · Validación (una vez cada una)

| | Resultado |
|---|---|
| TYPECHECK | **PASS** — `tsgo --noEmit`, exit 0 |
| BUILD | **PASS** — `vite 8.1.5` + nitro, `✓ built in 5.96s`, exit 0 |

---

## §9 · Servidores

| | Estado |
|---|---|
| V2 `http://127.0.0.1:4390` | **RUNNING** · HTTP 200 · `/__review…audit=full` responde HTTP 200 |
| Magic `http://127.0.0.1:4410` | **RUNNING** · HTTP 200 · `/ahora` |

El servidor de V2 se deja en marcha: el owner tiene que poder abrir la URL de §0.

---

## §10 · Mutaciones

| | |
|---|---|
| CODE_CHANGED | **NO** |
| APPROVED_CHANGED_BY_THIS_GATE | **NO** |
| BACKEND_CHANGED | **NO** |
| PRODUCTION_CHANGED | **NO** |
| DEPLOY | **NO** |

Sin `git add`, `commit` ni `push`. Los PNG y los dos JSON de evidencia son artefactos del gate; el informe es Markdown en la raíz del repo.

---

## §11 · OUTPUT

```
GATE: V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1
FULL_DEMO_VISIBLE = YES
SECTIONS_VISIBLE = 6/6
CONTINUE_PARITY = HIGH
AVAILABLE_PARITY = LOW
ESSENCES_PARITY = MEDIUM
OPIN_PARITY = LOW
ROOMS_PARITY = MEDIUM
NEWS_PARITY = MEDIUM
AHORA_VISUAL_PARITY = PARTIAL
OWNER_VISIBLE_DELTAS_REMAINING = 6
AHORA_FREEZE_RECOMMENDATION = NO
V2_REVIEW_URL = http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&notif=granted&stage=complete&audit=full
TYPECHECK = PASS
BUILD = PASS
PREVIEW_SERVER_STATUS = RUNNING
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
VEREDICTO: V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_READY
STOP.
```

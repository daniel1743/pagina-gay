# V2 — Especificación de presentación del autor histórico de OPIN

**Gate:** `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1`
**Complemento de:** `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1.md`
**Fecha:** 2026-10-29
**Alcance:** diseño de producto, UX, copy y accesibilidad. Sin implementación, sin backend, sin mutaciones.

---

## 1. Propósito

Definir cómo se ve, se lee y se comporta un autor histórico de OPIN en V2, de modo que:

1. el contenido auténtico de V1 se conserve;
2. el autor no parezca una cuenta activa que en realidad no existe;
3. la representación no se confunda con una fotografía real;
4. el mismo autor tenga siempre la misma representación;
5. el usuario V2 entienda por qué no puede abrir perfil, seguir ni escribir por privado;
6. el contenido histórico pueda recibir actividad nueva sin que el archivo se vuelva un tablón anónimo.

---

## 2. Principios

| Principio | Consecuencia |
|---|---|
| **Honestidad de archivo** | La palabra «archivo» o «versión anterior» está presente en la superficie, no solo en un tooltip. |
| **Representación, no retrato** | Ilustración estilizada y monocroma de marca; nunca una cara realista, nunca una foto salvo autorización explícita. |
| **Sin cuenta fantasma** | No hay perfil navegable, ni seguimiento, ni mensaje, ni presencia, ni métricas sociales. |
| **Estabilidad** | La variante visual se persiste por `legacy_author_id`; no se genera al azar en cada render. |
| **Silencio visual** | La marca de archivo es discreta: no compite con el contenido ni con las acciones nuevas. |
| **Paleta fiel** | Solo blanco, azul de marca y neutros de superficie. Sin superficies oscuras, sin grises que parezcan «usuario eliminado». |
| **Accesibilidad primero** | La condición de archivo se entiende sin color, sin icono y sin hover. |

---

## 3. Modelo de identidad y datos

### 3.1 Campos

| Campo | Tipo | Regla |
|---|---|---|
| `legacy_author_id` | UUID opaco | Generado aleatoriamente en servidor. **Nunca** derivado del UID de Firebase. No se expone en UI ni en payloads públicos. |
| `display_name_snapshot` | string | El nombre publicado. Si es «Anónimo» o vacío, se muestra «Anónimo». No se inventa ni se corrige. |
| `attribution` | `'historical_snapshot'` | Fijo para todo autor histórico. |
| `author_profile_id` | `null` | Invariante. Un histórico no tiene perfil V2. |
| `canOpenAuthorProfile` | `false` | Invariante. |
| `canRequestPrivateChat` | `false` | Invariante. |
| `canStartPrivateChat` | `false` | Invariante. |
| `authorAvatarPresentation.kind` | `'legacy_archive'` | Nuevo tipo, ver §8. |
| `legacy_avatar_variant` | string (índice) | Persistido. Derivado una vez del ID opaco y almacenado; no recalculado en cliente. |
| `presentation_class` | `'anonymous_archive' \| 'named_archive'` | `anonymous_archive` si el nombre es «Anónimo»/vacío; `named_archive` en los 10 casos restantes. |

### 3.2 Del dato de Firebase a la presentación

| Dato V1 | Uso | Prohibición |
|---|---|---|
| `userId` / `profileId` | Solo entrada al mapa server-side que produce `legacy_author_id`. | Nunca se expone, ni se usa como UUID, ni se deriva de él. |
| `username` | `display_name_snapshot`. | No se normaliza a un nombre «bonito» ni se completa con el UID. |
| `avatar` | Se clasifica; por defecto **no** se usa. | No se calientan URLs de DiceBear, no se rehostean fotos de Cloudinary sin autorización. |
| `createdAt` del post | Fecha visible del contenido. | No se usa como «miembro desde». |
| `likedBy`, reacciones | No se importan como métricas de V2. | No se muestran como si fueran actividad V2. |

### 3.3 Clasificación de avatares encontrada

| Origen | Posts | Comentarios | Decisión por defecto |
|---|---:|---:|---|
| Vacío | 259 | 4 | Representación de archivo. |
| SVG data URI | 3 | 25 | No se reutiliza: es un dato embebido no verificado; representación de archivo. |
| DiceBear (URL externa) | 0 | 371 | No se reutiliza: dependencia externa, apariencia de cuenta generada, posible cambio de licencia. Representación de archivo. |
| Cloudinary (foto de perfil) | 0 | 55 | No se reutiliza por defecto: foto de una persona real sin consentimiento verificado para V2. Solo con autorización del owner y base de privacidad. |

**Consecuencia:** en el escenario por defecto, **todos** los autores históricos usan representación de archivo. No hay excepción por tener foto.
**Decisión aprobada `D-OPIN-LEG-01 = C`:** la foto histórica es una excepción acotada, no la norma; exige autorización, consentimiento verificable, rehosting y etiqueta de archivo.

---

## 4. Sistema visual de la representación de archivo

### 4.1 Concepto: «retrato de archivo»

Una ilustración de busto, geométrica y abstracta, en duotono azul de marca sobre fondo claro. No es una caricatura, no es un avatar de red social, no es una silueta gris.

- **Fondo:** `bg-brand-soft` (azul muy claro).
- **Trazo:** `text-brand-strong` / `border-brand` en dos grosores.
- **Relleno:** `bg-surface` con patrón de puntos o líneas muy tenue (`border-line` al 8–12 %), que evoca papel de archivo sin textura pesada.
- **Forma:** hombros + cabeza + un detalle (cabello, lentes, pañuelo, auriculares, gorro). Sin rasgos faciales realistas: sin ojos fotográficos, sin piel, sin tono de piel.
- **Sin género inferido:** las variantes no se asignan por nombre, voz ni orientación. No hay «femenino»/«masculino».
- **Sin edad inferida:** no se muestran arrugas, canas ni rasgos etarios.
- **Sin presencia:** no hay punto verde, ni borde de estado, ni texto «en línea».

### 4.2 Variantes

- **16 variantes** base, identificadas `arch-01` … `arch-16`.
- Cada variante combina: 1 silueta de hombros (4), 1 forma de cabeza (4), 1 detalle (4). El conjunto es finito y auditables.
- El índice se calcula una vez en servidor a partir de `legacy_author_id` (por ejemplo, SHA-256 del ID + versión del set, módulo 16) y se **persiste** como `legacy_avatar_variant`. El cliente nunca lo recalcula.
- Si se añade una variante nueva, se versiona el set (`arch-v1`, `arch-v2`); los autores existentes conservan su variante y su versión. No se reasigna.
- Varios `legacy_author_id` pueden compartir variante. Es aceptable: la mayoría son anónimos y no se pretende unicidad visual. Lo inaceptable es que un mismo ID cambie.

### 4.3 Tamaños

| Contexto | Tamaño | Clase |
|---|---:|---|
| Comentario en móvil | 28 px | `h-7 w-7` |
| Comentario en desktop | 32 px | `h-8 w-8` |
| Tarjeta de feed | 40 px | `h-10 w-10` |
| Cabecera de detalle | 48 px | `h-12 w-12` |
| Ficha de autor | 72 px | `h-18 w-18` (o 72 px explícitos) |

El SVG escala sin pérdida. No se usa `img` con URL externa.

### 4.4 Marco de archivo

- Anillo exterior de 1 px `border-line`.
- Una muesca o esquina de papel en la parte inferior derecha, del mismo azul, de 6×6 px, que se lee como «archivado».
- Sin borde discontinuo: el patrón discontinuo ya se usa para estados inertes y confundiría.
- Sin sombra ni elevación: la representación no debe parecer una tarjeta interactiva.

### 4.5 Lo que se prohíbe explícitamente

- Silueta gris genérica o `UserXIcon` (eso significa «cuenta eliminada», no «archivo»).
- Iniciales sobre fondo gris (parece un usuario sin foto).
- Fotos de stock, caras generadas fotorrealistas, emojis de persona.
- Punto de presencia, aro de historia, insignia de verificación.
- Animación de carga tipo «shimmer» sobre la cara.
- Variación aleatoria por render o por dispositivo.
- Tono de piel, rasgos étnicos o marcas culturales asignadas sin dato.

---

## 5. Anatomía de la línea de autor

### 5.1 Feed (tarjeta)

```
[retrato 40]  Anónimo  [Archivo]        · 12 oct 2026
              Publicación histórica
```

- Nombre: `display_name_snapshot`, peso semibold, una línea con truncado.
- Chip compacto «Archivo» junto al nombre; en móvil puede bajar a una segunda línea.
- Fecha del contenido en `text-fg-muted`, formato corto.
- La marca de post «Publicación histórica» va en la parte superior de la tarjeta o junto al texto, no duplicada en la línea de autor si ya está el chip «Archivo». Regla: **una sola marca por tarjeta**; si la tarjeta ya tiene «Publicación histórica», el chip de autor se omite en feed y se conserva en detalle/comentarios.
- El nombre **no** es enlace. El retrato **no** es botón. No hay `cursor-pointer`.

### 5.2 Detalle de post

```
[retrato 48]  Anónimo  [Archivo]  [i]
              Cuenta de la versión anterior
              12 oct 2026
```

- El botón `[i]` (44×44) abre la ficha explicativa (§6). Es la única affordance de la línea.
- `aria-label`: «Qué significa cuenta de la versión anterior».
- La frase «Cuenta de la versión anterior» es texto visible, no solo `sr-only`, para que la condición no dependa de la marca.
- Sin CTA de perfil, mensaje, seguimiento ni compartir perfil.

### 5.3 Comentario

```
[retrato 32]  Anónimo  [Archivo]   12 oct 2026
              Texto del comentario…
```

- En hilos largos, la marca «Archivo» se muestra solo en el primer comentario histórico del hilo y en la cabecera del bloque «Comentarios de la versión anterior». Repetirla en cada comentario genera ruido y parece una etiqueta de estado.
- El bloque de comentarios históricos se separa del bloque de comentarios nuevos con un encabezado textual, no con color solamente.
- Los comentarios nuevos de usuarios V2 usan el avatar canónico normal.

### 5.4 Ficha de autor histórico (no es un perfil)

Se abre como `dialog`/sheet desde `[i]`. Contenido:

| Elemento | Contenido |
|---|---|
| Retrato | 72 px, variante persistida. |
| Nombre | `display_name_snapshot`. |
| Título | «Cuenta de la versión anterior». |
| Explicación | «Este contenido se publicó en la versión anterior de Chactivo. La cuenta no existe en Chactivo V2: no se puede abrir, seguir ni escribirle.» |
| Actividad en el archivo | Solo si está importada y verificada: «N publicaciones y M comentarios en el archivo». Si no, se omite. |
| Nota de representación | «La imagen es una representación de archivo, no una fotografía.» |
| Acciones | Solo «Cerrar». Sin perfil, sin mensaje, sin follow, sin reportar a la cuenta (se reporta el contenido). |

**No hay ruta de perfil histórico.** `canOpenAuthorProfile=false` y `authorProfileId=null` lo impiden. Una ruta agregada por autor queda como `DESPUÉS` y requeriría cambiar el contrato; no es P0.

### 5.5 Estados de la ficha

| Estado | Comportamiento |
|---|---|
| Autor anónimo | Nombre «Anónimo»; misma ficha. |
| Autor con nombre | Nombre snapshot; misma ficha. |
| Autor solo con comentarios | Se muestra igual; la actividad se describe como comentarios, no como publicaciones. |
| Foto autorizada (excepción) | Retrato real con marco de archivo y nota «Foto de la versión anterior»; sigue sin perfil ni chat. Decisión aprobada `D-OPIN-LEG-01 = C`: solo con autorización, consentimiento, rehosting y etiqueta. |
| Sin actividad verificada | Se omite el bloque de actividad; no se muestra «0». |
| Contenido oculto | La ficha no se abre desde contenido oculto; no hay enlace. |

---

## 6. Copy

### 6.1 Piezas canónicas

| ID | Contexto | Texto |
|---|---|---|
| `LA-01` | Chip de autor | «Archivo» |
| `LA-02` | Marca de post | «Publicación histórica» |
| `LA-03` | Subtítulo de autor | «Cuenta de la versión anterior» |
| `LA-04` | Explicación | «Este contenido se publicó en la versión anterior de Chactivo. La cuenta no existe en Chactivo V2: no se puede abrir, seguir ni escribirle.» |
| `LA-05` | Nota de representación | «La imagen es una representación de archivo, no una fotografía.» |
| `LA-06` | Actividad nueva | «Puedes comentar y reaccionar. El texto original no se modifica.» |
| `LA-07` | Cabecera de comentarios históricos | «Comentarios de la versión anterior» |
| `LA-08` | Cabecera de comentarios nuevos | «Comentarios nuevos» |
| `LA-09` | Sin comentarios históricos | «Esta publicación no tiene comentarios guardados.» |
| `LA-10` | Post no disponible | «Esta publicación histórica no está disponible.» |
| `LA-11` | Error de archivo | «No pudimos cargar el archivo. Inténtalo de nuevo.» |
| `LA-12` | Alt de retrato | «Representación de archivo del autor» |
| `LA-13` | Botón de ficha | «Qué significa cuenta de la versión anterior» (aria-label) |
| `LA-14` | Aviso de moderación | «Este contenido se conserva como archivo. Si algo no está bien, puedes reportarlo.» |

### 6.2 Prohibiciones de copy

Nunca:

- «En línea», «Activo recientemente», «Última conexión».
- «Miembro desde», «Se unió en».
- «Ver perfil», «Seguir», «Enviar mensaje», «Invitar al chat».
- «Verificado», «Cuenta oficial», «Cuenta recuperada».
- «Foto de perfil» para la ilustración.
- «Usuario anónimo» como si fuera una cuenta.
- «Contenido de Chactivo» sin la palabra «archivo» o «versión anterior» en la misma superficie.

### 6.3 Tono

- Neutro, no melancólico.
- Explica, no se disculpa.
- No promete recuperación futura.
- No usa «antiguo» como sinónimo de «obsoleto»: «versión anterior» es preciso.

---

## 7. Accesibilidad

### 7.1 Semántica

- La línea de autor es un `div` con texto; no un `button` ni un `a`.
- El retrato es decorativo cuando nombre y marca están presentes: `alt=""` y `aria-hidden="true"` en el SVG.
- Si el retrato aparece solo (p. ej., en una lista compacta), `role="img"` + `aria-label="Representación de archivo del autor"`.
- La marca «Archivo» es texto real dentro de un `span`; el icono es `aria-hidden`.
- El botón `[i]` es un `button` con `aria-haspopup="dialog"`, `aria-expanded`, y `aria-controls`.
- La ficha es `role="dialog"`, `aria-modal="true"`, `aria-labelledby` al título, foco inicial en «Cerrar», trampa de foco, Escape cierra, foco vuelve al botón.

### 7.2 Contraste

- Texto principal: `text-fg` sobre `bg-surface` (AA).
- Texto secundario: `text-fg-muted` sobre `bg-surface` (AA para tamaño normal; verificar 4.5:1).
- Marca de archivo: **no** usar `text-fg-muted` sobre `bg-surface-muted` si no alcanza 4.5:1. Propuesta: `text-fg` sobre `bg-surface` con borde `border-line`. Si se usa `bg-brand-soft`, el texto debe ser `text-brand-strong`.
- El estado de archivo nunca depende solo del color: siempre hay texto.

### 7.3 Movimiento y foco

- Sin animación de entrada.
- Sin `hover` que levante la tarjeta.
- El foco visible usa el anillo estándar; no se elimina.
- En móvil, el botón `[i]` tiene área táctil de 44×44 aunque el icono sea de 16 px.

### 7.4 Lector de pantalla

Orden: «Anónimo, cuenta de la versión anterior, 12 de octubre de 2026». El chip «Archivo» puede ser redundante para el lector si ya se leyó «cuenta de la versión anterior»; en ese caso, `aria-hidden` en el chip y mantener el texto visible para videntes. La redundancia visual es aceptable; la redundancia auditiva no.

---

## 8. Cambios de contrato requeridos (diseño, no implementación)

### 8.1 `PhotoPresentation`

Hoy (`src/contracts/models.ts:40`):

```ts
export type PhotoPresentation =
  | { kind: 'none'; alt: string; photoVersion: null }
  | { kind: 'blurred'; alt: string; photoVersion: ID; presentationHandle: string;
      canRequestReveal: boolean; revealState: 'none'|'pending'|'granted'|'rejected';
      canOpenOriginal: boolean };
```

Propuesta:

```ts
export type LegacyAvatarVariant = `arch-${string}`;

export type PhotoPresentation =
  | { kind: 'none'; alt: string; photoVersion: null }
  | { kind: 'blurred'; /* sin cambios */ }
  | { kind: 'legacy_archive'; alt: string; photoVersion: null;
      variant: LegacyAvatarVariant; variantSet: 'arch-v1' };
```

Invariantes:

- `legacy_archive` solo es válido si `attribution === 'historical_snapshot'`.
- `historical_snapshot` no puede usar `blurred` (no hay flujo de revelación para un archivo).
- `canonical` no puede usar `legacy_archive`.
- `legacy_archive` siempre tiene `photoVersion: null`.

### 8.2 `AuthorVM`

Ya tiene `attribution`, `authorProfileId` y las tres capacidades. Falta endurecer el validador.

Hoy (`src/contracts/runtime.ts:76-85`) acepta un histórico con `authorProfileId` no nulo. Debe exigir:

```ts
if (a.attribution === 'historical_snapshot') {
  return a.authorProfileId === null
    && a.canOpenAuthorProfile === false
    && a.canRequestPrivateChat === false
    && a.canStartPrivateChat === false;
}
```

Y para `canonical`, exigir `authorProfileId` string no vacío.

### 8.3 `OpinPostVM` / `OpinCommentVM`

- `isHistorical === (attribution === 'historical_snapshot')`.
- `displayState === 'historical_archive'` si y solo si `isHistorical`.
- `OpinCommentVM` debe heredar la misma coherencia; hoy tiene `isHistorical` pero no `displayState`.
- `canComment` de un post histórico **no** puede ser `false` por el solo hecho de ser histórico. Solo por `discussionState='closed'`, moderación o política del post.
- `canReact`/`canLike`/`canFavorite` pueden ser `true` en histórico, sujetos a capacidad global.

### 8.4 Fixtures

Corregir antes de certificar:

- `src/qa/fixtures.ts:75-76`: `discussionState: historical ? 'closed' : 'open'` y `canComment: !historical`.
- `src/review/fixtures.ts:71-72`: los mismos valores.

Propuesta:

```ts
discussionState: 'open',
canComment: true,
```

salvo que el fixture quiera representar un post cerrado por moderación, en cuyo caso debe ser explícito y no derivado de `historical`.

### 8.5 Contadores

- `historicalCount` solo se muestra si `historicalCountVerified === true`.
- Si no está verificado: no se muestra, no se estima, no se muestra «0».
- Formato: «12 me gusta · 8 de la versión anterior» solo cuando ambos existen y están verificados.
- Nunca se suma `currentCount + historicalCount` en un solo número sin etiqueta.

---

## 9. Estados y matrices

### 9.1 Matriz de superficies

| Superficie | Retrato | Nombre | Chip | Marca de post | Botón ficha | Acciones sociales |
|---|---|---|---|---|---|---|
| Feed (móvil) | 40 | sí | sí, si no hay marca de post | sí | no | like/reacción/favorito según post |
| Feed (desktop) | 40 | sí | sí | sí | no | igual |
| Detalle (móvil) | 48 | sí | sí | sí | sí (44×44) | sí |
| Detalle (desktop) | 48 | sí | sí | sí | sí | sí |
| Comentario histórico | 28/32 | sí | solo primero del bloque | no | no | reportar contenido |
| Ficha | 72 | sí | no | no | cierra | solo cerrar |
| Perfil propio | — | — | — | — | — | no aplica |

### 9.2 Matriz de estados

| Estado | ¿Se muestra? | Marca | Nota |
|---|---|---|---|
| Autor anónimo | sí | Archivo | Mayoría del corpus. |
| Autor con nombre | sí | Archivo | 10 nombres. |
| Autor solo comentarios | sí | Archivo | Sin publicaciones. |
| Foto autorizada | sí | Archivo + «Foto de la versión anterior» | Excepción owner. |
| Actividad no verificada | sí | Archivo | Sin contador histórico. |
| Post cerrado por moderación | sí | Archivo | Sin composer; comentarios visibles. |
| Post oculto | no | — | Estado de no disponible. |
| Autor con todo oculto | no | — | No se enlaza. |

### 9.3 Matriz de viewports

| Viewport | Comportamiento |
|---|---|
| 320–374 px | Retrato 40, nombre truncado a 1 línea, chip en segunda línea, fecha debajo. Sin desbordamiento horizontal. |
| 375–767 px | Retrato 40, chip inline si cabe; si no, segunda línea. Ficha a pantalla completa. |
| 768–1023 px | Retrato 40, chip inline, fecha alineada a la derecha. Ficha 480 px. |
| ≥1024 px | Retrato 40/48, línea completa, ficha 480 px centrada. |

Regla: la línea de autor nunca empuja las acciones fuera de la tarjeta. Si no cabe, el nombre trunca antes que el chip.

---

## 10. Cómo evitar la sensación de cuenta falsa

Checklist de aceptación. Si alguna respuesta es «sí», la presentación no pasa:

1. ¿Parece que la cuenta existe y está activa? **No debe.**
2. ¿Hay algún camino para abrir un perfil? **No.**
3. ¿Hay algún botón de mensaje, follow o invitación? **No.**
4. ¿Hay punto de presencia o «en línea»? **No.**
5. ¿La imagen podría confundirse con una foto real? **No.**
6. ¿El nombre se inventó o se completó con el UID? **No.**
7. ¿La misma persona cambia de retrato entre post y comentario? **No.**
8. ¿Se muestran métricas sociales de la cuenta histórica (seguidores, miembro desde)? **No.**
9. ¿El copy promete recuperar la cuenta? **No.**
10. ¿La marca de archivo desaparece en algún viewport? **No.**
11. ¿El estado se comunica solo con color o icono? **No.**
12. ¿Se muestra «0» cuando no hay dato? **No.**
13. ¿Se reutiliza una foto de Cloudinary fuera de la excepción autorizada por `D-OPIN-LEG-01 = C`? **No.**
14. ¿Se usa la silueta gris de cuenta eliminada? **No.**
15. ¿El autor histórico aparece en «Mis OPIN», notificaciones o búsqueda de personas? **No.**

---

## 11. Relación con actividad nueva

- El autor histórico no recibe notificaciones: no tiene cuenta.
- Un usuario V2 que comenta un post histórico aparece con su avatar y nombre canónicos, no con representación de archivo.
- Una respuesta a un comentario histórico no genera notificación al histórico; sí puede generar notificación al autor V2 si responde a un comentario nuevo.
- El bloque «Comentarios nuevos» se ordena cronológicamente y usa las acciones normales de V2.
- El texto histórico y los comentarios históricos son inmutables; no hay botón de editar ni eliminar sobre ellos.
- Reportar contenido histórico está permitido; reportar «la cuenta» no existe como acción.

---

## 12. Criterios de aceptación visual

| ID | Criterio | Método |
|---|---|---|
| `LA-A1` | La marca de archivo es visible en feed, detalle y comentarios sin hover. | Inspección visual. |
| `LA-A2` | El nombre no es enlace y el retrato no es botón. | Inspección DOM. |
| `LA-A3` | La ficha abre y cierra con teclado; el foco vuelve. | Prueba manual. |
| `LA-A4` | El contraste de la marca y del texto secundario es AA. | Medición. |
| `LA-A5` | El retrato es idéntico para el mismo ID en post y comentario. | Comparación con datos sembrados. |
| `LA-A6` | No aparece silueta gris, iniciales ni punto de presencia. | Búsqueda visual. |
| `LA-A7` | A 320 px no hay scroll horizontal. | Viewport. |
| `LA-A8` | El lector de pantalla anuncia nombre + archivo + fecha una sola vez. | Prueba con NVDA/VoiceOver. |
| `LA-A9` | El post histórico permite comentar y reaccionar. | Prueba funcional. |
| `LA-A10` | Los contadores históricos no aparecen sin verificación. | Datos de prueba. |
| `LA-A11` | Ningún payload expone `userId`, `profileId` ni el UID de Firebase. | Inspección de red. |
| `LA-A12` | La ficha no contiene acciones sociales. | Inspección. |

---

## 13. Fuera de alcance

- Implementar el componente.
- Crear la tabla o el mapa de identidad.
- Importar contenido.
- Cambiar el contrato en código.
- Definir la recuperación futura de cuentas.
- Crear una ruta de perfil histórico agregado.
- Reutilizar fotos históricas fuera de la excepción autorizada por `D-OPIN-LEG-01 = C`.

**Fin del documento.**

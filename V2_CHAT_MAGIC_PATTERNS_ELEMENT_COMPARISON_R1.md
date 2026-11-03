# Comparación del chat V2 con Magic, elemento por elemento

Fecha: 29 de octubre de 2026. Alcance: verificación del ZIP, comparación de las cuatro capturas entregadas y lectura del código fuente. No se modificó la aplicación.

## 1. Verificación del prototipo

- Archivo revisado: `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`.
- Tamaño: 2.645.268 bytes; 175 entradas en el archivo.
- SHA-256: `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`.
- Es un proyecto React/TypeScript de Magic Patterns, con código de Chat, RoomList, RoomThread, MessageBubble, ChatComposer y ThreadInfoPanel.
- Su README identifica el diseño con el ID `4ihzjfkcut2kujfyzysfuz`.
- Coincidencias específicas con las capturas 3 y 4: Chat Principal; Santiago; Conocer gente; +30; Música; Deporte; el último mensaje de Andrés a las 18:24; «Confirmado 🙌» de Matías; el sticker `vamos` de Lucas a las 18:21; la reacción de corazón con contador 6; las cuatro normas y el panel de participantes.
- Conclusión: el ZIP corresponde al prototipo mostrado por su estructura y contenido. Las capturas no permiten certificar por sí solas que se trate exactamente de la revisión v5 mostrada en la interfaz de Magic.
- Atención: `nuevo estilo magic patterns/README.md`, dentro del repositorio, identifica otro diseño: `qxpucti16vx6wdqulk6a3j`. No se debe asumir que esa carpeta y el ZIP sean la misma versión. No se realizó una comparación completa entre ambos árboles.

Los archivos de referencia se leyeron directamente dentro del ZIP. No se ejecutaron sus scripts ni se instalaron dependencias.

## 2. Cómo comparar las capturas

La captura 1 se compara con la 3: lista de salas sin hilo seleccionado. La captura 2 se compara con la 4: hilo abierto. Las dos salas abiertas son distintas: Santiago centro frente a Chat Principal. Sus textos y participantes no constituyen por sí mismos errores de estilo.

Se excluye del producto la interfaz exterior de Magic Patterns: logotipo de Magic, selector de proyecto, Preview/Screens/Code, barra de ruta, Export y Share.

Las capturas parecen tener escalas distintas. La barra superior de V2 mide aproximadamente 70 px en la imagen y la de Magic aproximadamente 56 px; ambos códigos declaran `h-16`, equivalente a 64 CSS px con la escala base habitual. Esto es compatible con una diferencia de zoom o de escalado de la previsualización, pero no demuestra su causa exacta.

Por tanto, los píxeles de ambas imágenes no son medidas CSS directamente intercambiables. Una validación visual posterior debe igualar viewport CSS, zoom, fuente cargada, ruta, datos y posición de scroll.

## 3. Comparación detallada

| Elemento | V2 actual, capturas 1–2 y código | Magic, capturas 3–4 y código del ZIP | Diagnóstico |
| --- | --- | --- | --- |
| Barra superior | Oscura, logo a la izquierda, navegación central y cuenta a la derecha. `h-16`. | Misma composición general y altura CSS `h-16`. | Base conservada; el tamaño aparente de las capturas requiere normalizar escala. |
| Navegación principal | Ahora, Chat, Personas y Perfil. | Ahora, OPIN, Chat, Personas y Perfil. | Falta OPIN respecto a Magic. El código V2 lo oculta expresamente hasta estar habilitado: es una diferencia de producto, no sólo de CSS. |
| Contador en Chat | Sin contador global visible. | Badge rosa «4» junto a Chat. | No hay paridad visible; no copiar el número fijo de la referencia. |
| Notificaciones | Campana sin badge en la captura. | Campana con contador rosa «3». | Depende de datos/estado; una captura sin contador no prueba un defecto de estilo. |
| Cuenta | Avatar vacío y «Mi cuenta». | Foto y «Daniel». | El trigger V2 fija nombre vacío en Avatar y usa texto genérico. No se resuelve copiando la identidad de la demo. |
| Contenedor de escritorio | Centrado, máximo `max-w-7xl`, borde lateral. | Contenedor del chat sin ese límite máximo en `Chat.tsx`. | Diferencia real de layout, especialmente en pantallas grandes. |
| Ancho de sidebar | 340 CSS px desde md y 360 desde lg. | 340 CSS px desde md y 380 desde lg. | V2 es 20 CSS px más estrecho en lg, aunque en las capturas parezca más ancho por la escala. |
| Título Chat | 26 px y 28 desde md; padding y bloque inferior propios. | 26 px desde md, con `pb-1` y `pt-5`. | Jerarquía y separación vertical distintas. |
| Pestañas | Control gris redondeado; activo blanco con sombra; margen exterior. | Fondo de superficie, borde inferior y línea azul bajo el activo. | Diferencia estructural evidente y corregible en presentación. |
| Badges de pestañas | Rosa; Privados «1», Solicitudes «2». | Rosa; Privados «2», Solicitudes «2». | La presencia y forma son comparables; los números dependen de datos. |
| Catálogo de salas | Santiago centro, Cine y series, Deportes, After office. | Chat Principal, Santiago, Conocer gente, +30, Música, Deporte, Cine y series, Viajes. | Diferencia de catálogo/fixtures; no crear salas reales para igualar una captura. |
| Iconos de sala | Teselas de 44 px con iconos según título/id. | Teselas de 44 px en lista; icono explícito según datos del prototipo. | Tamaño base de lista coincidente. La asociación semántica de V2 es una adaptación. |
| Icono de Chat Principal | Tema general/principal usa fondo azul suave y pictograma azul. | Fondo azul sólido y pictograma blanco. | Diferencia concreta de tratamiento visual, confirmada en el código. |
| Segunda línea de cada sala | Descripción de la sala; los ejemplos repiten «Sala abierta para conversar en vivo». | Último autor coloreado y vista previa si hay mensaje; descripción propia cuando no lo hay. | V2 pierde la jerarquía de actividad. `RoomVM` no incluye último mensaje. |
| Hora en la fila | No se representa en la lista de salas. | Hora alineada a la derecha cuando existe un último mensaje. | Falta el dato en `RoomVM`; no inventar horas ni cargar todos los hilos sin evaluar el coste. |
| Indicador de actividad de sala | No aparece en las teselas. | Punto verde superpuesto para salas con presencia online. | Depende de presencia disponible; no decorar con puntos verdes sin información real. |
| Densidad y scroll de lista | Cuatro filas, mucho espacio libre. | Varias filas compactas, lista con scroll independiente. | Influyen catálogo y escala; ambos códigos ya contemplan scroll propio en escritorio. |
| Sala seleccionada | Fondo azul suave redondeado. | Fondo azul suave redondeado. | Tratamiento general conservado; revisar proporciones con escala igualada. |
| Estado sin selección | Llama, «Elige una sala», texto modificado y fila adicional «Salas / Privados». | Llama, mismo título y «Salas públicas por tema. Desde ahí puedes invitar a alguien a privado». Sin fila adicional. | El bloque fue alterado: sobran los accesos decorativos y cambia el texto. Ambos fuentes usan BrandFire de 44 px y título `text-xl`. |
| Encabezado del hilo | Mínimo 64 CSS px en desktop; título de 17 px; RoomMark de 44 px. | 56 CSS px; título de 16 px; RoomIcon pequeño de 36 px. | Diferencia real de altura, icono y tipografía, además de la escala de las imágenes. |
| Subtítulo del hilo | Descripción de sala. | «Activa ahora ·» más descripción si la presencia lo respalda; 12,5 px. | La descripción existe; el estado activo necesita datos reales. |
| Acciones del encabezado | Iconos separados de normas y participantes. | Menú de tres puntos que contiene ambas acciones. | Cambia la composición del encabezado. Puede conservarse el comportamiento existente al ajustar presentación. |
| Aviso de normas | Tarjeta azul suave con bienvenida, dos líneas y enlace. | Franja compacta blanca de 32 CSS px, icono de información, resumen, desplegable y cierre. | No son el mismo componente. Además de apariencia cambia el modo de consultar normas. |
| Aviso de presencia | Texto persistente sobre mensajes: servicio pendiente de certificar. | No aparece ese aviso en el estado online de referencia. | Es un estado real de V2; su ubicación y peso visual pueden revisarse sin fingir presencia. |
| Panel derecho | Oculto antes de xl. A partir de xl: ancho 280 px, título «En la sala», texto sobre certificación y tarjeta de convivencia. | Oculto antes de xl. A partir de xl: ancho 300 px, icono, nombre, descripción, normas numeradas y participantes. | V2 ya tiene un panel, pero su composición no es fiel. Su ausencia en la captura también puede deberse al viewport CSS efectivo. |
| Distribución con hilo abierto | La captura muestra dos columnas y una conversación muy ancha. | La referencia muestra tres columnas y un hilo central más estrecho. | Es la mayor diferencia de composición visible; requiere comparar con el mismo breakpoint antes de cambiar umbrales. |
| Autores en mensajes | Nombre neutro y hora al lado, fuera de la burbuja. | Nombre con color de identidad y badges; en mensajes de texto de sala se integra en la burbuja. | Estructura y jerarquía distintas; los badges de identidad no tienen datos equivalentes completos en el contrato revisado. |
| Avatares | En la captura aparece avatar genérico. El componente usa foto desenfocada mediante puerto o fallback. | Fotos reales o visualmente desenfocadas, según la identidad simulada. | La composición se puede igualar; las fotos deben seguir las autorizaciones reales de V2. |
| Burbuja ajena | Blanca con ring/borde; 15 px y `leading-relaxed`; radio 16 px. | Blanca con sombra suave en salas; 15 px, interlineado 1,38 y radio 18 px. | Diferencia verificable de acabado, densidad e integración de metadatos. |
| Burbuja propia | Azul sólido para mensajes de sala. | Azul sólido para mensajes de sala; gradiente reservado a privados. | El azul sólido de la captura 2 no es por sí mismo un error frente a Magic. La captura 4 no muestra un mensaje propio comparable. |
| Hora del mensaje | Hora ajena junto al nombre; propia fuera de la burbuja junto al acuse. | En salas, hora pequeña dentro de la burbuja o superpuesta al contenido visual. | Posición de metadatos distinta. El acuse debe seguir el valor real recibido. |
| Cita/respuesta | La captura 2 muestra cita con autor y preview; el código ya la representa. | El código de Magic también la contempla, con borde lateral y preview. | Preservar la capacidad existente. La captura 4 no ofrece una cita visible para validar equivalencia exacta. |
| Separador de día | Existe en el código; pill sobre fondo muted. | «Hoy» oscuro translúcido, sticky dentro del scroll en salas. | Diferencia de estilo y posicionamiento. Su ausencia en la captura actual no prueba que la capacidad falte. |
| Mensaje moderado | V2 dispone de avisos de sistema propios. | Elemento de mensaje con borde discontinuo, texto cursivo e icono de protección. | No sustituir semánticas por texto decorativo; comparar cada estado con datos equivalentes. |
| Stickers | `MessageVM` no trae `stickerId`. | Sticker «VAMOS», sin burbuja estándar y con hora superpuesta. | Diferencia de funcionalidad/contrato, no una simple clase CSS. |
| Reacciones | `MessageVM` no declara colección de reacciones de chat. | Chips de reacción anclados al mensaje, como corazón «6». | No inventar contadores ni activar acciones sin soporte. `ProductRules.reactions` no equivale a reacciones por mensaje. |
| Composer | Foto fuera a la izquierda, campo independiente, emoji fuera a la derecha y envío azul separado. | Emoji dentro a la izquierda de la cápsula; texto al centro; foto dentro a la derecha; envío separado. | Reordenamiento estructural claro, realizable preservando el estado del borrador y los permisos. |
| Texto del composer | «Escribe un mensaje». | «Mensaje en Chat Principal», derivado de la sala. | Diferencia de copy y contexto; usar el nombre recibido de la sala. |
| Estado del envío | Botón azul atenuado en captura. | Botón gris con campo vacío en referencia. | Revisar estilo disabled contra los estados reales; no activar envío para obtener paridad visual. |
| Colores y fuente | Inter; brand `23 98 240`; canvas `246 247 251`; chrome `11 16 32`. | Los mismos valores base y fuente Inter. | La divergencia principal no está en reemplazar la paleta; está en composición, densidad y estados. |
| Etiqueta QA | «QA VISUAL LOCAL / Salir» flotante abajo a la izquierda. | No existe en la referencia. | Elemento del entorno de revisión. No confundirlo con parte del diseño final del chat. |

## 4. Qué se puede reconstruir sin inventar capacidades

Las correcciones de presentación identificadas incluyen: pestañas subrayadas; geometría del sidebar y del contenedor; dimensiones del encabezado; menú de acciones; bloque sin selección; composición del panel informativo; radios, sombras e interlineado de mensajes; ubicación de timestamps; estructura y placeholder del composer; tratamiento de estados disabled.

Necesitan una decisión o datos disponibles por los canales existentes: previews y horas por sala, presencia, participantes, datos de identidad, catálogo, contador global y cuenta. Reacciones y stickers de chat no aparecen en `MessageVM` y no deben simularse en el producto. Ocultar OPIN es una decisión explícita en el código V2; la comparación no constituye una instrucción para reactivarlo.

La comparación permite preparar cambios fieles de presentación. No certifica paridad visual en navegador: no se ejecutaron ambos proyectos a igual viewport ni se generaron nuevas capturas.

## 5. Fuentes leídas

Referencia dentro del ZIP:

- `README.md`, `package.json`, `src/pages/Chat.tsx`.
- `src/components/layout/AppShell.tsx`.
- `src/components/chat/RoomList.tsx`, `RoomThread.tsx`, `RoomIcon.tsx`, `ThreadInfoPanel.tsx`.
- `src/components/chat/ChatNotice.tsx`, `MessageList.tsx`, `MessageBubble.tsx`, `ChatComposer.tsx`, `ChatAvatar.tsx`, `IdentityBadges.tsx`.
- `src/data/rooms.ts`, `src/index.css`, `tailwind.config.js`.

Implementación canónica local:

- `v2-integration/approved/AGENTS.md`.
- `v2-integration/approved/src/components/v2/ChatShell.tsx`.
- `v2-integration/approved/src/components/v2/ChatParts.tsx`.
- `v2-integration/approved/src/components/v2/chat-room-mark.tsx`.
- `v2-integration/approved/src/components/v2/layout/AppShell.tsx`.
- `v2-integration/approved/src/routes/_app/chat/salas/$threadId.tsx`.
- `v2-integration/approved/src/contracts/models.ts`.
- `v2-integration/approved/src/styles.css`.
- `nuevo estilo magic patterns/README.md`, sólo para contrastar la identificación del diseño.

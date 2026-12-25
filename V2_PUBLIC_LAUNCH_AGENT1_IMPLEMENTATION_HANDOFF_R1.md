# V2 · HANDOFF DE IMPLEMENTACIÓN PARA AGENT 1

**Registro:** `V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_R1`
**Fecha:** 2026-10-28
**Modo:** `IMPLEMENTATION_PLANNING / READ_ONLY / NO_CODE`
**Fuentes cerradas:** `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md` · `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1.md`
**Veredicto:** `V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_READY`

> Una lista de tareas, no un producto. No hay funciones nuevas, ni módulos, ni flujos: cada tarea cierra algo ya decidido en las dos fuentes.

---

# 0 · Cómo leer este handoff

## 0.1 Convención

| Campo | Significado |
|---|---|
| `TASK_ID` | `T-A-nn` frontend puro · `T-B-nn` con dependencia de backend · `T-C-nn` contenido legal · `T-D-nn` post-lanzamiento |
| `PRIORITY` | `P0` obligatorio antes del switch · `P1` post-lanzamiento inmediato · `P2` cosmético |
| `LAUNCH_BLOCKER` | `YES` si sin esta tarea el smoke P0 no puede pasar |
| `FILES_OR_SURFACES` | Rutas de `v2-integration/approved` verificadas en el árbol, con la línea medida en el contrato |
| `COPY_IDS` | Piezas de `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1.md` (literal exacto) |
| `ACCEPTANCE_IDS` | Pasos de `ACC-01`–`ACC-22` que esta tarea habilita o arregla |
| `DEPENDENCY` | Otra tarea que debe ir antes o en el mismo PR |
| `BACKEND_DEPENDENCY` | Qué debe certificar Agent 2. `ninguna` = Agent 1 cierra sola |
| `DONE_WHEN` | Criterio verificable. «Hecho» sin evidencia no cuenta |

## 0.2 Tres reglas que evitan retrabajo

1. **Ninguna tarea del grupo A espera a Agent 2.** Si una tarea A parece necesitar backend, está mal clasificada: se parte o se mueve a B.
2. **Una tarea B se puede codificar, pero no se declara funcional** hasta que la capacidad esté certificada. Se entrega apagada, no a medias.
3. **`LAUNCH_BLOCKER = NO` no significa «no importa».** Cuatro tareas nacen de un `FAIL_IF` de un paso del smoke aunque su hallazgo sea `P1` en el contrato: `T-A-11` (F-17, ACC-08), `T-B-02` (F-20, ACC-09/10) y `T-B-04` (F-19, ACC-19). Están marcadas como corresponde.

## 0.3 Lo que el handoff no hace

No toca `src/contracts/`. No inventa capacidades. No crea datos de ejemplo. No cablea `BrandAvatar`. No usa `VITE_LOCAL_VISUAL_QA` como evidencia de backend.

---

# 1 · GRUPO A · FRONTEND PURO

Doce tareas. Ninguna necesita capacidad nueva. Se pueden mergear sin backend certificado porque sustituyen copy, retiran promesas o cambian validación de cliente.

---

### `T-A-01` · Retirar Esencias y OPIN de las cuatro superficies

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-01` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/layout/AppShell.tsx:21-28` (NAV) · `src/routes/index.tsx:16-22` (chips) · `src/components/v2/Assistant.tsx:116-138` · `src/routes/_app/ahora.tsx:166-183, 302-305` · `src/components/v2/layout/AuthLayout.tsx:5-10` (panel de valores de las páginas de auth) |
| `CURRENT_BEHAVIOR` | La nav monta seis ítems sin condición (incluye Esencias). La portada monta cinco chips (incluye OPIN y Esencias). El asistente ofrece ocho sugerencias, entre ellas «¿Qué es Esencias?». Ahora tiene franjas de Esencias y OPIN. Las páginas de auth anuncian OPIN como valor del producto. Ninguna de las cinco comprueba si la función existe. |
| `REQUIRED_BEHAVIOR` | Las cinco dejan de mencionar Esencias, que no tiene ninguna operación en el catálogo. OPIN se retira de las cinco mientras no esté certificado; si se certifica antes del switch, vuelve con su entrada. La nav queda en Ahora · Chat · Personas · Perfil. Ninguna superficie enlaza a una ruta que no puede responder. |
| `COPY_IDS` | `CP-HID-01`, `CP-HID-02` (para quien llegue por URL guardada) |
| `ACCEPTANCE_IDS` | `ACC-01`, `ACC-14` |
| `DEPENDENCY` | — (primera tarea del orden) |
| `BACKEND_DEPENDENCY` | `ninguna` para retirar. La vuelta de OPIN sí exige certificación de OPIN |
| `DONE_WHEN` | Las cinco superficies no contienen las cadenas «Esencias» ni «OPIN»; la nav renderiza cuatro ítems; `ACC-01` no puede fallar por «aparece Esencias» |

> El contrato midió cuatro sitios (`F-11`). La verificación del handoff encontró un quinto: `AuthLayout` se renderiza en `/crear-cuenta`, `/entrar` y `/recuperar`, es decir, **justo donde un usuario V1 decide si vuelve**. Su panel de valores anuncia OPIN y «Gente real con intereses afines».

---

### `T-A-02` · Meta description sin promesas inexistentes

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-02` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/v2/public-routes.json:8` (fuente de la meta) · `src/components/v2/layout/AuthLayout.tsx:9` (la promesa también está en las páginas de alta y login) · `src/v2/seo.ts` (lector, **no editar**) |
| `CURRENT_BEHAVIOR` | La descripción pública promete «intereses afines», una función que no existe en el catálogo, y además nombra OPIN. Es la primera frase que ve un buscador y un usuario. La misma promesa aparece en el panel de valores de las páginas de auth: «Personas · Gente real con intereses afines». |
| `REQUIRED_BEHAVIOR` | Descripción que sólo nombra lo que habrá: salas, chat privado, personas, 18+. Sin «intereses afines», sin Esencias, sin OPIN. En `AuthLayout`, la descripción de Personas dice lo que hay, no lo que se desea. |
| `COPY_IDS` | `CP-LAND-02` |
| `ACCEPTANCE_IDS` | `ACC-01` |
| `DEPENDENCY` | `T-A-01` (para no reintroducir nombres retirados) · mismo PR que `T-A-03` |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Ni `src/v2/public-routes.json` ni `AuthLayout.tsx` contienen «intereses afines»; la meta se verifica sobre el HTML servido, no sobre el JSON; si el cambio obliga a regenerar el sitemap, el generador corre y el resultado se anota |

> `src/review/shims/assistant.ts:10` repite la frase en una respuesta de demostración, pero es un shim de MODO REVISIÓN que no se publica: **no se toca**. Se anota para que nadie lo confunda con una quinta superficie real.

---

### `T-A-03` · Portada: cuenta nueva, funciones reales y privacidad de la foto

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-03` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/index.tsx` (H1, `shortcuts`, línea de 18+) |
| `CURRENT_BEHAVIOR` | H1 correcto. Cinco chips. La línea de edad dice «Chat, salas, OPIN y perfiles son sólo para personas registradas mayores de 18 años». No existe ninguna frase de cuenta nueva, ni de que la foto se ve desenfocada, ni de privacidad. |
| `REQUIRED_BEHAVIOR` | Copy A como banda discreta bajo el H1. Subtítulo con las tres funciones reales. Línea de 18+ sin OPIN. La regla de foto desenfocada aparece **antes** del registro. |
| `COPY_IDS` | `CP-LAND-01`, `CP-LAND-02`, `CP-LAND-03`, `CP-LAND-04`, `CP-LAND-05`, `CP-LAND-06`, `CP-LAND-07`, `CP-LAND-08` |
| `ACCEPTANCE_IDS` | `ACC-01` |
| `DEPENDENCY` | `T-A-01` |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Los ocho literales están renderizados; ninguna frase de la portada nombra OPIN ni Esencias; el copy A está visible sin hacer scroll en móvil; `ACC-01` puede ejecutarse |

---

### `T-A-04` · Alta y login: comunicar la cuenta nueva

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-04` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/AuthForms.tsx` (render compartido) · `src/routes/crear-cuenta.tsx` · `src/routes/entrar.tsx` |
| `CURRENT_BEHAVIOR` | El login dice «Bienvenido de vuelta a Chactivo.» No existe ninguna frase que explique que hay que crear una cuenta nueva. El alta no advierte nada antes de pedir los datos. |
| `REQUIRED_BEHAVIOR` | Copy B encima de los campos del alta. Copy C debajo del botón de entrar, junto al enlace de alta. **Ninguno de los dos dentro de un mensaje de error.** Si el copy C está presente, la línea de la portada (`CP-LAND-08`) puede reducirse a su forma corta. |
| `COPY_IDS` | `CP-V1-03`, `CP-V1-02`, `CP-LAND-08` |
| `ACCEPTANCE_IDS` | `ACC-02`, `ACC-05`, `ACC-06` |
| `DEPENDENCY` | `T-A-05` (mismo archivo: un solo PR) |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Los tres literales están renderizados; un fallo de credenciales no muestra el copy C dentro del error; `ACC-05` y `ACC-06` no pueden fallar por ausencia de copy |

---

### `T-A-05` · Login: aceptar contraseñas cortas y decir la verdad al fallar

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-05` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/AuthForms.tsx:92` (validación) · `:108` («Bienvenido de vuelta») · `:170` |
| `CURRENT_BEHAVIOR` | El login aplica el mínimo de 8 caracteres que pertenece al alta. Un usuario V1 con contraseña corta recibe «Al menos 8 caracteres», que se lee como un error de escritura suyo. Es el mensaje más engañoso del producto. |
| `REQUIRED_BEHAVIOR` | El login sólo comprueba que la contraseña no esté vacía; el mínimo de 8 se queda en alta y en restablecer. Un único mensaje de fallo: «El correo o la contraseña no coinciden», con la frase de contexto V1 en línea aparte. El correo escrito se conserva tras el fallo. Nunca se revela si el correo existe. |
| `COPY_IDS` | `CP-LOG-01`, `CP-LOG-02`, `CP-LOG-03`, `CP-LOG-04`, `CP-LOG-05`, `CP-LOG-06`, `CP-LOG-07` |
| `ACCEPTANCE_IDS` | `ACC-05`, `ACC-06`, `ACC-07` |
| `DEPENDENCY` | `T-A-04` |
| `BACKEND_DEPENDENCY` | `ninguna` — la validación es de cliente |
| `DONE_WHEN` | Con una contraseña de cuatro caracteres el login no muestra error de formato; el fallo usa `CP-LOG-04`; el correo sigue escrito; «Bienvenido de vuelta» ya no existe en el código |

> `F-25` del contrato dejaba abierto conservar «Bienvenido de vuelta» si `F-01` se resolvía. El paquete de copy ya lo retiró: la frase contradice literalmente el mensaje de cuenta nueva. No se reabre la decisión, se aplica.

---

### `T-A-06` · Estados de indisponibilidad en lenguaje humano

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-06` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/ResourceView.tsx:11` (`BACKEND_NOT_READY`) · `:58` (acción) · `:63` (banner de stream) · `src/v2/availability.ts:97` (`retryable`) |
| `CURRENT_BEHAVIOR` | El estado dice «Muy pronto disponible · Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» Habla de un servicio y de datos de ejemplo. El botón de reintento nunca aparece porque `retryable` es `false` en todo el gate. Los botones deshabilitados no explican nada. |
| `REQUIRED_BEHAVIOR` | `BACKEND_NOT_READY` usa `CP-NS-07` y ofrece siempre una salida real. La función no disponible usa `CP-NS-08` con acción primaria accionable, nunca un botón deshabilitado. `retryable` se calcula desde la operación cuando la operación admite reintento. |
| `COPY_IDS` | `CP-NS-07`, `CP-NS-08` |
| `ACCEPTANCE_IDS` | `ACC-01`, `ACC-14`, `ACC-21` |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | `ninguna` para el texto. El valor de `retryable` requiere que Agent 2 diga qué operaciones lo admiten, pero no bloquea el copy |
| `DONE_WHEN` | Ningún literal visible de `ResourceView.tsx` contiene «servicio», «datos de ejemplo» ni «operación»; cada estado muestra una acción primaria que hace algo; `ACC-01` no puede fallar por «responde con no certificado» |

---

### `T-A-07` · Sin cuenta y sin foto: dar la razón, no sólo la puerta

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-07` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/EligibilityGate.tsx:26` · `src/components/v2/ResourceView.tsx` (`AUTH_REQUIRED`, `ONBOARDING_REQUIRED`) |
| `CURRENT_BEHAVIOR` | Un visitante sin sesión ve «Muy pronto disponible» con «Ir a Entrar»: hay salida, no hay explicación. Sin foto se lee «Completa tu foto de perfil para acceder a Chactivo», correcto pero sin motivo. |
| `REQUIRED_BEHAVIOR` | `CP-NS-01` para el visitante sin cuenta, con «Crear cuenta» como primaria y «Ya tengo cuenta» como secundaria. `CP-NS-03` para quien no tiene foto, explicando que es lo que hace que cada cuenta sea una persona. |
| `COPY_IDS` | `CP-NS-01`, `CP-NS-03` |
| `ACCEPTANCE_IDS` | `ACC-14`, `ACC-21` |
| `DEPENDENCY` | `T-A-06` (mismo componente, mismo criterio de acción primaria) |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Nadie ve «Muy pronto disponible» por no tener sesión; los dos estados responden qué pasa, por qué y qué hacer; ninguno deja un botón deshabilitado como única salida |

---

### `T-A-08` · Incorporación: 18 años explícito, normas aceptables, sin números de versión

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-08` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/incorporacion/index.tsx:23` (título del paso) · `:74-75` (interpolación de versiones) · `:80` (marcado del paso) |
| `CURRENT_BEHAVIOR` | El paso se llama «Edad y normas vigentes». La casilla dice «Confirmo que cumplo la edad requerida» sin decir 18. El copy de usuario interpola `{policyVersion}` y `{ageRuleVersion}`. No existe casilla de normas: hay un paso que promete aceptar algo que no se acepta, y el documento enlazado está vacío. |
| `REQUIRED_BEHAVIOR` | Casilla que dice 18 años literalmente. Casilla propia de normas con enlace a `/legal/normas`. Sin números de versión en el copy visible. El paso no se marca hasta que exista recibo — la UI se cierra aquí, el recibo es `T-B-07`. |
| `COPY_IDS` | `CP-INC-01`, `CP-INC-02`, `CP-INC-03`, `CP-INC-04`, `CP-INC-05`, `CP-INC-06`, `CP-NS-05`, `CP-NS-06`, `CP-REG-05` |
| `ACCEPTANCE_IDS` | `ACC-12` |
| `DEPENDENCY` | `T-C-01` para que el enlace abra un documento real |
| `BACKEND_DEPENDENCY` | `ninguna` para la UI. El recibo persistido es `T-B-07` |
| `DONE_WHEN` | El copy visible no interpola versiones; existen dos casillas separadas; el enlace abre `/legal/normas`; sin recibo el paso no aparece marcado |

---

### `T-A-09` · Foto: decir por qué se pide y qué pasa con ella

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-09` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/PhotoPipeline.tsx:16` · `src/routes/incorporacion/foto.tsx` |
| `CURRENT_BEHAVIOR` | La foto es obligatoria sin ningún motivo. El original nunca se describe como privado: eso sólo existe en un comentario de código. El revelado se descubre cuando ya ha ocurrido. |
| `REQUIRED_BEHAVIOR` | Antes del selector de archivo: por qué se pide, que el original es privado, que los demás ven una versión desenfocada y que el revelado lo decide el usuario. |
| `COPY_IDS` | `CP-FOT-01`, `CP-FOT-02`, `CP-FOT-03`, `CP-FOT-04`, `CP-FOT-05`, `CP-FOT-06` |
| `ACCEPTANCE_IDS` | `ACC-08`, `ACC-11` |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | `ninguna` — el texto describe un comportamiento que ya existe en `photo.*` |
| `DONE_WHEN` | Las tres respuestas y la regla de privacidad se leen antes de elegir archivo; la marca «Otros la ven desenfocada» de `/perfil` sigue ahí; `ACC-11` no puede fallar por «no hay marca de privacidad» |

---

### `T-A-10` · Alta: que el resultado se vea, y validación con ayuda previa

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-10` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/AuthForms.tsx:147-154` (rama de alta) · `src/routes/crear-cuenta.tsx` |
| `CURRENT_BEHAVIOR` | Con confirmación requerida, el alta deja al usuario en «Revisa tu correo» sin dirección ni reenvío ni camino a `/entrar`. Sin confirmación requerida no ocurre nada visible: la pantalla no cambia. |
| `REQUIRED_BEHAVIOR` | Copy B sobre los campos, ayuda por campo antes del error, errores de validación con sujeto, énfasis de carga en el botón y un resultado explícito en los dos ramos del alta. La dirección del correo y el reenvío **no** son de esta tarea. |
| `COPY_IDS` | `CP-REG-01`, `CP-REG-02`, `CP-REG-03`, `CP-REG-04`, `CP-REG-05`, `CP-REG-06`, `CP-REG-07`, `CP-REG-08`, `CP-REG-09`, `CP-REG-10`, `CP-REG-11`, `CP-REG-12`, `CP-REG-13`, `CP-REG-14` |
| `ACCEPTANCE_IDS` | `ACC-02` |
| `DEPENDENCY` | `T-A-04` (mismo archivo) |
| `BACKEND_DEPENDENCY` | `auth.signUp` con respuesta observable. Es un arreglo acotado de una operación ya listada, no una capacidad nueva; sin ella la estructura se cierra pero no se puede verificar |
| `DONE_WHEN` | Los dos ramos del alta producen un resultado visible con su siguiente acción; ningún error es un mensaje crudo del sistema; las ayudas se leen antes de escribir |

---

### `T-A-11` · Foto: límites legibles y errores de archivo diferenciados

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-11` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` — no por `F-17` (que es `P1`) sino porque `ACC-08` falla si los límites siguen en bytes crudos |
| `FILES_OR_SURFACES` | `src/components/v2/PhotoPipeline.tsx:63` (límites) · `:15` («Operación retirada») |
| `CURRENT_BEHAVIOR` | «Máximo {bytes} bytes · máximo {pixels} píxeles». La cancelación se anuncia como «Operación retirada», que es jerga interna. Tipo, tamaño, dimensiones y archivo ilegible producen el mismo mensaje. |
| `REQUIRED_BEHAVIOR` | MB y píxeles en unidades humanas; cuatro mensajes distintos según el fallo; cancelación que dice qué se descarta. |
| `COPY_IDS` | `CP-FOT-12`, `CP-FOT-13`, `CP-FOT-14`, `CP-FOT-15`, `CP-FOT-16` |
| `ACCEPTANCE_IDS` | `ACC-08` |
| `DEPENDENCY` | `T-A-09` (mismo componente) |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Ningún mensaje de la superficie muestra bytes crudos ni la palabra «Operación»; cada fallo de archivo tiene su propio texto |

---

### `T-A-12` · Superficies ocultas: honestidad por acceso directo

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-A-12` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/_app/opin/**` · `src/routes/_app/esencias/**` · `src/routes/_app/soporte/**` · `src/components/v2/Essences.tsx` · `src/components/v2/Support.tsx` |
| `CURRENT_BEHAVIOR` | Las tres rutas existen y responden con el estado genérico de indisponibilidad, que no explica qué es la superficie ni qué puede hacer el usuario. Soporte además aparenta un canal que no está habilitado. |
| `REQUIRED_BEHAVIOR` | Cada ruta explica su estado y ofrece una salida real hacia una superficie que sí responde. No se añade nada a la nav: el texto es para quien llega por un enlace guardado. Soporte informa sin ofrecer un formulario que falla. |
| `COPY_IDS` | `CP-HID-01`, `CP-HID-02`, `CP-HID-03` |
| `ACCEPTANCE_IDS` | `ACC-01`, `ACC-14` |
| `DEPENDENCY` | `T-A-01`, `T-A-06` (mismo vocabulario de salidas) |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Las tres rutas explican qué son y ofrecen una salida accionable; ninguna aparece en la nav; ningún formulario de soporte queda enviable |

---

# 2 · GRUPO B · FRONTEND + DEPENDENCIA DE BACKEND

Ocho tareas. Agent 1 puede construir todo el estado y todo el copy; **ninguna se declara funcional** hasta que Agent 2 certifique la capacidad que cada una declara.

---

### `T-B-01` · Confirmación de correo: dirección, reenvío, vencimiento y salida

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-01` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/auth/callback.tsx:26-29` · `src/components/v2/AuthForms.tsx` · `src/routes/incorporacion/index.tsx:23` |
| `CURRENT_BEHAVIOR` | No existe operación de confirmación de correo en el manifiesto. `/auth/callback` puede quedarse en «Esperando confirmación de acceso» indefinidamente, sin error y sin salida. No se muestra a qué dirección se envió el enlace y no hay forma de pedir otro. |
| `REQUIRED_BEHAVIOR` | Estado con la dirección usada, reenvío con confirmación visible, «Usar otro correo», enlace vencido con recuperación y confirmación correcta con «Continuar». Toda espera tiene tiempo límite y salida. |
| `COPY_IDS` | `CP-CON-01`, `CP-CON-02`, `CP-CON-03`, `CP-CON-04`, `CP-CON-05`, `CP-CON-06`, `CP-CON-07`, `CP-CON-08`, `CP-NS-02`, `CP-INC-02` |
| `ACCEPTANCE_IDS` | `ACC-03`, `ACC-04` |
| `DEPENDENCY` | `T-A-10` (el alta debe producir un resultado visible). Habilita `T-B-03` |
| `BACKEND_DEPENDENCY` | **Operación de confirmación y reenvío inexistente** (Agent 2). Es la única dependencia de backend que hoy no tiene ni nombre en el manifiesto |
| `DONE_WHEN` | Los tres elementos existen y el reenvío responde con confirmación visible; `ACC-03` y `ACC-04` pasan con identidad real |

---

### `T-B-02` · Foto: refresco acotado, salida en fallo y cierre con navegación

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-02` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/PhotoPipeline.tsx:58-71` · `src/v2/streams.ts` (la foto no abre stream) |
| `CURRENT_BEHAVIOR` | `processing` no se refresca nunca: no hay stream ni polling, así que el estado es indefinido. `failed` sin `canRetry` no ofrece reintento ni cancelar. Una subida pendiente restaurada tras recarga deja el input deshabilitado y el reintento imposible. Terminar no confirma ni navega. |
| `REQUIRED_BEHAVIOR` | Refresco acotado hasta «lista» o instrucción explícita con salida. `failed` ofrece siempre «Elegir otra foto». La operación pendiente restaurada es reintentable. Al terminar, mensaje de éxito y acción primaria «Continuar» a `/incorporacion`. |
| `COPY_IDS` | `CP-FOT-07`, `CP-FOT-08`, `CP-FOT-09`, `CP-FOT-10`, `CP-FOT-11`, `CP-NS-04` |
| `ACCEPTANCE_IDS` | `ACC-08`, `ACC-09`, `ACC-10` |
| `DEPENDENCY` | `T-A-11` (mismo componente) |
| `BACKEND_DEPENDENCY` | `photo.*` certificadas y lectura de estado disponible. Ninguna operación nueva |
| `DONE_WHEN` | `ACC-10` pasa con mensaje y navegación; ningún estado de foto queda quieto más de 60 s sin explicación ni salida |

---

### `T-B-03` · Destino post-login: `/ahora` certificado, o cambio de destino

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-03` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/v2/presentation-rules.ts:3-5` (`sessionDestination`) · `src/routes/_app/ahora.tsx:316` · `src/routes/incorporacion/index.tsx:80` |
| `CURRENT_BEHAVIOR` | `/ahora` es el destino de toda sesión elegible y depende de `ahora.getSummary` y `app.getRules`, ambos sin certificar. Completar la incorporación deja al usuario en el checklist con todo marcado y sin camino: la única forma de llegar a `/ahora` es escribir la URL. |
| `REQUIRED_BEHAVIOR` | Una de dos, decidida con Agent 2: se certifica B5 y `/ahora` responde, o el destino pasa a una superficie ya certificada. En cualquiera de los dos casos, terminar la incorporación lleva al destino sin escribir URL, con el CTA final visible. |
| `COPY_IDS` | `CP-INC-07`, `CP-INC-08` |
| `ACCEPTANCE_IDS` | `ACC-13`, `ACC-14` |
| `DEPENDENCY` | `T-A-08`, `T-B-01` (incorporación completable) |
| `BACKEND_DEPENDENCY` | **B5: `ahora.getSummary` + `app.getRules`**. Si no se certifican, la tarea cambia de forma: no se certifica, se cambia el destino |
| `DONE_WHEN` | `ACC-13` pasa: el usuario llega a su destino sin escribir URL. `ACC-14` no muestra «Muy pronto disponible» en el panel, o el destino ya no es ese panel |

**Decisión abierta del owner:** certificar B5 o cambiar el destino. No se puede cerrar el switch sin una de las dos.

---

### `T-B-04` · Bloqueo: confirmar antes y confirmar después

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-04` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` — `F-19` es `P1` en el contrato pero `ACC-19` falla sin confirmación de éxito |
| `FILES_OR_SURFACES` | `src/components/v2/SafetyActions.tsx:32-38` |
| `CURRENT_BEHAVIOR` | Bloquear actúa en silencio: sin modal, sin aviso de éxito. Reportar sí confirma, con identificador. La persona bloqueada tampoco cambia de estado visible. |
| `REQUIRED_BEHAVIOR` | Modal de confirmación con consecuencia y reversibilidad; aviso de éxito con el nombre; el botón pasa a «Desbloquear». |
| `COPY_IDS` | `CP-SAF-01`, `CP-SAF-02`, `CP-SAF-03`, `CP-SAF-04`, `CP-SAF-05` |
| `ACCEPTANCE_IDS` | `ACC-19` |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | Operación de bloqueo certificada (Agent 2) |
| `DONE_WHEN` | `ACC-19` pasa: confirmación de éxito visible y efecto observable |

---

### `T-B-05` · Reporte: motivo obligatorio, recibo y privacidad

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-05` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/SafetyActions.tsx` (formulario y recibo) |
| `CURRENT_BEHAVIOR` | «Denuncia recibida · {id}» ya existe. El motivo no es obligatorio, así que se pueden enviar denuncias sin motivo. No hay error recuperable si el envío falla. No se afirma nada sobre la privacidad del reporte. |
| `REQUIRED_BEHAVIOR` | Motivo obligatorio, error con reintento, recibo con cierre. La frase «Nadie sabrá que la enviaste» **sólo** si el modelo de datos lo garantiza; si no, se omite. |
| `COPY_IDS` | `CP-SAF-06`, `CP-SAF-07`, `CP-SAF-08`, `CP-SAF-09` |
| `ACCEPTANCE_IDS` | `ACC-20` |
| `DEPENDENCY` | `T-B-04` (mismo componente) |
| `BACKEND_DEPENDENCY` | Operación de denuncia certificada. **La frase de privacidad exige una confirmación explícita de Agent 2**; sin ella, no se escribe |
| `DONE_WHEN` | `ACC-20` pasa; la frase de privacidad está o no está según esa confirmación, nunca «por si acaso» |

---

### `T-B-06` · Sesión y logout: limpieza en los dos caminos

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-06` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/components/v2/layout/AppShell.tsx:48, 58-62` · `src/v2/runtime.tsx:61-67` (`bumpScope`) |
| `CURRENT_BEHAVIOR` | El ítem está deshabilitado cuando `canSignOut` es falso, sin explicar nada. En el camino de fallo **no** llama a `bumpScope()`: la limpieza sólo ocurre en éxito. Hoy no puede haber fuga porque ninguna suscripción llega a abrirse; mañana es una fuga silenciosa. |
| `REQUIRED_BEHAVIOR` | Limpieza antes o independientemente del resultado de `auth.signOut`. Si falla, se dice que falló y que la sesión sigue abierta. Si funciona, `/entrar` con mensaje de cierre. Recargar con sesión activa devuelve a la misma pantalla. |
| `COPY_IDS` | `CP-SES-01`, `CP-SES-02`, `CP-SES-03`, `CP-SES-04` |
| `ACCEPTANCE_IDS` | `ACC-21`, `ACC-22` |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | `auth.signOut` certificada y `realtime.auth` con cleanup y cambio de sesión certificados — el contrato declara explícitamente que faltan |
| `DONE_WHEN` | `ACC-22` pasa: cero suscripciones vivas tras salir. Un logout fallido no deja canales abiertos y lo dice |

---

### `T-B-07` · Recibo de aceptación de edad y normas

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-07` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/incorporacion/index.tsx:74-75, 80` |
| `CURRENT_BEHAVIOR` | La aceptación interpola versiones de documento y el paso se marca sin recibo: no queda constancia de qué se aceptó ni de cuándo. |
| `REQUIRED_BEHAVIOR` | La aceptación se registra con la versión vigente del documento; el paso sólo se marca cuando el recibo existe y es legible. |
| `COPY_IDS` | `CP-INC-03`, `CP-INC-04` |
| `ACCEPTANCE_IDS` | `ACC-12` |
| `DEPENDENCY` | `T-A-08`, `T-C-01` |
| `BACKEND_DEPENDENCY` | Operación de aceptación de incorporación (Agent 2). Sin ella `ACC-12` no puede pasar |
| `DONE_WHEN` | `ACC-12` pasa: el paso no se marca sin recibo y el recibo identifica la versión aceptada |

---

### `T-B-08` · Chats y solicitudes privadas

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-B-08` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/_app/chat/**` · `src/routes/_app/u/**` · `src/components/v2/ChatShell.tsx` · `RequestActions.tsx` · `RevealRequests.tsx` |
| `CURRENT_BEHAVIOR` | El shell de chat y sus partes están implementados en workspace aislado. El envío, la entrega y el realtime no están certificados; el compositor depende de `canCreate`. |
| `REQUIRED_BEHAVIOR` | Composición con envío confirmado y borrador conservado si falla; solicitud privada con confirmación; aceptación que abre la conversación; mensaje entregado y visible al otro lado. |
| `COPY_IDS` | — (el paquete de copy no define textos de chat; se usan los existentes) |
| `ACCEPTANCE_IDS` | `ACC-15`, `ACC-16`, `ACC-17`, `ACC-18` |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | B6 (chat de sala), B7 (solicitudes y mensajería privada), B8 (realtime) |
| `DONE_WHEN` | `ACC-15` … `ACC-18` pasan con dos identidades reales |

---

# 3 · GRUPO C · BLOQUEO DE CONTENIDO LEGAL

`PLACEHOLDER_LEGAL_TEXT_IS_LAUNCH_BLOCKER`

Estas tareas **no las ejecuta Agent 1**. Se registran para que el bloqueo tenga dueño y fecha, no para redactar.

**El criterio es de producto, no jurídico:** no pedir aceptación de un documento que sigue siendo placeholder. No se afirma nada sobre validez legal de ningún texto.

---

### `T-C-01` · Términos, privacidad y normas

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-C-01` |
| `PRIORITY` | `P0` |
| `LAUNCH_BLOCKER` | `YES` |
| `FILES_OR_SURFACES` | `src/routes/legal/$slug.tsx:43` (los cuatro documentos sirven hoy el mismo texto provisional) |
| `CURRENT_BEHAVIOR` | Los cuatro documentos responden «Texto vigente en preparación · Publicaremos aquí la versión aprobada de este documento. No mostramos textos provisionales». El alta pide aceptarlos y la incorporación interpola sus versiones. |
| `REQUIRED_BEHAVIOR` | Existen términos, privacidad y normas con contenido aprobado y versión identificable. Mientras no existan, el flujo no pide aceptación: muestra `CP-LEG-02` o no llega a ese punto. |
| `COPY_IDS` | `CP-LEG-01`, `CP-LEG-02` (los únicos textos de UI de este bloque) |
| `ACCEPTANCE_IDS` | `ACC-12` |
| `DEPENDENCY` | `T-A-08` (la casilla debe existir para poder aceptar) |
| `BACKEND_DEPENDENCY` | `ninguna` — es contenido |
| `DONE_WHEN` | Los tres documentos tienen texto y versión; el alta y la incorporación enlazan a ellos; ningún placeholder se presenta como aceptable |

**Responsable:** `OWNER_CONTENT`. No hay tarea de redacción en este handoff y no debe crearse una sin decisión del owner.

---

### `T-C-02` · Centro de seguridad (recomendado, no obligatorio)

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-C-02` |
| `PRIORITY` | `P1` |
| `LAUNCH_BLOCKER` | `NO` — salvo que el flujo final lo convierta en aceptación obligatoria, en cuyo caso pasa a `P0` y a `T-C-01` |
| `FILES_OR_SURFACES` | `src/routes/legal/$slug.tsx` (`seguridad`) |
| `CURRENT_BEHAVIOR` | Sirve el mismo placeholder que los demás, y es el destino del enlace «Centro de seguridad» del menú de cuenta. |
| `REQUIRED_BEHAVIOR` | Contenido real, o decisión registrada de retirar el enlace del menú hasta que exista. |
| `COPY_IDS` | — |
| `ACCEPTANCE_IDS` | — |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | O hay contenido, o el enlace ya no lleva a un placeholder |

**Responsable:** `OWNER_CONTENT`.

---

# 4 · GRUPO D · POST-LANZAMIENTO / COSMÉTICO

Tres tareas. Ninguna es necesaria para el smoke P0.

---

### `T-D-01` · Textos del sistema en español y sin jerga

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-D-01` |
| `PRIORITY` | `P1` |
| `LAUNCH_BLOCKER` | `NO` |
| `FILES_OR_SURFACES` | `src/lib/error-page.ts:3, 21-25` · `src/components/v2/ResourceView.tsx:63` · `src/components/v2/EligibilityGate.tsx:26` |
| `CURRENT_BEHAVIOR` | La página de error del servidor está en inglés, con `lang="en"`: «This page didn't load», «Something went wrong on our end», «Try again», «Go home». Además: banner «Actualización en vivo no disponible» y «Sesión no disponible». |
| `REQUIRED_BEHAVIOR` | Todo en español llano, sin vocabulario interno. |
| `COPY_IDS` | — (requiere añadir literales; ver nota) |
| `ACCEPTANCE_IDS` | — |
| `DEPENDENCY` | — |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Ningún literal visible del sistema está en inglés ni usa vocabulario interno |

> Nota: el paquete de copy no cubre la página de error ni el banner de stream. Si se implementa esta tarea, hace falta un `COPY_ID` nuevo — es la única tarea del handoff que exigiría añadir copy, y no bloquea nada.

---

### `T-D-02` · Afordances deshabilitadas sin explicación

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-D-02` |
| `PRIORITY` | `P1` |
| `LAUNCH_BLOCKER` | `NO` |
| `FILES_OR_SURFACES` | `src/routes/_app/personas.tsx:21-25, 66-67` · `src/routes/_app/perfil.tsx:21-26, 68-75` |
| `CURRENT_BEHAVIOR` | Filtros «Interés mutuo / Favoritos / Siguiendo», pestañas «Comentarios / Mis OPIN / Reacciones» y «Agregar foto» aparecen deshabilitados sin decir por qué. Parecen rotos. |
| `REQUIRED_BEHAVIOR` | O se ocultan hasta que existan, o explican su estado con una línea. |
| `COPY_IDS` | — |
| `ACCEPTANCE_IDS` | — |
| `DEPENDENCY` | `T-A-01` (misma regla de no anunciar lo que no existe) |
| `BACKEND_DEPENDENCY` | `ninguna` |
| `DONE_WHEN` | Ninguna afordancia deshabilitada queda sin texto |

---

### `T-D-03` · Progreso real de subida

| Campo | Valor |
|---|---|
| `TASK_ID` | `T-D-03` |
| `PRIORITY` | `P2` |
| `LAUNCH_BLOCKER` | `NO` |
| `FILES_OR_SURFACES` | `src/components/v2/PhotoPipeline.tsx` (botón de subida) |
| `CURRENT_BEHAVIOR` | La subida no muestra porcentaje, sólo el spinner del botón. |
| `REQUIRED_BEHAVIOR` | Porcentaje real, o decisión registrada de no mostrarlo. |
| `COPY_IDS` | `CP-FOT-08` |
| `ACCEPTANCE_IDS` | — |
| `DEPENDENCY` | `T-B-02` |
| `BACKEND_DEPENDENCY` | Eventos de progreso, si existen |
| `DONE_WHEN` | Hay progreso o hay decisión escrita |

---

# 5 · Lo que no se toca

| Hallazgo | Por qué no hay tarea |
|---|---|
| `F-23` | Que ningún campo de auth tenga placeholder no es un defecto. Está anotado para que nadie lo «arregle» a mitad del switch |
| `F-25` | Conservar «Bienvenido de vuelta» sólo tenía sentido si `F-01` seguía abierto. El paquete de copy ya lo retiró y `T-A-05` lo elimina: no hay tarea propia |

---

# 6 · Orden de ejecución

Nueve fases. **Las fases 1–2 y 6 son de Agent 1 sola.** Las fases 3–5 y 7 se programan en paralelo a Agent 2, pero no se declaran funcionales hasta que la capacidad exista. La fase 8 no depende de nadie más que del owner del contenido.

| Fase | Qué | Tareas | Paralelizable | Puede mergearse hoy |
|---|---|---|---|---|
| 1 | Retirar promesas y superficies | `T-A-01`, `T-A-02`, `T-A-12` | sí, las tres a la vez | sí |
| 2 | Cuenta nueva y V1 | `T-A-03`, `T-A-04`, `T-A-05` | `T-A-03` en paralelo; `T-A-04`+`T-A-05` en un PR | sí |
| 3 | Auth y confirmación | `T-A-10` → `T-B-01` | preparación sí, declaración no | `T-A-10` sí; `T-B-01` apagada |
| 4 | Foto e incorporación | `T-A-09`, `T-A-11` → `T-B-02`, `T-B-07`, `T-A-08` | sí tras la fase 3 | `T-A-09`, `T-A-11`, `T-A-08` sí |
| 5 | Navegación final | `T-B-03` | no | no |
| 6 | Estados de indisponibilidad | `T-A-06`, `T-A-07` | sí | sí |
| 7 | Bloqueo, reporte, sesión, chats | `T-B-04`, `T-B-05`, `T-B-06`, `T-B-08` | sí entre ellas | apagadas |
| 8 | Legales | `T-C-01`, `T-C-02` | con la fase 4 | cuando exista contenido |
| 9 | Smoke | `ACC-01` … `ACC-22` | — | solo con backend certificado |

**Por qué este orden minimiza retrabajo:** las fases 1 y 2 retiran todo lo que las fases 6 y 7 podrían reintroducir. Si `T-A-06` se hace antes de `T-A-01`, el nuevo estado honesto se escribe alrededor de franjas de Esencias que después hay que volver a quitar.

**Regla de mezcla:** una fase con tarea `B` no puede retrasar la entrega de una fase con tareas `A`. Las `B` se entregan apagadas y se encienden una a una cuando Agent 2 certifica.

---

# 7 · Mapa de los 14 bloqueantes

| F | Hallazgo | Tareas | `COPY_IDS` | `ACCEPTANCE_IDS` | Dependencia | Responsable |
|---|---|---|---|---|---|---|
| `F-01` | No se explica la cuenta nueva; el producto dice «Bienvenido de vuelta» | `T-A-03`, `T-A-04`, `T-A-05` | `CP-LAND-08`, `CP-V1-01`, `CP-V1-02`, `CP-V1-03`, `CP-LOG-01` | `ACC-01`, `ACC-05` | — | `AGENT1_FRONTEND` |
| `F-02` | Contraseña V1 corta recibe «Al menos 8 caracteres» | `T-A-05` | `CP-LOG-04` | `ACC-06`, `ACC-07` | — | `AGENT1_FRONTEND` |
| `F-03` | Foto obligatoria sin motivo; el original nunca se describe como privado | `T-A-09` | `CP-FOT-01` … `CP-FOT-05` | `ACC-08`, `ACC-11` | — | `AGENT1_FRONTEND` |
| `F-04` | El alta no navega ni deja resultado visible | `T-A-10`, `T-B-01` | `CP-REG-13`, `CP-REG-14`, `CP-CON-01` | `ACC-02`, `ACC-03` | `T-B-01` necesita la operación de confirmación | `AGENT1_FRONTEND` + `AGENT2_BACKEND` |
| `F-05` | No existe operación de confirmación; `/auth/callback` espera sin salida | `T-B-01` | `CP-CON-02` … `CP-CON-08` | `ACC-03`, `ACC-04` | operación inexistente | `AGENT2_BACKEND` |
| `F-06` | Estados que hablan de «servicio» y «datos de ejemplo» | `T-A-06` | `CP-NS-07`, `CP-NS-08` | `ACC-01`, `ACC-14` | — | `AGENT1_FRONTEND` |
| `F-07` | Se anuncia aceptación de normas que no existe; documentos vacíos | `T-A-08`, `T-B-07`, `T-C-01` | `CP-INC-03`, `CP-INC-04`, `CP-NS-06` | `ACC-12` | `T-C-01` (contenido) | `CROSS_AGENT` (UI Agent 1 · recibo Agent 2 · contenido owner) |
| `F-08` | Activar la foto no confirma ni navega; la incorporación no lleva a `/ahora` | `T-B-02`, `T-B-03` | `CP-FOT-10`, `CP-INC-07`, `CP-INC-08` | `ACC-10`, `ACC-13` | B5 | `CROSS_AGENT` |
| `F-09` | `processing` no se refresca solo | `T-B-02` | `CP-FOT-09`, `CP-NS-04` | `ACC-09` | `photo.*` | `AGENT1_FRONTEND` (refresco) + `AGENT2_BACKEND` (lectura de estado) |
| `F-10` | `failed` sin `canRetry` no ofrece salida | `T-B-02` | `CP-FOT-11` | `ACC-09`, `ACC-10` | — | `AGENT1_FRONTEND` |
| `F-11` | Nav, landing, asistente, Ahora y las páginas de auth anuncian Esencias y OPIN; la meta promete «intereses afines» | `T-A-01`, `T-A-02`, `T-A-12` | `CP-HID-01`, `CP-HID-02`, `CP-LAND-02` | `ACC-01`, `ACC-14` | — | `AGENT1_FRONTEND` |
| `F-12` | Logout deshabilitado; sin limpieza en el camino de fallo | `T-B-06` | `CP-SES-01` … `CP-SES-04` | `ACC-21`, `ACC-22` | `auth.signOut` + `realtime.auth` cleanup | `CROSS_AGENT` |
| `F-13` | Estados de no elegibilidad sin acción útil; `retryable` siempre falso | `T-A-06`, `T-A-07` | `CP-NS-01`, `CP-NS-07`, `CP-NS-08` | `ACC-01`, `ACC-14`, `ACC-21` | — | `AGENT1_FRONTEND` |
| `F-14` | `/ahora` es el destino post-login y depende de dos operaciones sin certificar | `T-B-03` | `CP-INC-08` | `ACC-13`, `ACC-14` | B5 | `CROSS_AGENT` |

**Cobertura: `14/14`. Sin dueño: 0.**

---

# 8 · Mapa de los 22 pasos de aceptación

Estado **hoy**. `READY_FOR_SMOKE` exige backend certificado; con 0 capacidades certificadas, sólo un paso es ejecutable como tal.

| `ACC` | Paso | Tarea que lo habilita | Estado hoy | Qué falta |
|---|---|---|---|---|
| `ACC-01` | Landing | `T-A-01`, `T-A-02`, `T-A-03`, `T-A-06` | `IMPLEMENTABLE_NOW` | Nada de backend: la portada es pública. Pasa a `READY_FOR_SMOKE` cuando aterricen las tres tareas |
| `ACC-02` | Registro | `T-A-10`, `T-A-04` | `BLOCKED_BY_BACKEND` | `auth.signUp` |
| `ACC-03` | Confirmación | `T-B-01` | `BLOCKED_BY_BACKEND` | Operación de confirmación y reenvío |
| `ACC-04` | Confirmación enlazada | `T-B-01` | `BLOCKED_BY_BACKEND` | La misma operación |
| `ACC-05` | Login correcto | `T-A-04`, `T-A-05` | `BLOCKED_BY_BACKEND` | `auth.signIn` |
| `ACC-06` | Login con credencial V1 | `T-A-05`, `T-A-04` | `BLOCKED_BY_BACKEND` | `auth.signIn` |
| `ACC-07` | Login fallido real | `T-A-05` | `BLOCKED_BY_BACKEND` | `auth.signIn` |
| `ACC-08` | Foto: subida | `T-A-09`, `T-A-11`, `T-B-02` | `BLOCKED_BY_BACKEND` | `photo.*` |
| `ACC-09` | Foto: procesando | `T-B-02` | `BLOCKED_BY_BACKEND` | `photo.*` + lectura de estado |
| `ACC-10` | Foto: lista | `T-B-02` | `BLOCKED_BY_BACKEND` | `photo.*` |
| `ACC-11` | Foto desenfocada | `T-A-09` | `BLOCKED_BY_BACKEND` | Foto activa, que exige `photo.*` |
| `ACC-12` | 18+ y normas | `T-A-08`, `T-B-07`, `T-C-01` | `BLOCKED_BY_LEGAL` | Los tres documentos y la operación de recibo |
| `ACC-13` | Primer ingreso | `T-B-03` | `BLOCKED_BY_BACKEND` | B5 o cambio de destino |
| `ACC-14` | Ahora | `T-A-01`, `T-A-06`, `T-B-03` | `BLOCKED_BY_BACKEND` | B5 |
| `ACC-15` | Sala pública: escribir | `T-B-08` | `BLOCKED_BY_BACKEND` | B6 |
| `ACC-16` | Solicitud privada | `T-B-08` | `BLOCKED_BY_BACKEND` | B7 |
| `ACC-17` | Aceptación | `T-B-08` | `BLOCKED_BY_BACKEND` | B7 |
| `ACC-18` | Mensaje privado | `T-B-08` | `BLOCKED_BY_BACKEND` | B7 + B8 |
| `ACC-19` | Bloqueo | `T-B-04` | `BLOCKED_BY_BACKEND` | Operación de bloqueo |
| `ACC-20` | Reporte | `T-B-05` | `BLOCKED_BY_BACKEND` | Operación de denuncia |
| `ACC-21` | Recarga | `T-B-06`, `T-A-06` | `BLOCKED_BY_BACKEND` | `auth` con restauración de sesión |
| `ACC-22` | Logout | `T-B-06` | `BLOCKED_BY_BACKEND` | `realtime.auth` con cleanup certificado |

**Cobertura: `22/22`.**
**`READY_FOR_SMOKE` hoy: 0.** Ningún paso puede ejecutarse como smoke porque el smoke exige backend certificado y hay 0 de 102 capacidades certificadas. `ACC-01` es el primero en llegar.

---

# 9 · Trazabilidad con `GA-01`–`GA-14`

| `GA` | Cubre | Tarea del handoff |
|---|---|---|
| `GA-01` | `F-01` | `T-A-03`, `T-A-04`, `T-A-05` |
| `GA-02` | `F-02`, `F-22` | `T-A-05` |
| `GA-03` | `F-03` | `T-A-09` |
| `GA-04` | `F-04` | `T-B-01` |
| `GA-05` | `F-07` | `T-A-08` + `T-B-07` |
| `GA-06` | `F-06`, `F-13` | `T-A-06` |
| `GA-07` | `F-08` | `T-B-02` |
| `GA-08` | `F-09` | `T-B-02` |
| `GA-09` | `F-10`, `F-20` | `T-B-02` |
| `GA-10` | `F-08` | `T-B-03` |
| `GA-11` | `F-11` | `T-A-01` |
| `GA-12` | `F-12` | `T-B-06` |
| `GA-13` | `F-13` | `T-A-06` |
| `GA-14` | `F-14` | `T-B-03` |

`GA-01`–`GA-14` no añaden tareas: se reparten entre las 25 de este handoff. `GA-09` incluía `F-20`, que el contrato dejó fuera de los 14 bloqueantes pero que `T-B-02` cubre igualmente.

---

# 10 · Recuento y veredicto

```
TOTAL_IMPLEMENTATION_TASKS = 25
FRONTEND_ONLY_TASKS        = 12
BACKEND_DEPENDENT_TASKS    = 8
LEGAL_BLOCKERS             = 3 documentos (2 tareas: T-C-01, T-C-02)
POST_LAUNCH_TASKS          = 3
F01_F14_COVERAGE           = 14/14
ACC01_ACC22_COVERAGE       = 22/22
UNOWNED_LAUNCH_BLOCKERS    = 0
```

**Desglose:** 12 + 8 + 2 + 3 = 25.
**Tareas `P0`:** 21 — las doce `A`, las ocho `B` y `T-C-01`. `T-C-02`, `T-D-01`, `T-D-02` y `T-D-03` son `P1`/`P2`.
**`LAUNCH_BLOCKER = YES`:** 21 tareas. Las cuatro que no bloquean son `T-C-02`, `T-D-01`, `T-D-02` y `T-D-03`.

`V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_READY`

**Límites:** no se abrió ningún archivo de `src/`, no se modificó código, ni frontend, ni backend, ni SQL, ni Supabase, ni Vercel, ni Production. Las rutas y líneas citadas provienen del contrato y se verificaron contra el árbol de `v2-integration/approved`. Los literales no se copian aquí: se referencian por `COPY_ID` para que exista una sola fuente de copy. Las dos fuentes cerradas no se modificaron.

# V2 · PAQUETE DE COPY P0 DEL LANZAMIENTO PÚBLICO

**Registro:** `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1`
**Fecha:** 2026-10-28
**Modo:** `PRODUCT_COPY / IMPLEMENTATION_READY_TEXT / NO_CODE`
**Fuente:** `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md`
**Veredicto:** `V2_PUBLIC_LAUNCH_P0_COPY_PACK_READY`

> Este documento **no modifica código**. Es texto listo para pegar: Agent 1 no debe inventar copy durante la implementación. Cada pieza trae el literal exacto, la superficie, el estado y la nota de implementación.

---

# 0 · Reglas del paquete

## 0.1 Voz

- Producto para personas normales, no sistema hablando de sí mismo.
- Frases cortas. Una idea por frase.
- Español general: sin regionalismos, sin «vosotros».
- Nunca culpar al usuario.
- Cada estado responde tres preguntas: **qué pasa**, **por qué**, **qué puedo hacer**.
- Tuteo neutro («tú»), consistente en todo el producto.

## 0.2 Palabras prohibidas en cualquier texto visible

`Firebase` · `Supabase` · `Auth` · `legacy` · `migración` · `migrar` · `capability` · `backend` · `endpoint` · `servicio` · `certificado` · `no certificado` · `operación` · `datos de ejemplo` · `token` · `provider`.

Si aparece una de estas en un literal de este documento, es un defecto del documento, no una licencia para usarla.

## 0.3 Marcas de nota

- `[BLOCKER]` — este literal cierra un `LAUNCH_BLOCKER` del contrato UX. Sin él, el switch no pasa.
- `[EXISTE]` — el literal ya está en el código y se conserva (con la corrección indicada, si la hay).
- `[NEW]` — literal nuevo, no existe hoy.
- `[HIDDEN]` — texto para superficie oculta. **No implica mostrarlo**; se guarda para cuando la superficie se habilite.

## 0.4 Nada de esto reabre decisiones

`RE_REGISTER_IN_V2`, `NO_GUEST_PARTICIPATION_IN_V2`, `SPANISH_GENERAL_FIRST` y `PUBLIC_SWITCH_LAST_STEP` están cerradas. Este paquete las aplica.

---

# 1 · Landing

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-LAND-01` | `/` hero | público | Conecta, conversa y comparte. | — | Crear cuenta | Entrar | `[EXISTE]` No cambiar. Es el H1 actual y ya está aprobado visualmente |
| `CP-LAND-02` | `/` subtítulo | público | Salas en vivo, chat privado y personas reales. | Sólo para mayores de 18 años. | — | — | `[NEW]` Sustituye la lista de chips como explicación. **Sin OPIN** (no certificado al switch); **sin «intereses afines»** (no existe la función) |
| `CP-LAND-03` | `/` CTA principal | público | Crear cuenta | Es gratis. | Crear cuenta | — | `[EXISTE]` Mantener «Crear cuenta»; añadir «Es gratis.» como apoyo |
| `CP-LAND-04` | `/` CTA secundario | público | Entrar | — | Entrar | — | `[EXISTE]` Mantener |
| `CP-LAND-05` | `/` qué es ahora | público | Aquí se conversa con personas, no con perfiles inventados. | Por eso cada cuenta tiene una foto. | — | — | `[NEW]` Explica el cambio de producto sin tecnicismo. No promete verificación de identidad, sólo la regla de una cuenta por persona |
| `CP-LAND-06` | `/` privacidad y foto | público | Tu foto se ve desenfocada. | Tú decides a quién mostrarla. | — | — | `[NEW]` Debe aparecer **antes** del registro, no sólo en la incorporación |
| `CP-LAND-07` | `/` confianza | público | Una cuenta, una persona. | Sin cuentas paralelas ni suplantaciones. | — | — | `[NEW]` Promesa de producto sostenible con lo que hay: una cuenta por persona y foto obligatoria |
| `CP-LAND-08` | `/` nota de cambio | público | Chactivo es nuevo. | Si venías de antes, necesitas crear una cuenta nueva. | Crear cuenta | — | `[NEW]` `[BLOCKER]` Es la versión corta de `CP-V1-01`. En la portada basta esta línea; el detalle va en el alta |

**Chips de función:** sólo `Chat`, `Salas en vivo`, `Personas`. **Quitar `OPIN` y `Esencias`** de la landing (`D-LAUNCH-04`). Si OPIN se certifica antes del switch, se reincorpora con su propio texto; si no, no se menciona nunca.

**Asistente:** si sigue en la portada, no puede ofrecer chips de Esencias ni de OPIN, y su mensaje de indisponibilidad se sustituye por `CP-NS-07`.

---

# 2 · Usuarios V1

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-V1-01` | `/` | usuario que ya conocía Chactivo | Chactivo es una versión nueva. | Si tenías cuenta antes, necesitas crear una nueva. Tu contraseña anterior puede no funcionar aquí, y no es un error tuyo. | Crear cuenta | Entrar | `[NEW]` `[BLOCKER]` Cierra `F-01`. Nunca dentro de un mensaje de error. Tono informativo, no disculpa |
| `CP-V1-02` | `/entrar` | usuario que ya conocía Chactivo | ¿Tenías cuenta en la versión anterior? | Esa cuenta no continúa aquí. Crea una nueva y entras en un minuto. | Crear cuenta | — | `[NEW]` `[BLOCKER]` Va **debajo** del botón de entrar, siempre visible, no sólo cuando falla el login |
| `CP-V1-03` | `/crear-cuenta` | usuario que ya conocía Chactivo | Esta es una cuenta nueva. | No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto. | — | — | `[NEW]` `[BLOCKER]` Una línea encima de los campos |

**Prohibido prometer:** que la contraseña anterior funcionará · que el perfil, los contactos, los mensajes o el historial se conservan · que habrá migración · que el problema es temporal o del usuario.

---

# 3 · Registro

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-REG-01` | `/crear-cuenta` | inicial | Crear cuenta | Es gratis. Después completarás tu perfil con una foto. | Crear cuenta | Entrar | `[EXISTE]` Subtítulo ajustado: «Gratis. Luego completarás tu perfil con una foto.» → nueva redacción |
| `CP-REG-02` | campo nombre | inicial | Nombre visible | Así te verán los demás. | — | — | `[EXISTE]` etiqueta; `[NEW]` el apoyo |
| `CP-REG-03` | campo correo | inicial | Correo | Lo usaremos para confirmar tu cuenta. | — | — | `[EXISTE]` etiqueta; `[NEW]` el apoyo |
| `CP-REG-04` | campo contraseña | inicial | Contraseña | Al menos 8 caracteres. | — | — | `[EXISTE]` etiqueta; `[NEW]` el apoyo. Sustituye el error tardío por ayuda previa |
| `CP-REG-05` | casilla edad y términos | inicial | Tengo 18 años o más y acepto los términos y la privacidad. | — | — | — | `[EXISTE]` Se conserva. Los enlaces `términos` y `privacidad` apuntan a sus documentos, que hoy están vacíos: ver §12 |
| `CP-REG-06` | error nombre | error | Escribe al menos 2 caracteres. | — | — | — | `[EXISTE]` |
| `CP-REG-07` | error correo | error | Escribe un correo válido. | — | — | — | `[EXISTE]` |
| `CP-REG-08` | error contraseña | error | La contraseña necesita al menos 8 caracteres. | — | — | — | `[NEW]` Reemplaza «Al menos 8 caracteres», que se lee como regla suelta sin sujeto |
| `CP-REG-09` | error casilla | error | Marca esta casilla para continuar. | — | — | — | `[EXISTE]` |
| `CP-REG-10` | botón | inicial | Crear cuenta | — | Crear cuenta | — | `[EXISTE]` |
| `CP-REG-11` | énfasis de contraseña | carga | Creando tu cuenta… | — | — | — | `[NEW]` Sustituye el spinner mudo del botón |
| `CP-REG-12` | error de alta | error | No pudimos crear tu cuenta. | Inténtalo de nuevo en un momento. | Reintentar | — | `[NEW]` Nunca mostrar el mensaje crudo del sistema |
| `CP-REG-13` | éxito con confirmación | éxito | Revisa tu correo | Te enviamos un enlace para confirmar tu cuenta. | — | — | `[EXISTE]` Enlaza al bloque §4 |
| `CP-REG-14` | alta sin confirmación pendiente | éxito | Tu cuenta está creada. | Ya puedes entrar. | Entrar | — | `[NEW]` Corrige el caso en que hoy no ocurre nada visible tras crear la cuenta |

---

# 4 · Confirmación de correo

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-CON-01` | `/crear-cuenta` y `/auth/callback` | esperando | Revisa tu correo | Te enviamos un enlace para confirmar tu cuenta. | — | — | `[EXISTE]` Punto de partida de todo el bloque |
| `CP-CON-02` | mismo | esperando | Te lo enviamos a {email} | ¿No es tu correo? | Enviar de nuevo | Usar otro correo | `[NEW]` `[BLOCKER]` `{email}` = dirección con la que se registró. Hoy no se muestra |
| `CP-CON-03` | mismo | esperando | El enlace tarda un minuto en llegar. | Revisa también la carpeta de spam. | Enviar de nuevo | — | `[NEW]` `[BLOCKER]` Cubre el estado sin salida de `F-04` |
| `CP-CON-04` | botón reenvío | carga | Enviando… | — | — | — | `[NEW]` |
| `CP-CON-05` | reenvío correcto | éxito | Te lo enviamos otra vez. | Puede tardar un minuto. | — | — | `[NEW]` `[BLOCKER]` |
| `CP-CON-06` | reenvío fallido | error | No pudimos enviarlo de nuevo. | Espera un momento y prueba otra vez. | Reintentar | — | `[NEW]` `[BLOCKER]` Sin culpar al usuario y sin tecnicismo |
| `CP-CON-07` | enlace vencido | error | Ese enlace ya no sirve. | Los enlaces caducan por seguridad. Te enviamos uno nuevo si lo pides. | Enviar uno nuevo | Volver a entrar | `[NEW]` `[BLOCKER]` Cierra la espera indefinida de `/auth/callback` |
| `CP-CON-08` | confirmación correcta | éxito | Correo confirmado. | Ya puedes continuar. | Continuar | — | `[NEW]` `[BLOCKER]` `Continuar` lleva a `/incorporacion` |

---

# 5 · Login

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-LOG-01` | `/entrar` | inicial | Entrar | Entra con tu cuenta de Chactivo. | Entrar | Crear cuenta | `[EXISTE]` etiqueta; `[NEW]` el subtítulo. **Elimina «Bienvenido de vuelta a Chactivo.»** |
| `CP-LOG-02` | campo correo | inicial | Correo | — | — | — | `[EXISTE]` |
| `CP-LOG-03` | campo contraseña | inicial | Contraseña | — | — | — | `[EXISTE]` **Sin** validación de longitud: sólo se comprueba que no esté vacía |
| `CP-LOG-04` | error de credenciales | error | El correo o la contraseña no coinciden. | Si venías de la versión anterior, tu contraseña no funciona aquí. | Crear cuenta | — | `[NEW]` `[BLOCKER]` Cierra `F-02`. Nunca decir «contraseña incorrecta» a secas; nunca revelar si el correo existe |
| `CP-LOG-05` | ayuda usuario antiguo | inicial | ¿Tenías cuenta antes? | Esa cuenta no continúa en esta versión. | Crear cuenta | — | `[NEW]` Duplicado deliberado de `CP-V1-02` en formato compacto para móvil: misma idea, distinta longitud, nunca ambos a la vez |
| `CP-LOG-06` | recuperar contraseña | inicial | ¿Olvidaste tu contraseña? | — | Recuperar acceso | — | `[EXISTE]` |
| `CP-LOG-07` | sesión cambiada | error | Tu sesión cambió en otro lugar. | Entra de nuevo para seguir donde estabas. | Entrar | — | `[NEW]` Sustituye «La sesión cambió · Actualiza para ver el estado actual.» |

---

# 6 · Foto obligatoria

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-FOT-01` | `/incorporacion/foto` | inicial | Tu foto de perfil | Es obligatoria para entrar. | Elegir foto | Volver | `[EXISTE]` título; `[NEW]` el subtítulo breve |
| `CP-FOT-02` | mismo | inicial | Pedimos una foto porque aquí cada cuenta es una persona. | No es para publicarla: es para que nadie pueda tener dos cuentas y desaparecer. | — | — | `[NEW]` `[BLOCKER]` Cierra la mitad de `F-03`: hoy sólo se dice que es obligatoria |
| `CP-FOT-03` | mismo | inicial | Tu foto original es privada. | Los demás ven una versión desenfocada. Tú decides a quién mostrarla. | — | — | `[NEW]` `[BLOCKER]` Cierra la otra mitad de `F-03`: el original nunca se describe como privado |
| `CP-FOT-04` | mismo | inicial | No se publica sola. | Nada de tu foto se muestra completa sin que tú lo permitas. | — | — | `[NEW]` Prohíbe cualquier lectura de publicación automática |
| `CP-FOT-05` | mismo | inicial | Si alguien quiere verla completa, te lo pedirá. | Puedes aceptar o no, y quitarlo cuando quieras. | — | — | `[NEW]` Explica el revelado antes de que ocurra, no después |
| `CP-FOT-06` | mismo | sin foto | Aún no tienes foto. | Sin foto no puedes entrar en Chactivo. | Elegir foto | — | `[NEW]` |
| `CP-FOT-07` | mismo | seleccionada | Foto elegida. | Revísala antes de subirla. | Subir foto | Elegir otra | `[EXISTE]` botones; `[NEW]` el texto |
| `CP-FOT-08` | mismo | subiendo | Subiendo tu foto… | — | — | — | `[NEW]` Con progreso real si es posible; sin porcentaje, al menos este texto |
| `CP-FOT-09` | mismo | procesando | Estamos preparando tu foto. | Suele tardar menos de un minuto. Puedes salir y volver: seguimos trabajando. | Actualizar | Cancelar | `[NEW]` `[BLOCKER]` Cierra `F-09`: hoy no se refresca y no hay salida |
| `CP-FOT-10` | mismo | lista | Tu foto está lista. | Los demás ya la ven desenfocada. | Continuar | — | `[NEW]` `[BLOCKER]` Cierra `F-08`: hoy no hay mensaje de éxito ni navegación. `Continuar` lleva a `/incorporacion` |
| `CP-FOT-11` | mismo | falló | No pudimos preparar tu foto. | Puede que el archivo esté dañado. Prueba con otra imagen. | Elegir otra foto | Reintentar | `[NEW]` `[BLOCKER]` Cierra `F-10`: la acción primaria existe siempre, aunque no haya reintento |
| `CP-FOT-12` | mismo | archivo inválido: tipo o tamaño | Ese archivo no sirve. | Usa una imagen JPG o PNG de hasta {maxMb} MB. | Elegir otra | — | `[NEW]` Sustituye el mensaje sobre «reglas vigentes» por unidades humanas |
| `CP-FOT-13` | mismo | archivo inválido: dimensiones | La imagen es muy pequeña. | Necesita al menos {minW} × {minH} píxeles. | Elegir otra | — | `[NEW]` |
| `CP-FOT-14` | mismo | archivo ilegible | No pudimos abrir ese archivo. | Prueba con otra imagen. | Elegir otra | — | `[NEW]` |
| `CP-FOT-15` | mismo | límites | Hasta {maxMb} MB · mínimo {minW} × {minH} píxeles. | — | — | — | `[NEW]` Reemplaza «Máximo {bytes} bytes · máximo {pixels} píxeles» |
| `CP-FOT-16` | mismo | cancelar | ¿Descartar esta foto? | No se guardará nada. | Descartar | Seguir | `[NEW]` Sustituye «Operación retirada», que es jerga interna |

---

# 7 · Incorporación

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-INC-01` | `/incorporacion` | progreso | Completa tu incorporación | Tres pasos para empezar a participar. | — | — | `[EXISTE]` Se conserva |
| `CP-INC-02` | paso 1 | correo | Confirma tu correo | Te enviamos un enlace. Si no llegó, puedes pedir otro. | Enviar de nuevo | — | `[EXISTE]` título; `[NEW]` el apoyo (hoy no hay reenvío) |
| `CP-INC-03` | paso 2 | edad | Tu edad | Chactivo es sólo para mayores de 18 años. | Aceptar y continuar | — | `[NEW]` Casilla: «Confirmo que tengo 18 años o más.» — dice 18 explícitamente, hoy no lo dice |
| `CP-INC-04` | paso 3 | normas | Las normas de la comunidad | Son las reglas de convivencia. Léelas antes de aceptarlas. | Leer las normas | — | `[NEW]` `[BLOCKER]` Cierra `F-07`: hoy el paso se llama «Edad y normas vigentes» pero no hay aceptación de normas. Casilla: «He leído y acepto las normas de la comunidad.» |
| `CP-INC-05` | paso 4 | foto | Tu foto | Es obligatoria y los demás la ven desenfocada. | Ir a mi foto | — | `[EXISTE]` «Foto de perfil obligatoria»; `[NEW]` el apoyo |
| `CP-INC-06` | checklist | paso completado | Completado | — | — | — | `[EXISTE]` |
| `CP-INC-07` | checklist | todo completo | Ya está todo listo. | Puedes entrar cuando quieras. | — | — | `[NEW]` `[BLOCKER]` Cierra `F-08`: hoy el checklist se completa y no hay salida |
| `CP-INC-08` | CTA final | todo completo | — | — | Entrar a Chactivo | — | `[NEW]` `[BLOCKER]` Botón final que lleva a `/ahora`. **Es el único camino que debe existir**; no se acepta que el usuario escriba la URL |

---

# 8 · Estados honestos (`NS-01`–`NS-08`)

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-NS-01` | cualquier superficie privada | sin cuenta | Necesitas una cuenta para entrar. | Es gratis y toma un minuto. Así cada persona es quien dice ser. | Crear cuenta | Ya tengo cuenta | `[NEW]` `[BLOCKER]` Cierra `F-13`. Hoy se responde «Muy pronto disponible», que no explica nada |
| `CP-NS-02` | `/incorporacion` | correo sin confirmar | Confirma tu correo para continuar. | Te enviamos un enlace a {email}. | Enviar de nuevo | Usar otro correo | `[EXISTE]` primera frase; `[NEW]` el resto |
| `CP-NS-03` | `_app` | sin foto | Te falta la foto. | Sin foto no puedes entrar: es lo que hace que cada cuenta sea una persona. | Subir mi foto | Volver al inicio | `[EXISTE]` «Completa tu foto de perfil para acceder»; `[NEW]` la razón |
| `CP-NS-04` | `/incorporacion` | foto procesándose | Estamos preparando tu foto. | Puedes salir y volver; seguimos trabajando. | Actualizar | Cancelar y elegir otra | `[EXISTE]` «Tu foto se está procesando.»; `[NEW]` la salida |
| `CP-NS-05` | `/incorporacion` | falta 18+ | Necesitamos confirmar tu edad. | Chactivo es sólo para mayores de 18 años. | Confirmar que tengo 18 o más | — | `[NEW]` |
| `CP-NS-06` | `/incorporacion` | faltan normas | Falta aceptar las normas. | Son las reglas de convivencia de la comunidad. | Leer y aceptar | — | `[NEW]` `[BLOCKER]` |
| `CP-NS-07` | cualquier superficie | función aún no habilitada | Esto todavía no está listo. | Estamos terminando de habilitarlo. Preferimos no mostrarte algo a medias. | Volver al inicio | Reintentar | `[NEW]` `[BLOCKER]` Sustituye «Muy pronto disponible · Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» **Reintentar sólo si la acción es reintentable**; si no, no se muestra |
| `CP-NS-08` | cualquier superficie | función no disponible | Esto no está disponible por ahora. | Puedes seguir usando el resto de Chactivo. | acción alternativa real | Volver | `[NEW]` `[BLOCKER]` La acción primaria nunca es un botón deshabilitado: es una salida real (ir a Salas, ir a Personas, volver) |

---

# 9 · Superficies ocultas

> Estos textos **no** justifican mostrar la superficie en la navegación. Son el estado que verá quien llegue por un enlace guardado, y material guardado para cuando la superficie se habilite.

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-HID-01` | `/opin` | no habilitada | OPIN todavía no está abierto. | Estamos terminando de prepararlo. | Ir a Salas | Volver al inicio | `[HIDDEN]` Si OPIN se certifica antes del switch, este texto no se usa y OPIN recupera su lugar |
| `CP-HID-02` | `/esencias` | no habilitada | Esencias todavía no está abierta. | Estamos terminando de prepararla. | Ir a Personas | Volver al inicio | `[HIDDEN]` Esencias no tiene ninguna operación en el contrato: su sitio es `HIDE_UNTIL_READY` |
| `CP-HID-03` | `/soporte` | informativa | El envío de mensajes de soporte todavía no está habilitado. | Mientras tanto, puedes revisar las normas y el centro de seguridad. | Leer las normas | Centro de seguridad | `[HIDDEN]` `VISIBLE_INFORMATIONAL_ONLY`: explica el canal, **no** promete envío, no deja un formulario que falla |

---

# 10 · Bloqueo y reporte

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-SAF-01` | `/u/:id`, menú | inicial | Bloquear | — | Bloquear | — | `[EXISTE]` |
| `CP-SAF-02` | modal | confirmación | ¿Bloquear a {nombre}? | No volverás a ver sus mensajes ni sus publicaciones. Puedes deshacerlo cuando quieras. | Bloquear | Cancelar | `[NEW]` `{nombre}` = nombre visible |
| `CP-SAF-03` | aviso | éxito | Bloqueaste a {nombre}. | — | — | — | `[NEW]` Cierra `F-19`: hoy bloquear no confirma nada |
| `CP-SAF-04` | `/ajustes/bloqueos` | inicial | Desbloquear | — | Desbloquear | — | `[EXISTE]` |
| `CP-SAF-05` | modal | confirmación | ¿Desbloquear a {nombre}? | Volverás a ver sus mensajes y sus publicaciones. | Desbloquear | Cancelar | `[NEW]` |
| `CP-SAF-06` | cualquier superficie | inicial | Denunciar | — | Denunciar | — | `[EXISTE]` |
| `CP-SAF-07` | modal | formulario | ¿Qué pasó? | Cuéntanos lo justo para entenderlo. | Enviar denuncia | Cancelar | `[EXISTE]` título «Denunciar contenido»; `[NEW]` la pregunta y el apoyo. Motivo obligatorio |
| `CP-SAF-08` | modal | éxito | Recibimos tu denuncia. | La revisaremos. Nadie sabrá que la enviaste. | Cerrar | — | `[NEW]` Sin prometer tiempos de revisión. Conserva el identificador sólo si ayuda a soporte |
| `CP-SAF-09` | modal | error | No pudimos enviar la denuncia. | Inténtalo de nuevo en un momento. | Reintentar | Cancelar | `[NEW]` |

**Nota de privacidad del reporte:** «Nadie sabrá que la enviaste» sólo puede usarse si el modelo de datos lo garantiza. Si no, `CP-SAF-08` se queda en «Recibimos tu denuncia. La revisaremos.» sin la segunda frase.

---

# 11 · Cerrar sesión

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-SES-01` | menú de cuenta | inicial | Cerrar sesión | — | Cerrar sesión | — | `[EXISTE]` Habilitado sólo cuando la operación está disponible; si no, se oculta en vez de mostrarse deshabilitado sin explicación |
| `CP-SES-02` | menú de cuenta | carga | Cerrando sesión… | — | — | — | `[NEW]` |
| `CP-SES-03` | menú de cuenta | fallo | No pudimos cerrar tu sesión. | Sigues dentro. Inténtalo otra vez. | Reintentar | — | `[NEW]` **Prohibido** decir que se cerró si no se cerró |
| `CP-SES-04` | tras cierre correcto | éxito | Cerraste sesión. | Hasta pronto. | Entrar | — | `[NEW]` Se muestra en `/entrar` |

**Confirmación previa:** no se pide. Cerrar sesión es reversible en un clic y una confirmación añade fricción sin proteger nada.

---

# 12 · Legales

## 12.1 Registro

`LEGAL_CONTENT_REQUIRED_BEFORE_LAUNCH`

`PLACEHOLDER_LEGAL_TEXT_IS_LAUNCH_BLOCKER`

Hoy los cuatro documentos sirven el mismo texto: «Texto vigente en preparación · Publicaremos aquí la versión aprobada de este documento. No mostramos textos provisionales.» La incorporación exige aceptar «términos» y la aceptación interpola números de versión sobre ese vacío. **No se puede pedir una aceptación válida de un documento que no existe.**

## 12.2 Qué contenido real hace falta antes de aceptar

| Documento | Ruta | Dónde se acepta | Estado |
|---|---|---|---|
| Términos de uso | `/legal/terminos` | Casilla del alta (`CP-REG-05`) y paso 2 de la incorporación | `REQUIRED_BEFORE_LAUNCH` |
| Política de privacidad | `/legal/privacidad` | Casilla del alta (`CP-REG-05`) | `REQUIRED_BEFORE_LAUNCH` |
| Normas de la comunidad | `/legal/normas` | Paso 3 de la incorporación (`CP-INC-04`) | `REQUIRED_BEFORE_LAUNCH` |
| Centro de seguridad | `/legal/seguridad` | Enlace informativo, no se acepta | `RECOMMENDED_BEFORE_LAUNCH` |

## 12.3 Lo que este paquete no hace

No redacta términos, no redacta privacidad, no redacta normas y no inventa obligaciones jurídicas. Define **qué** debe existir, **dónde** se acepta y **qué** bloquea. La redacción es de quien tenga la responsabilidad legal.

## 12.4 Textos de UI que sí pertenecen a este paquete

| COPY_ID | SURFACE | STATE | PRIMARY_TEXT | SECONDARY_TEXT | PRIMARY_CTA | SECONDARY_CTA | IMPLEMENTATION_NOTES |
|---|---|---|---|---|---|---|---|
| `CP-LEG-01` | `/legal/:slug` | contenido ausente | Este documento todavía no está publicado. | No pediremos que lo aceptes hasta que esté. | Volver | — | `[NEW]` Sustituye «Texto vigente en preparación», que suena a carga de contenido en vez de a bloqueo |
| `CP-LEG-02` | alta e incorporación | casilla con documento ausente | No podemos continuar todavía. | Estamos terminando los documentos que debes aceptar. | Volver al inicio | — | `[NEW]` Estado honesto para el caso en que el flujo llegue antes que el contenido legal |

---

# 13 · Validación del paquete

```
TOTAL_COPY_ITEMS              = 90
LAUNCH_BLOCKER_COPY_ITEMS     = 23
LEGAL_CONTENT_STILL_REQUIRED  = 3 documentos obligatorios (términos, privacidad, normas)
                                + 1 recomendado (seguridad)
COPY_READY_FOR_AGENT1         = YES
CODE_CHANGED                  = NO
```

**Desglose:** landing 8 · V1 3 · registro 14 · confirmación 8 · login 7 · foto 16 · incorporación 8 · estados NS 8 · superficies ocultas 3 · bloqueo y reporte 9 · sesión 4 · legales 2.
`8 + 3 + 14 + 8 + 7 + 16 + 8 + 8 + 3 + 9 + 4 + 2 = 90`.

**Los 23 `[BLOCKER]`:** `CP-LAND-08` · `CP-V1-01` · `CP-V1-02` · `CP-V1-03` · `CP-LOG-04` · `CP-FOT-02` · `CP-FOT-03` · `CP-FOT-09` · `CP-FOT-10` · `CP-FOT-11` · `CP-CON-02` · `CP-CON-03` · `CP-CON-05` · `CP-CON-06` · `CP-CON-07` · `CP-CON-08` · `CP-INC-04` · `CP-INC-07` · `CP-INC-08` · `CP-NS-01` · `CP-NS-06` · `CP-NS-07` · `CP-NS-08`.

**Criterio del marcador:** es `[BLOCKER]` la pieza sin la cual el hallazgo correspondiente del contrato UX sigue abierto. Las demás son necesarias para que el producto no suene a sistema, pero no bloquean el switch por sí solas.

**Cobertura de los 14 bloqueantes del contrato:** cada `F-01`–`F-14` tiene al menos una pieza. `F-11`, `F-12` y `F-14` (nav, meta y retirada de superficies) se cierran **eliminando o condicionando literales**, no añadiendo copy: su entrega es la lista de chips de §1 y la ausencia de mención, no una línea nueva.

---

# 14 · Veredicto

`V2_PUBLIC_LAUNCH_P0_COPY_PACK_READY`

**90 piezas de copy literal, 23 bloqueantes, 3 documentos legales que deben existir antes de pedir una sola aceptación.** Agent 1 puede implementar sin inventar una línea.

**Límites:** no se tocó código, frontend, backend, SQL, Supabase, Vercel ni Production. No hay commit, push ni deploy. Los literales son texto contractual; el lugar exacto en el componente lo decide quien implementa. Los `{marcadores}` son datos que el implementador debe sustituir en tiempo de ejecución, no texto literal.

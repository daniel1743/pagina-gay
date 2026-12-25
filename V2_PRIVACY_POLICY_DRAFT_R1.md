# V2_PRIVACY_POLICY_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B2` — Política de Privacidad (con anexo `B5` — Retención y eliminación)
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `privacy-draft-0.2` · **7 decisiones del owner aplicadas 2026-10-29** · no publicable

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
```

## Cómo leer este draft

- **`PRODUCT_POLICY_APPROVED`** — la decisión de producto está cerrada.
- **`PRODUCT_POLICY_PENDING`** — decisión abierta; el texto es provisional.
- **`LEGAL_LANGUAGE_DRAFT`** — **aplica a todo el documento.**
- `[[LEGAL_REVIEW: …]]` — revisión profesional necesaria.
- `[[D-xx · OWNER_APPROVED]]` — decisión tomada · `[[OI-xx]]` — dato del owner pendiente.

**Regla que gobierna este documento: no se describe ningún tratamiento que no exista.** Tampoco se omite ninguno que sí exista. Las 22 categorías del contrato se recorren una a una, incluidas las que resultan inexistentes.

---

## §1. Quién trata tus datos

`BLOCKED_BY_OWNER_DATA (OI-01, OI-03)` · `LEGAL_LANGUAGE_DRAFT`

**Este apartado no puede redactarse todavía.** Faltan el responsable del tratamiento con su identificación completa, su domicilio, su identificación fiscal y un canal de contacto operativo. `[[OI-01]]` `[[OI-03]]` `[[LEGAL_REVIEW: identificación del responsable del tratamiento]]`

> Sin sujeto identificado no hay política de privacidad: no hay a quién dirigir un derecho.

---

## §2. Resumen: qué tratamos y qué no

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Lo que sí.** Tratamos los datos necesarios para crear tu cuenta, mostrarte una foto de perfil, permitirte conversar, moderar la comunidad, atender denuncias y reclamaciones, y cumplir obligaciones legales.

**Lo que no hacemos, y no hace falta que aceptes porque no ocurre:**

| NO HACEMOS | COMPROBACIÓN |
|---|---|
| Publicidad | No hay ningún SDK ni integración publicitaria |
| Perfilado con fines publicitarios | No existe |
| Venta de datos a terceros | No existe ningún destinatario comercial |
| Analítica de terceros | No hay ninguna herramienta de analítica instalada |
| Rastreo entre sitios | No hay píxeles ni etiquetas de seguimiento |
| Uso de tu ubicación precisa | No se recoge ubicación; la ciudad del perfil es un texto que tú escribes |
| Reconocimiento facial | No existe verificación biométrica |
| Lectura del contenido de tus chats privados por parte del personal | No ocurre, salvo lo estrictamente necesario para atender una denuncia o una obligación legal |

**Lo que no sabemos y por eso no afirmamos.** No afirmamos una base jurídica concreta para cada tratamiento en este borrador: es una calificación jurídica que corresponde revisar y decidir. `[[LEGAL_REVIEW: base jurídica de cada tratamiento]]` `[[LEGAL_REVIEW (LR-02)]]`

---

## §3. Tus datos, categoría por categoría

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Cada categoría con los ocho campos del contrato. **Los plazos marcados `PENDIENTE` no se inventan**: aparecerán cuando la decisión esté tomada.

### `C-01` Cuenta y autenticación

| Campo | Contenido |
|---|---|
| **DATA** | Dirección de correo electrónico, contraseña almacenada de forma protegida, estado de la sesión |
| **PURPOSE** | Crear y proteger tu cuenta, confirmar tu correo, permitirte entrar y recuperar el acceso |
| **VISIBILITY** | Sólo tú. El correo **no** se muestra en tu perfil público |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Se elimina con la baja de la cuenta |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El proveedor de infraestructura del servicio. `[[PENDIENTE OI-02]]` `[[LEGAL_REVIEW: encargados del tratamiento]]` |
| **USER_CONTROL** | Cambiar contraseña, cerrar sesión, dar de baja la cuenta |

> **Sobre la edad.** `D-01 = A`: la edad se **atesta**, no se verifica, y no hay verificación documental. Lo que este documento puede decir hoy es: *«Chactivo no verifica tu edad con documentación; tu declaración es una atestación y la usamos para saber que el servicio es sólo para adultos»*. **No puede decir «no guardamos tu edad»** hasta que Producción esté medido — el sustrato de QA conserva un dato de edad numérico y Producción no tiene sustrato V2. `BLOCKED_PENDING_PRODUCTION_MEASUREMENT`

### `C-02` Perfil

| Campo | Contenido |
|---|---|
| **DATA** | Nombre visible, descripción, ciudad, preferencias de visibilidad |
| **PURPOSE** | Que otras personas sepan quién eres dentro de la comunidad |
| **VISIBILITY** | Público: nombre, descripción, ciudad y foto difuminada. **El correo y la edad nunca.** |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja. No existe borrado de un campo aislado: se edita o se da de baja |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Editar el perfil; ocultarte de la búsqueda |

### `C-03` Foto original

| Campo | Contenido |
|---|---|
| **DATA** | La imagen que subes |
| **PURPOSE** | Identificación visual dentro de la comunidad y, si lo autorizas, mostrarla sin difuminar a una persona concreta |
| **VISIBILITY** | **Privada.** No se muestra a nadie hasta que tú autorizas a una persona concreta. La entrega se hace desde nuestros servidores · [[LEGAL_REVIEW: prueba de entrega y registro de accesos]] |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja, **incluida la eliminación del archivo de imagen** |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El almacenamiento de nuestro proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto; revocar una autorización |

> **Compromiso que exige implementación.** «Con la baja, incluida la eliminación del archivo de imagen» **hoy no se cumple**: no existe ningún mecanismo que borre el objeto de almacenamiento al eliminar la cuenta. Este párrafo no puede publicarse hasta que ese mecanismo exista y esté verificado. `[[BLOQUEANTE R-09]]`

### `C-04` Versión difuminada de la foto

| Campo | Contenido |
|---|---|
| **DATA** | La versión difuminada y la referencia técnica que permite mostrarla |
| **PURPOSE** | Mostrar tu presencia sin entregar la imagen original |
| **VISIBILITY** | Visible para la comunidad |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja, junto con la original |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Almacenamiento del proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto |

### `C-05` Solicitudes de ver tu foto y autorizaciones

| Campo | Contenido |
|---|---|
| **DATA** | Quién pidió verla, cuándo, si concediste, si rechazaste, si retiraste la autorización |
| **PURPOSE** | Que tú decidas quién ve tu imagen y que el sistema pueda impedir el acceso de los demás |
| **VISIBILITY** | Tú ves quién lo ha pedido y a quién has autorizado. La otra persona sólo ve el estado de su propia solicitud |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Conceder, rechazar, retirar la autorización |

### `C-06` Conversaciones en salas públicas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes que escribes en salas abiertas |
| **PURPOSE** | Conversación pública dentro de la comunidad |
| **VISIBILITY** | Visible a quien participa en la sala |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de un mensaje concreto** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes editar ni borrar mensajes individuales una vez enviados |

### `C-07` Conversaciones privadas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes de tus conversaciones privadas |
| **PURPOSE** | La función principal del servicio |
| **VISIBILITY** | Sólo las dos personas que conversan. **El personal no lee tus chats privados**; puede acceder a un fragmento concreto únicamente cuando resuelve una denuncia que lo señala o ante un requerimiento legal, y ese acceso queda registrado |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de una conversación concreta** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes borrar una conversación |

### `C-08` Solicitudes de conversación privada

| Campo | Contenido |
|---|---|
| **DATA** | Quién solicita hablar contigo, cuándo y el estado de la solicitud |
| **PURPOSE** | Que tú controles quién puede escribirte |
| **VISIBILITY** | Remitente y destinatario |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Cancelar una solicitud; dejar de aceptar solicitudes |

### `C-09` Bloqueos

| Campo | Contenido |
|---|---|
| **DATA** | A quién has bloqueado y cuándo |
| **PURPOSE** | Tu seguridad personal |
| **VISIBILITY** | Sólo tú. El efecto del bloqueo es que esa persona no puede contactarte |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Bloquear y desbloquear |

### `C-10` Denuncias

| Campo | Contenido |
|---|---|
| **DATA** | Qué denuncias, la categoría, el texto que escribas libremente, el contenido señalado y el estado del caso |
| **PURPOSE** | Moderación y seguridad de la comunidad |
| **VISIBILITY** | El equipo de moderación. **Tu identidad como denunciante no se muestra a la persona denunciada.** Tú ves el estado de tus propias denuncias |
| **RETENTION** | **24 meses** desde el cierre del caso `[[D-MOD-06 · sin cambios]]`. El periodo del texto libre que escribas está `PENDIENTE` de confirmación `[[LEGAL_REVIEW: texto libre del denunciante y su plazo]]` |
| **DELETION** | Con la baja de la cuenta, salvo que el caso esté sujeto a conservación |
| **LEGAL_HOLD** | Sí, y prevalece |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Denunciar; consultar el estado de tus denuncias |

> **Textos libres.** El campo de detalle de una denuncia es escritura libre. Puede contener datos personales, incluidos datos de salud o de carácter especialmente sensible, porque la persona denunciante los escriba. No pedimos esos datos; si los escribes, se tratan con la finalidad de atender la denuncia. `[[LEGAL_REVIEW: datos sensibles aportados de forma espontánea]]`

### `C-11` Moderación, auditoría y registros de acceso

| Campo | Contenido |
|---|---|
| **DATA** | Casos, medidas adoptadas, reclamaciones, quién revisó qué, cuándo se consultó un contenido, y el registro de acciones sobre cuentas |
| **PURPOSE** | Moderar, resolver reclamaciones, demostrar que la moderación existió y atender requerimientos |
| **VISIBILITY** | Personal por nivel de responsabilidad. **Nadie por debajo del nivel que la apertura del archivo histórico requiera** |
| **RETENTION** | **24 meses**: medidas, reclamaciones, sanciones y estados de pertenencia al equipo. **12 meses**: consultas de contexto. Conservación obligatoria: **indefinida** mientras subsista |
| **DELETION** | Se suprime por plazos al vencer; **nunca** mientras exista conservación obligatoria |
| **LEGAL_HOLD** | Sí, y prevalece sobre todo |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Recibes aviso cuando se adopta una medida sobre tu cuenta y puedes reclamar |

### `C-12` Constancias de aceptación

| Campo | Contenido |
|---|---|
| **DATA** | Qué documento aceptaste, qué versión, en qué instante y desde qué paso del registro |
| **PURPOSE** | Demostrar que aceptaste cada documento y qué versión |
| **VISIBILITY** | **Tú ves tus propias aceptaciones**: qué documento, en qué versión y cuándo. **No** se muestran los textos históricos completos en P0. `[[D-LEG-03 · OWNER_APPROVED]]` |
| **RETENTION** | `PENDIENTE` — clase `R-CLASS-IDENTITY` `[[D-07 = B]]` |
| **DELETION** | Con la baja, salvo deber de prueba |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Consulta en ajustes: `document_type`, `document_version`, `accepted_at` |

### `C-13` Notificaciones y preferencias

| Campo | Contenido |
|---|---|
| **DATA** | Las notificaciones que recibes y las preferencias que marcas |
| **PURPOSE** | Avisarte de lo que ocurre con tu cuenta y tu actividad |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja. Marcar como leída no borra |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Elegir qué notificaciones recibes |

### `C-14` Avisos en el navegador

| Campo | Contenido |
|---|---|
| **DATA** | La suscripción técnica para enviarte avisos al navegador |
| **PURPOSE** | Avisarte cuando no tienes la página abierta |
| **VISIBILITY** | Sólo tú y el servicio de avisos de tu navegador |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Al desactivarlo |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | El servicio de avisos del navegador que uses |
| **USER_CONTROL** | Activar y desactivar |

> **Estado real: este tratamiento no está implementado.** La función de avisos al navegador no existe todavía. La política sólo puede describirla cuando exista. `[[BLOQUEANTE]]`

### `C-15` Indicador de disponibilidad

| Campo | Contenido |
|---|---|
| **DATA** | Si estás conectado o no |
| **PURPOSE** | Mostrar quién está disponible |
| **VISIBILITY** | Actualmente **oculto en el lanzamiento**: el panel de disponibles no se muestra |
| **RETENTION** | **No se recoge** mientras el panel no se muestre |
| **DELETION** | N/A |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | N/A mientras no exista |

> **Decisión de este borrador:** no se describe como tratamiento activo porque no lo está. Si el panel se activa, entra aquí con su propio plazo y su propia decisión.

### `C-16` OPIN publicaciones

| Campo | Contenido |
|---|---|
| **DATA** | Tus publicaciones y comentarios en OPIN y su relación con tu cuenta |
| **PURPOSE** | La función de opiniones |
| **VISIBILITY** | Público |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Retirar una publicación la quita de la vista; **no** elimina la huella de autoría asociada |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Retirar contenido |

> **Estado real: OPIN no está activo en el lanzamiento.** Está oculto. Esta fila existe porque la función está construida y puede activarse.

### `C-17` OPIN histórico

| Campo | Contenido |
|---|---|
| **DATA** | El archivo histórico de publicaciones de la etapa anterior del servicio |
| **PURPOSE** | Conservación de archivo |
| **VISIBILITY** | Público, salvo el contenido marcado como oculto por moderación |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]`. Es un archivo **separado** del contenido activo |
| **DELETION** | **No existe eliminación del archivo histórico.** Sólo puede ocultarse de la vista |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | **Ninguno** |

> **Este apartado es especialmente delicado** y debe redactarse con precisión: hay contenido histórico publicado por personas que puede corresponder a cuentas ya inexistentes, y el servicio no ofrece un mecanismo para retirarlo más allá de ocultarlo. `[[LEGAL_REVIEW: archivo histórico, derechos de las personas concernidas y ausencia de mecanismo de supresión]]` `[[D-07 = B · clase sin plazo]]`

### `C-18` Esencias

**No aplica.** La función no existe en el producto ni tiene datos asociados. No se describe. `[[BLOQUEANTE]]` Sólo entrará si el producto la incorpora, con su propia decisión.

### `C-19` Asistente

| Campo | Contenido |
|---|---|
| **DATA** | Tus consultas al asistente y sus respuestas |
| **PURPOSE** | Resolver dudas sobre el funcionamiento del servicio |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]`, aplicable **sólo si se enciende** |
| **DELETION** | — |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | `[[PENDIENTE OI-02]]` depende del proveedor que se use |
| **USER_CONTROL** | — |

> **Estado real: implementado y apagado.** El asistente tiene un interruptor cerrado y no responde. La política no lo describe como activo.

### `C-20` Registros técnicos

| Campo | Contenido |
|---|---|
| **DATA** | Registros de acceso y de errores del servicio |
| **PURPOSE** | Seguridad, prevención de abuso y diagnóstico de fallos |
| **VISIBILITY** | Personal técnico |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Por plazo |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | El proveedor de infraestructura |
| **USER_CONTROL** | Ninguno |

### `C-21` Cookies y almacenamiento local

| Campo | Contenido |
|---|---|
| **DATA** | Nada persistente. Un dato efímero de estado de la interfaz que desaparece al cerrar la pestaña |
| **PURPOSE** | Que la interfaz recuerde cosas durante la sesión, como que ya viste un aviso |
| **VISIBILITY** | Sólo tu navegador |
| **RETENTION** | Efímera: muere al cerrar la pestaña |
| **DELETION** | Al cerrar la pestaña |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | **Ninguno** |
| **USER_CONTROL** | Configuración de tu navegador |

### `C-22` «Intenciones» y «Momentos»

**No aplica. No existe esta categoría.** El producto no recoge intenciones, ni etiquetas de intención, ni caducidades de intención, ni «Momentos». No hay ningún campo, ninguna pantalla y ninguna operación.

> Se deja escrito aquí explícitamente **para que nadie lo añada por inercia desde la etapa anterior del servicio**: si el producto recupera esa función, será una categoría nueva con su propio plazo y su propia decisión, y esta política tendrá que actualizarse antes de que exista.

---

## §4. Quién más puede ver tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. Otras personas usuarias.** Ven lo que el §3 marca como público. **Nunca tu correo. Nunca tu edad.**

**4.2. El equipo del servicio.** Accede a datos personales sólo en la medida necesaria para moderar, atender una reclamación, resolver una incidencia técnica o cumplir una obligación legal. El acceso a contextos concretos queda registrado.

**4.3. Proveedores de infraestructura.** El servicio se apoya en proveedores tecnológicos que tratan datos por cuenta de Chactivo. **La lista concreta de proveedores y su ubicación no se ha aportado**, y por tanto este documento no la puede detallar.

> `[[PENDIENTE OI-02]]` **No se inventa ningún proveedor.** No se nombra a ninguno, ni se afirma ni se niega una transferencia internacional, hasta que exista la lista real y la ubicación de cada uno. `[[LEGAL_REVIEW: encargados, subencargados y transferencias internacionales]]`

**4.4. Autoridades.** Cuando exista una obligación legal de comunicar información, se comunica lo estrictamente requerido. El sistema no comunica nada por iniciativa propia.

**4.5. Nadie más.** No cedemos datos a anunciantes, a intermediarios de datos, a redes sociales ni a terceros con fines comerciales, porque ese tratamiento no existe en el servicio.

---

## §5. Lo que no hacemos con tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1.** No vendemos tus datos.

**5.2.** No los usamos para publicidad.

**5.3.** No los usamos para crear un perfil comercial tuyo.

**5.4.** No los usamos para rastrear tu actividad fuera de Chactivo.

**5.5.** No usamos reconocimiento facial ni análisis biométrico.

**5.6.** No leemos tus conversaciones privadas por rutina.

---

## §6. Anexo `B5` — Cuánto tiempo conservamos cada cosa

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. Regla general.** Conservamos cada dato mientras exista una finalidad para él y, cuando el plazo está fijado, **sólo** hasta ese plazo.

**6.2. Cómo se agrupan los datos (`D-07 = B`).** Los plazos se agrupan en **clases**, no se deciden dato por dato ni con un plazo único. `[[D-07 = B · OWNER_APPROVED]]`

| CLASE | QUÉ AGRUPA | PLAZO |
|---|---|---|
| Identidad | Cuenta, autenticación, constancias de aceptación | **Sin plazo decidido** |
| Contenido | Perfil, foto y derivados, revelaciones, conversaciones, solicitudes, bloqueos, notificaciones, OPIN activo | **Sin plazo decidido** |
| Técnico | Avisos al navegador, disponibilidad, registros técnicos, almacenamiento del navegador | **Sin plazo decidido** |
| Soporte | Asistente y soporte | **Sin plazo decidido** |
| Moderación | Denuncias, casos, medidas, reclamaciones, auditoría, accesos a contexto | **24 meses** medidas/reclamaciones/sanciones/membresías · **12 meses** lecturas de contexto |
| Conservación obligatoria | Lo sujeto a una obligación legal | **Mientras subsista**, y **prevalece sobre todas las demás** |
| Histórico | OPIN histórico | **Sin plazo decidido** |

**6.3. Plazos pendientes.** Cinco clases **no tienen plazo decidido**. Este documento no los publica hasta que lo tengan: un plazo se publica sólo cuando exista **plazo aprobado y mecanismo que lo ejecute**. Con una sola de las dos cosas, no se publica.

> `[[D-07 = B · OWNER_APPROVED]]` **No se inventa ningún plazo.** Ningún número de este documento es una estimación: las clases de moderación tienen sus cifras porque ya estaban aprobadas, y el resto quedan vacías a propósito. `[[LEGAL_REVIEW: plazos de conservación por clase]]`

**6.4. Ventana de 7 días de la baja.** No es un plazo de conservación: es el tiempo durante el cual puedes **cancelar** la baja. `[[BLOQUEANTE: no confundir ambos conceptos en la redacción]]` `[[LEGAL_REVIEW: distinción entre ventana de cancelación y plazo de conservación]]`

**6.5. Lo que no está implementado y no puede prometerse.** Hoy **no existe** un mecanismo automático que elimine datos al vencer un plazo. Mientras no exista, ninguna frase del tipo «eliminamos tus datos a los X meses» puede publicarse. `[[BLOQUEANTE R-11]]`

---

## §7. Dar de baja tu cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Puedes darte de baja tú mismo**, desde el propio servicio.

**7.2. La baja no es inmediata.** Se ejecuta **7 días** después de que la solicites. La fecha exacta se muestra al pedirlo y se calcula en el servidor.

**7.3. Puedes cancelar la baja** durante ese plazo, y tu cuenta vuelve a estar activa con normalidad.

**7.4. Qué desaparece.** Tu cuenta, tu perfil, tu foto original y su versión difuminada, tus autorizaciones, tus conversaciones, tus solicitudes, tus bloqueos y tus datos de notificación.

**7.5. Qué puede conservarse.** El contenido y los datos sujetos a una obligación legal de conservación, y los relacionados con una reclamación o un procedimiento abierto. Se conserva lo necesario para esa finalidad y no para otras. La conservación obligatoria **prevalece** sobre la baja.

**7.5.bis. Si la cuenta es de un menor confirmado, no hay 7 días.** Se cierra y se eliminan sus datos personales **sin esperar la ventana**, conservando sólo lo estrictamente obligatorio. La ventana existe para que un adulto deshaga una baja; no se aplica a una cuenta que no debería existir. `[[D-LEG-04 · OWNER_APPROVED]]`

**7.6. Una advertencia honesta sobre el contenido publicado.** `[[LEGAL_REVIEW: contenido publicado y baja de la cuenta]]` Qué ocurre con el contenido público tras la baja depende de la política de conservación, que está abierta. `[[D-07 = B · clase sin plazo]]`

**7.7. Derechos que no se pierden por dar de baja.** Puedes ejercer tus derechos antes de darte de baja, y algunos pueden ejercerse después en los términos de la ley.

---

## §8. Tus derechos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. Qué puedes pedir.** Acceder a tus datos, corregirlos, eliminarlos, limitar su tratamiento, oponerte a un tratamiento, y recibir los que hayas aportado en un formato utilizable.

**8.2. Cómo se ejerce.** `[[LEGAL_REVIEW: procedimiento de ejercicio de derechos, plazos de respuesta y verificación de identidad del solicitante]]` **El canal está pendiente de existir.** `BLOCKED_BY_OWNER_DATA (OI-03)` Sin un canal operativo, un derecho no es ejercitable.

**8.3. Reclamación ante la autoridad.** Puedes reclamar ante la autoridad de protección de datos competente. `[[LEGAL_REVIEW: identificación de la autoridad competente, que depende del responsable]]`

**8.4. Lo que hoy no es posible.** `[[BLOQUEANTE]]` **No existe ningún mecanismo de descarga o exportación de tus datos**. Este apartado no puede prometer una descarga mientras no exista. El texto puede describir el derecho y el procedimiento por el que se atiende, pero no puede ofrecer un botón que no existe ni un plazo que nadie cumple.

---

## §9. Cookies y almacenamiento del navegador

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. No usamos cookies.** El servicio no instala cookies en tu navegador.

**9.2. No usamos almacenamiento local persistente.** No guardamos información en tu navegador que sobreviva al cierre de la pestaña.

**9.3. Usamos almacenamiento de sesión efímero.** Para que la interfaz recuerde, mientras tienes la pestaña abierta, cosas como la posición de desplazamiento o que ya viste un aviso. Desaparece al cerrar la pestaña.

**9.4. No hay cookies de terceros, ni analítica, ni publicidad, ni seguimiento.** Comprobado: cero cookies, cero almacenamiento local persistente, cero herramientas de terceros.

**9.5. No hay banner de cookies porque no hay cookies que consentir.** Mostrar un aviso de cookies declararía un tratamiento que no existe.

**9.6. Puedes borrar el almacenamiento de sesión** cerrando la pestaña o limpiando los datos del sitio en tu navegador.

---

## §10. Tipografía y peticiones a terceros

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1.** La tipografía que usa Chactivo se sirve **desde nuestros propios servidores**.

**10.2.** Cuando abres el servicio, tu navegador **no** realiza peticiones a un proveedor externo de tipografías. No se comunica tu dirección IP a un tercero por este motivo.

**10.3.** Los archivos de tipografía son Inter, bajo licencia SIL Open Font License 1.1, y se distribuyen junto con el servicio.

**10.4.** Esta es una decisión deliberada: se eliminó la dependencia externa para no tener que informarte de un tratamiento que no aporta valor.

---

## §11. Seguridad de tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**11.1. Medidas.** El acceso a la imagen original requiere autorización y se sirve desde el servidor; el acceso a datos de moderación está limitado por nivel de responsabilidad; las contraseñas se almacenan protegidas. `[[LEGAL_REVIEW: descripción de medidas de seguridad sin comprometerse a un catálogo cerrado]]`

**11.2. Ninguna medida es absoluta.** Ningún sistema es invulnerable y no afirmamos lo contrario.

**11.3. Incidentes.** Si se produce un incidente que afecte a tus datos, se te informará cuando corresponda. `[[LEGAL_REVIEW: régimen de notificación de brechas]]`

---

## §12. Menores de edad

`PRODUCT_POLICY_APPROVED (D-LEG-04)` · `LEGAL_LANGUAGE_DRAFT`

**12.1.** El servicio está reservado a personas mayores de edad. Al registrarte declaras tener 18 años o más.

**12.2. No verificamos la edad.** Chactivo no comprueba documentación ni verifica la edad. La declaración es una atestación. `[[D-01 = A · OWNER_APPROVED]]`

**12.3. Si hay un indicio de que una cuenta es de un menor**, se **suspende preventivamente** y una **persona** la revisa. Si el indicio se descarta, la cuenta se restaura. **El sistema no cierra cuentas por sí solo.** `[[D-LEG-04 = C · OWNER_APPROVED]]`

**12.4. Si se confirma que la cuenta es de un menor**, se **cierra** y se **eliminan los datos personales**, incluida la foto. Se conserva **sólo lo estrictamente obligatorio**, y queda constancia de qué y por qué. **No se aplica la espera de 7 días** de una baja ordinaria.

**12.5. Por qué esta excepción.** La ventana de 7 días existe para que un adulto pueda deshacer una baja por error. Una cuenta de un menor confirmada no está en ese supuesto: no debería existir, y mantener los datos 168 horas más sería aplicar una cortesía diseñada para otro caso. `[[LEGAL_REVIEW: tratamiento de datos de menores detectados, especialmente sensible]]`

**12.6. Lo que todavía no se puede prometer.** La eliminación depende de que el borrado real de la foto funcione. Hoy, por `R-09`, el archivo de imagen **sobrevive** a la eliminación de la cuenta. Esta promesa **no se publica** hasta que exista y esté certificado. `[[BLOQUEANTE R-09 + R-18]]`

---

## §13. Cambios en esta política

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1.** Esta política tiene versión propia, independiente de los términos y de las normas.

**13.2. Cambios que exigen aceptación.** Cuando el cambio afecte a las categorías de datos, a las finalidades, a los destinatarios o a los plazos, o altere tus derechos, se te pedirá aceptar la versión nueva cuando el consentimiento sea la base del tratamiento afectado.

**13.3. Cambios que no.** Las correcciones de erratas o de formato no obligan a aceptar de nuevo; se registran en el historial.

**13.4. Aviso previo.** Te informaremos antes de que la nueva versión entre en vigor. `[[LEGAL_REVIEW: forma y plazo del aviso]]`

**13.5. Nunca con efecto retroactivo.**

**13.6. Historial consultable.**

---

## §14. Contacto

`BLOCKED_BY_OWNER_DATA (OI-03)` · `LEGAL_LANGUAGE_DRAFT`

`[[OI-03]]` Sin canal verificado no hay apartado de contacto. **No se escribe un correo provisional.**

---

## Anexo: frases prohibidas en este documento

| FRASE | POR QUÉ NO PUEDE APARECER |
|---|---|
| «Guardamos tu edad para verificar que eres mayor de edad» | No se verifica; se atesta. Además el sustrato vivo conserva un dato de edad numérico que hay que aclarar antes de redactar `[[D-01 = A · OWNER_APPROVED]]` |
| «Al borrar tu cuenta eliminamos tu foto» | **Hoy sería falso**: no se borra el objeto de almacenamiento |
| «Eliminamos tus datos a los X meses» para cualquier X no aprobado | Sólo hay plazos decididos para moderación; no existe purga automática |
| «Usamos cookies analíticas» o «cookies de terceros» | Cero cookies |
| «Colaboramos con Google Fonts» | La tipografía es propia |
| «Puedes descargar todos tus datos» | No existe exportación |
| «Nuestros proveedores son…» | No se inventa ningún proveedor `[[OI-02]]` |
| «Tus chats son privados, nadie los lee» sin matiz | El personal accede en casos concretos de denuncia o requerimiento legal |
| «Cifrado de extremo a extremo» | No está demostrado y no se afirma |

```
CATEGORIAS               = 22   (C-01 … C-22)
  · ACTIVAS              = 16
  · NO IMPLEMENTADAS     = 2    (C-14, C-19)
  · NO RECOGIDAS         = 1    (C-15)
  · INEXISTENTES         = 2    (C-18, C-22)
  · ARCHIVO/LATENTE      = 2    (C-16, C-17) — OPIN oculto al lanzar
PLAZOS_DECIDIDOS         = 2 clases (D-MOD-06) + conservación obligatoria
PLAZOS_PENDIENTES        = 17 categorías (D-07)
SECCIONES                = 14
PRODUCT_POLICY_APPROVED  = 11
BLOCKED_BY_OWNER_DATA    = 3   (§1 → OI-01/OI-03 · §8.2 → OI-03 · §14 → OI-03)
PRODUCT_POLICY_PENDING   = 0
CLASES_DE_RETENCION      = 7
  · con plazo aprobado   = 1   (moderación, D-MOD-06)
  · sin plazo            = 5
  · indefinida           = 1   (conservación obligatoria)
PLAZOS_NUMERICOS_NUEVOS  = 0
DECISIONES_DEL_OWNER_APLICADAS = 7
DECISIONES_PENDIENTES    = 0
DATOS_DEL_OWNER_PENDIENTES = 3  (OI-01, OI-02, OI-03)
BLOQUEANTES_DE_REDACCION = 7   (R-09, R-11, R-18, C-14, C-18, C-22, exportación)
PUBLICADO                = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
```

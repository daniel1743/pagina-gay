# Base de conocimiento oficial de Chactivo

- Versión: `chactivo-kb-r37.1`
- Última actualización: `2026-12-22`
- Audiencia: pública depurada
- Idioma: español

Esta base sólo contiene afirmaciones respaldadas por el contrato V2, la KB
canónica y la capa `productTruth`. Los prototipos y las propuestas visuales no
se consideran prueba de disponibilidad.

## Identidad y comunidad

- Chactivo es una aplicación social para conversar, con salas públicas por
  tema y una sección Personas. Fuente: `src/proposals/assistantKb.ts`, tema
  `que_es`, fuente `D-01`.
- El acceso es exclusivo para mayores de 18 años. Fuente: `assistantKb.ts`,
  `menor`/`edad_minima`; contrato `app.getRules`.
- Crear una cuenta se comunica como gratis. Fuente: `assistantKb.ts`, tema
  `gratis`, fuente `D-03`.

## Cuenta y onboarding

- El registro usa correo, contraseña y confirmación de mayoría de edad. La
  alta real depende de la configuración de Auth y del límite de correo vigente;
  el asistente no promete que un envío se complete si el servicio lo rechaza.
- El onboarding consulta el estado del servidor y la elegibilidad. Fuente:
  `src/contracts/capabilities.json`, `onboarding.getState` y
  `onboarding.complete`.
- La foto forma parte del perfil y se muestra desenfocada ante la comunidad;
  el original permanece privado. Fuente: `assistantKb.ts`, temas `foto` y
  `blur`; capacidades `photo.beginUpload`, `photo.upload`,
  `photo.readBlurred`.

## Chat y Personas

- Las salas públicas son el espacio certificado para conversar cuando la
  sesión y la elegibilidad lo permiten. Fuente: `capabilities.json`, grupo
  `rooms`/`messages` y `assistantKb.ts`, tema `salas`.
- Personas muestra sólo datos públicos autorizados, como nombre y ciudad si la
  persona la comparte; no muestra correo ni rutas privadas. Fuente:
  `capabilities.json`, `profile.get`, `people.list`.
- No se afirma presencia en tiempo real: `presence.*` figura como no
  implementado en el contrato.

## Funciones no disponibles o no certificadas

- Chat privado, solicitudes, OPIN operativo, Esencias operativa, soporte dentro
  de la app, planes de pago, verificación de identidad y promesas de usuarios
  conectados no se presentan como funciones activas. Fuente:
  `src/server/assistant/productTruth.ts` y `capabilities.json`.
- Los documentos legales marcados como borrador no se resumen como si fueran
  términos vigentes.

## Seguridad de la respuesta

El asistente no solicita contraseñas, fotos íntimas ni datos privados; no
inventa estadísticas, usuarios, verificaciones ni capacidades futuras. Si una
pregunta no tiene respaldo, responde con incertidumbre o deriva a una página
oficial. El historial enviado al proveedor se limita al contrato de la sesión,
se valida en servidor y nunca contiene secretos.

## Fuentes de implementación

- `src/proposals/assistantKb.ts`
- `src/server/assistant/productTruth.ts`
- `src/contracts/capabilities.json`
- `src/server/assistant/safety.ts`
- `src/server/assistant/validation.ts`
- `src/server/assistant-runtime.ts`

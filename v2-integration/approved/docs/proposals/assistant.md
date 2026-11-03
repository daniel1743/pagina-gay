# Propuesta: Asistente conversacional de ayuda

Estado: **propuesta de presentación**, fuera del contrato canónico. Tipos en `src/proposals/assistant.ts`; UI en `src/components/v2/Assistant.tsx`, montada en la landing debajo del héroe.

## Concepto

Input de ayuda "Pregúntale a Chactivo" que explica el producto (qué es OPIN, chat, desenfoque, solicitudes, instalación, notificaciones) con temas sugeridos. Pensado para visitantes y personas registradas.

## Decisiones de la propuesta

- **Sin proveedor**: no se eligió proveedor de IA, no hay claves, no hay llamada real. Producción usa `createUnavailableAssistant()`: toda pregunta devuelve `BACKEND_NOT_READY` y la UI lo muestra como estado honesto.
- **Sin respuestas inventadas**: la UI nunca redacta una respuesta de producto por sí misma; sólo muestra lo que devuelva un futuro adapter certificado.
- **Estados**: idle, enviando, error visible; el borrador se preserva tras un fallo para reintentar sin perder el texto.
- **Temas sugeridos**: chips de preguntas frecuentes como atajo de input; seleccionar un tema no fabrica respuesta, sólo envía la pregunta.
- Mutación con `clientMutationId` estable por payload entre reintentos, igual que el resto de la app.

## Trabajo de ingeniería pendiente

1. Elegir proveedor y definir el puerto `assistant.ask` (entrada: pregunta + contexto de tema; salida: respuesta + fuentes).
2. Definir límites de uso, moderación y política de datos de las conversaciones de ayuda.
3. Decidir si el asistente vive también dentro de la app (post-eligibilidad) o sólo en superficies públicas.

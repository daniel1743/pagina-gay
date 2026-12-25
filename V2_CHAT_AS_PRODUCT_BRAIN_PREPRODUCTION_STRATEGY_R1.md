# CHACTIVO V2 — CHAT COMO CEREBRO DEL PRODUCTO

## 1. Resumen ejecutivo

Este documento conserva la dirección estratégica del owner antes del cierre a producción. Chactivo V2 debe evolucionar hacia un producto donde Chat sea uno de los centros principales y, potencialmente, el cerebro que conecta las superficies sociales. La meta es reducir fricción: presencia → curiosidad → intención → conversación → conexión → posible encuentro.

Esto es un registro de producto y arquitectura preproducción. No autoriza implementación, rediseño ni activación de capacidades. La investigación UX, competitiva y técnica es obligatoria antes de abrir un gate de código.

## 2. Visión del owner

Chat debe hacer posible descubrir, entender y actuar sobre otras partes de Chactivo sin abandonar constantemente la conversación. Debe sentirse más poderoso sin sentirse más complejo. La información debe aparecer progresivamente y no como una cabina de controles.

## 3. Rol de Ahora, OPIN, Chat y Esencias

- **Ahora — DISCOVERY DASHBOARD:** orientación general; descubre actividad, personas, Chat, OPIN y pequeñas Esencias.
- **OPIN — INTENTION ENGINE:** expresa qué quiere hacer, buscar, conversar o encontrar una persona; es un pilar principal.
- **Chat — CONVERSATION + CONNECTION ENGINE:** convierte intenciones en conversación, relación y posibles encuentros; es pilar principal y tiene valor equivalente o potencialmente superior a OPIN.
- **Esencias — COMPLEMENTARY MICROCONTENT:** permanece embebido en Ahora y OPIN. La página dedicada está **HIDDEN** hasta que usuarios entiendan la función y le demuestren valor suficiente.

La página dedicada de Esencias no se abre sólo porque técnicamente exista.

## 4. Chat como cerebro del producto

Principio: el usuario debe poder realizar una gran parte de las acciones sociales importantes sin abandonar el contexto de Chat. Los pivotes prioritarios son vista rápida de perfil, conversación privada desde Chat, contexto OPIN y acciones rápidas con divulgación progresiva.

## 5. Quick Profile Preview

Desde el avatar o nombre de una persona se debe investigar una vista rápida, no una navegación inmediata al perfil completo.

**Desktop candidatos:** popover grande, side panel o modal compacto. **Mobile candidatos:** bottom sheet o modal compacto de ancho completo.

Contenido candidato: foto principal, nombre, edad, ciudad/barrio, estado online sólo si es real, intención actual, qué busca, rol permitido, OPIN activo si existe y acciones rápidas. Acciones candidatas: Escribir en privado, Ver perfil completo, Ver OPIN activo y cerrar regresando exactamente al mismo scroll, focus y contexto de conversación.

## 6. Private conversation desde Chat

Investigar cómo iniciar un privado desde una sala o conversación compartida con mínima fricción. La decisión debe respetar solicitud previa, privacidad, elegibilidad, bloqueos y seguridad. No asumir acceso directo ni reemplazar el contrato de `privateChat.*`.

## 7. OPIN dentro del contexto Chat

Investigar una vista previa de OPIN activo, apertura del OPIN completo y uso de la intención como contexto para iniciar un privado. La integración no debe convertir Chat en OPIN ni afirmar datos que el backend no exponga.

## 8. Acciones rápidas

Investigar jerarquía y progressive disclosure para Ver perfil, Ver OPIN, Escribir en privado, Reportar, Bloquear, silenciar si existe, solicitar acceso/reveal y acciones contextuales de sala. No saturar la interfaz; las acciones de riesgo deben permanecer claramente separadas y honestas.

## 9. Principios UX

`KEEP_CONVERSATION_CONTEXT`, `REDUCE_NAVIGATION_FRICTION`, `FAST_OPEN / FAST_CLOSE`, `PROGRESSIVE_DISCLOSURE`, `ONE_OR_TWO_TAPS_TO_SOCIAL_CONTEXT` y `NO_INFORMATION_OVERLOAD`.

El patrón deseado es `Chat → Vista rápida → Cerrar`; sólo si el usuario quiere profundizar: `Vista rápida → Ver perfil completo`.

## 10. Riesgos de saturación

Riesgos: densidad excesiva, demasiadas acciones simultáneas, pérdida de scroll, modal dentro de modal, confusión entre Chat y OPIN, duplicación con Privados, y aumento de latencia por cargas contextuales. Mitigaciones: una acción primaria, menú secundario para acciones de baja frecuencia, lazy loading, estados de carga explícitos y retorno determinista.

## 11. Seguridad y abuso

Investigar spam, acoso, solicitudes masivas, bloqueo, reportes, elegibilidad, privacidad, reveal de fotos y RLS. Ninguna vista rápida debe exponer información no autorizada. Reportar y bloquear deben conservar las capacidades de safety existentes y no inventar persistencia.

## 12. Contratos/backend implicados

Revisar antes de implementación: contratos de Chat, `privateChat.*`, `requests.*`, `profile.*`, `opin.*`, `safety.*`, photo reveal, relaciones de bloqueo, requisitos RLS, navegación, modal/bottom-sheet, focus management, accesibilidad, realtime y performance. Las capacidades sólo se operan si el contrato y la certificación las permiten.

## 13. Investigación competitiva pendiente

Comparar Grindr, Scruff, Discord, Telegram, WhatsApp, Instagram DMs, Messenger, Reddit chat y productos modernos de comunidad/social. Preguntas: mejor patrón de perfil rápido, modal vs popover vs side panel vs bottom sheet, información mínima que aumenta intención, acciones primarias/secundarias y preservación de contexto.

## 14. Investigación UX pendiente

Validar cómo iniciar privados desde salas, prevenir spam, integrar OPIN sin dominar Chat, qué intención aumenta conversaciones útiles, y cómo medir conexiones y posibles encuentros. Investigar P0/P1/P2 mediante pruebas con usuarios y estados reales de error, carga, bloqueo y elegibilidad.

## 15. Arquitectura técnica a investigar

Investigar preservación de navegación y scroll, focus/inert, accesibilidad, modal y bottom sheet, lazy loading, impacto de performance, realtime, photo reveal, permisos por entidad, y recuperación exacta del estado al cerrar.

## 16. Métricas futuras

Considerar: tasa sala → quick profile, quick profile → privado, quick profile → perfil completo, OPIN preview → privado, tiempo a primera interacción significativa, aceptación de solicitudes, continuidad de conversación, retorno a Chat, bloqueos/reportes originados en Chat y abandono tras navegar fuera.

La estrategia se valida por comportamiento, no sólo por atractivo visual.

## 17. Fases P0/P1/P2 por decidir

- **P0 a investigar primero:** Quick Profile Preview, retorno exacto a Chat y acciones rápidas mínimas.
- **P1 candidata:** privado desde Chat y OPIN contextual, sólo tras confirmar contratos, seguridad y elegibilidad.
- **P2 / research-only:** sala privada o conversación focalizada creada desde una interacción, por posible duplicación con `privateChat`.

Estas fases son hipótesis; el gate de investigación debe confirmarlas. No son autorización de implementación.

## 18. FROZEN_100 boundaries

Esta estrategia no reabre Chat visual aprobado. Quedan congelados: Chat shell, lista de salas, header de sala, geometría del transcript, panel de miembros, composer, arquitectura responsive, navegación mobile, presentación de Privados, presentación de Solicitudes, stickers aprobados y presentación aprobada de interacciones de mensajes.

Regla dura: una nueva capacidad no concede permiso para rediseñar Chat. Si requiere tocar una superficie FROZEN_100: **STOP**, reportar dependencia y esperar `OWNER_REOPEN`. El patrón futuro esperado es `CHAT_SHELL = FROZEN_100`, `CHAT_TRANSCRIPT = FROZEN_100`, `CHAT_COMPOSER = FROZEN_100`, con `ONLY_OPEN_AREA = QUICK_PROFILE_PREVIEW` cuando corresponda.

## 19. Propuesta del siguiente gate de investigación

`V2_CHAT_AS_PRODUCT_BRAIN_DEEP_UX_ARCHITECTURE_RESEARCH_R1`.

Debe entregar investigación competitiva, mapa de contratos/capabilities, flujos desktop/mobile, seguridad y abuso, preservación de scroll/focus, hipótesis P0/P1/P2, métricas, riesgos, criterios de no-go y una matriz explícita de superficies FROZEN_100. Requiere `OWNER_REOPEN` antes de cualquier código.

## 20. Estado y handoff

**Estado:** IMPORTANT / PREPRODUCTION / OWNER_PRODUCT_VISION / RESEARCH_REQUIRED_BEFORE_IMPLEMENTATION / DO_NOT_LOSE / DO_NOT_IMPLEMENT_WITHOUT_EXPLICIT_GATE.

- Implementación ahora: **NO**.
- Investigación antes de implementación: **MANDATORY**.
- Owner reopen antes de código: **YES**.
- Bloqueador de producción hoy: **NO**.
- Esencias standalone: **HIDDEN**.
- Esencias embedded: mantener en Ahora y OPIN.
- OPIN y Chat: **PRIMARY_PRODUCT_PILLAR**.
- Chat-as-brain: **OWNER_STRATEGIC_DIRECTION / RESEARCH_REQUIRED**.

Este registro existe para que la visión no se pierda entre gates, sesiones o agentes. No modifica frontend, backend, contratos, Supabase, producción ni deploy.

# V2 · DECISIONES DEL OWNER SOBRE SOPORTE Y NOTIFICACIONES (OD-S1…OD-S8)

**Modo:** `PRODUCT_DECISION_SUPPORT_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`
**Fuente exclusiva:** `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md` §6 · `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md` · `V2_SUPPORT_NOTIFICATION_E2E_MATRIX_R1.md`

> **Ocho decisiones. Las ocho que ya están en el §6 del documento de aceptación. Ninguna nueva.** Esto no reabre la spec ni implementa nada: sin frontend, sin backend, sin SQL, sin Supabase, sin deploy.

---

# 0 · En una línea

**3 decisiones ahora · 2 antes de Production · 3 para después.** Sólo dos bloquean P0, y ambas son de alcance, no de técnica: si entra la notificación de denuncia y si entra el push.

---

# 1 · Índice

| ID | Tema | Cuándo | ¿Bloquea P0? | Áreas |
|---|---|---|---|---|
| OD-S1 | Cobertura del soporte | **Ahora** | Lanzamiento sí · código no | copy · soporte |
| OD-S2 | Retención | Antes de Production | No | copy · privacidad · backend |
| OD-S3 | Adjuntos | P1 / later | No | alcance P0 · soporte · frontend · backend · privacidad |
| OD-S4 | Reapertura | P1 / later | No | alcance P0 · soporte · frontend · backend |
| OD-S5 | Categoría `safety` | Antes de Production | No | privacidad · backend · frontend |
| OD-S6 | `report_status_changed` en P0 | **Ahora** | **Sí** | alcance P0 · copy · frontend · backend · privacidad |
| OD-S7 | Push de soporte en P0 | **Ahora** | **Sí** | alcance P0 · push · backend · frontend · privacidad |
| OD-S8 | Recordatorio de ticket inactivo | P1 / later | No | copy · soporte · backend |

---

# 2 · Decisión necesaria ahora

## OD-S1
**ID:** OD-S1
**PREGUNTA:** ¿Quién atiende el soporte y en qué horario?
**RECOMENDACIÓN:** no declarar horario en la UI hasta que exista cobertura real; el copy actual no menciona plazos y así se queda.
**IMPACTO SI SE ELIGE LO CONTRARIO:** si se anuncia un horario que nadie cubre, el producto promete lo que no cumple — el fallo más caro que puede tener soporte.
**¿BLOQUEA P0?:** no bloquea implementarlo; bloquea **lanzarlo**. Se puede construir entero con el copy sin tiempos.

## OD-S6
**ID:** OD-S6
**PREGUNTA:** ¿`report_status_changed` entra en P0?
**RECOMENDACIÓN:** va a P1. El flujo de denuncia ya está en P0; el aviso de cierre arrastra la ruta `/seguridad/denuncias`, que no existe.
**IMPACTO SI SE ELIGE LO CONTRARIO:** mete en P0 un evento y una superficie que dependen de `safety.listOwnReports`, todavía sin certificar.
**¿BLOQUEA P0?:** sí, define el alcance. Hay que decidirlo antes de cerrar el P0, no antes de empezar.

## OD-S7
**ID:** OD-S7
**PREGUNTA:** ¿El push de soporte entra en P0?
**RECOMENDACIÓN:** no. El centro in-app basta para abrir el caso; el push es retención, no función.
**IMPACTO SI SE ELIGE LO CONTRARIO:** arrastra al P0 service worker, suscripciones, VAPID y limpieza — todo `NOT_IMPLEMENTED_YET` — más el riesgo de contenido en pantalla de bloqueo.
**¿BLOQUEA P0?:** sí, define si existe trabajo de push en P0. Si es «no», `support_ticket_reply` se queda en el centro y nada más.

---

# 3 · Decisión antes de Production

## OD-S2
**ID:** OD-S2
**PREGUNTA:** ¿Cuánto tiempo se conservan los tickets y sus mensajes?
**RECOMENDACIÓN:** 12 meses y purga manual, y mientras tanto la UI no menciona borrado.
**IMPACTO SI SE ELIGE LO CONTRARIO:** prometer «se elimina en X días» sin una política real es una declaración de privacidad falsa; no decidirlo deja los datos para siempre por inercia.
**¿BLOQUEA P0?:** no, mientras el copy no prometa plazos de borrado.

## OD-S5
**ID:** OD-S5
**PREGUNTA:** ¿Las denuncias tienen categoría propia (`safety`) o siguen dentro de `system`?
**RECOMENDACIÓN:** dejarlas en `system`. Son 8 categorías y una novena para un volumen bajo no se justifica.
**IMPACTO SI SE ELIGE LO CONTRARIO:** crear `safety` después obliga a migrar preferencias ya guardadas y a reetiquetar filas históricas.
**¿BLOQUEA P0?:** no, pero conviene antes de Production justamente por esa migración.

---

# 4 · Decisión P1 / later

## OD-S3
**ID:** OD-S3
**PREGUNTA:** ¿Hay adjuntos en P0?
**RECOMENDACIÓN:** no. El compositor no muestra clip ni texto de «próximamente».
**IMPACTO SI SE ELIGE LO CONTRARIO:** añade almacenamiento privado, escaneo, límites y un vector de abuso antes de que exista el soporte básico.
**¿BLOQUEA P0?:** no.

## OD-S4
**ID:** OD-S4
**PREGUNTA:** ¿Se puede reabrir un ticket cerrado?
**RECOMENDACIÓN:** no en P0; se abre una solicitud nueva. Si entra después, con ventana definida (por ejemplo 14 días).
**IMPACTO SI SE ELIGE LO CONTRARIO:** `cerrado` deja de ser terminal y aparecen dos caminos para el mismo caso: reabrir o duplicar.
**¿BLOQUEA P0?:** no.

## OD-S8
**ID:** OD-S8
**PREGUNTA:** ¿Se avisa al usuario de un ticket inactivo?
**RECOMENDACIÓN:** no en P0. Si se quiere, es un evento nuevo, no una consecuencia de los 19.
**IMPACTO SI SE ELIGE LO CONTRARIO:** presiona a responder y sugiere una urgencia que el equipo no puede cumplir — exactamente lo que el producto evita al no prometer plazos.
**¿BLOQUEA P0?:** no.

---

# 5 · Por área

| Área | Decisiones que la tocan |
|---|---|
| **Copy** | OD-S1 · OD-S2 · OD-S6 · OD-S8 |
| **Alcance P0** | OD-S3 · OD-S4 · OD-S6 · OD-S7 |
| **Soporte** | OD-S1 · OD-S3 · OD-S4 · OD-S8 |
| **Push** | OD-S7 |
| **Privacidad** | OD-S2 · OD-S3 · OD-S5 · OD-S6 · OD-S7 |
| **Implementación frontend** | OD-S3 · OD-S4 · OD-S5 · OD-S6 · OD-S7 |
| **Implementación backend** | OD-S2 · OD-S3 · OD-S4 · OD-S5 · OD-S6 · OD-S7 · OD-S8 |

**Tres lecturas:**

1. **Push depende de una sola decisión** (OD-S7). Todo lo demás puede construirse sin infraestructura de push.
2. **Backend toca siete de las ocho.** Sólo OD-S1 es puramente operativa: no hay ninguna decisión de producto que solo afecte a la UI.
3. **Sólo dos son P0 de verdad** (OD-S6 y OD-S7), y ambas preguntan lo mismo: *¿entra esto en el primer lanzamiento o no?* Se responden con un sí o un no.

---

# 6 · Lo que NO es una decisión abierta

Para que no se reabra por error:

- Las **3 categorías** de ticket (`cuenta | app | otro` + subtemas) y que seguridad sea urgencia, no categoría.
- Que `spam` **no** sea estado de usuario.
- El conjunto de **19 eventos** y la regla **una acción = una notificación**.
- Que crear un ticket **no** notifique.

Todo eso está cerrado en el documento de aceptación. Si alguna de estas cuatro vuelve a la mesa, es una revisión de producto, no una decisión pendiente.

---

# 7 · Veredicto

`V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_READY`

Ocho decisiones extraídas, ninguna nueva: 3 ahora, 2 antes de Production, 3 para después. Dos bloquean P0 y ambas son de alcance. **Sin implementación, sin frontend, sin backend, sin SQL, sin Supabase, sin deploy.**

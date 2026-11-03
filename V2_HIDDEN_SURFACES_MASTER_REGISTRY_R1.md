# V2 — Registro maestro de superficies ocultas

**Gate:** `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1`
**Fecha:** 2026-10-29
**Método:** reconciliación de código en `v2-integration/approved`, contrato (`models.ts`, `ports.ts`, `capabilities.json`), rutas y auditorías previas. Solo lectura.
**Regla:** ninguna superficie se elimina en este gate. El registro decide estado y siguiente paso, no borra.
**Decisiones de producto (2026-10-29):** OPIN histórico y Esencias tienen las 13 decisiones `OWNER_APPROVED`; ver `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`. Los estados de superficie no cambian: OPIN y Esencias siguen `OCULTO` hasta backend.

---

## 1. Vocabulario de estado

| Estado | Significado | Consecuencia |
|---|---|---|
| `OCULTO` | La superficie existe en código o producto, pero el usuario no la ve o ve un panel honesto de «no disponible». Hay trabajo de producto/backend pendiente. | No se anuncia, no se enlaza, no se promete. |
| `BLOQUEADO` | Hay una dependencia dura que impide avanzar: backend inexistente, autoridad de staff inexistente, legal vacío o certificación fallida. | No se implementa UI nueva hasta cerrar la dependencia. |
| `READY_FOR_REVIEW` | La dependencia dura está resuelta o certificada, y falta una revisión de producto/frontend explícita. | Se puede revisar; no se activa sin aprobación. |
| `OWNER_DECISION` | No hay dependencia técnica que impida decidir; falta que el owner elija si la superficie vuelve, cambia o no vuelve. | Se presenta opción y consecuencia; no se decide unilateralmente. |
| `NO_VUELVE` | La superficie se retiró por decisión de producto o por obsolescencia, y no hay razón para restaurarla. | No se reimplementa. Se conserva el registro histórico. |
| `DESPUÉS` | Es válida, pero no es P0 ni bloquea el lanzamiento. | Se pospone con criterio, sin borrar. |

**Regla de evidencia:** ningún estado se asigna sin una referencia verificable a código, contrato o auditoría. Si la evidencia es insuficiente, el estado es `BLOQUEADO`, no una suposición.

---

## 2. Resumen

| Estado | N.º | Superficies |
|---|---:|---|
| `OCULTO` | 2 | OPIN, Esencias |
| `BLOQUEADO` | 8 | Foto blur/reveal, Soporte interactivo, Cookies/preferencias, Admin/Staff, Reacciones, Cuenta eliminada, Edad/intereses, Legal/ajustes |
| `READY_FOR_REVIEW` | 1 | Presencia / Disponibles ahora |
| `OWNER_DECISION` | 1 | Relaciones |
| `NO_VUELVE` | 1 | `/sistema` |
| `DESPUÉS` | 4 | Novedades, PWA/install, Sesiones, Comentarios recibidos |
| **Total** | **17** | |

Sub-estados dentro de filas compuestas:

- **Admin/Staff:** el panel admin V1 es `NO_VUELVE`; el módulo Staff/Moderación V2 es `BLOQUEADO`.
- **Edad/intereses:** edad es `BLOQUEADO`; intereses es `DESPUÉS`.
- **Legal/ajustes:** legal es `BLOQUEADO`; ajustes es `READY_FOR_REVIEW` en sus 4 secciones vivas.

---

## 3. Registro

### 3.1 OPIN

| Campo | Valor |
|---|---|
| **ID** | `HS-01` |
| **Superficie** | OPIN live + OPIN histórico |
| **Rutas / entrada** | `/opin`, `/opin/new`, `/opin/:id`; tarjeta de `/global`; navegación contextual |
| **Estado visible hoy** | `HiddenSurface`: «OPIN todavía no está abierto.» / «Estamos terminando de prepararlo.» Salidas a Salas y al inicio. Sin formularios. |
| **Estado primario** | `OCULTO` |
| **Estado backend** | 15 operaciones `opin.*` en `ports.ts` y `realtime.opin` en `capabilities.json`; `opin.*` = `AVAILABLE_AFTER_BOUNDED_FIX` con `available=false`; `opin.reply` y `opin.historical` = `NOT_IMPLEMENTED_YET`. Sin moderación, supervisor ni admin. |
| **Evidencia** | `src/routes/_app/opin/index.tsx`, `new.tsx`, `$id.tsx`; `src/contracts/capabilities.json`; `src/contracts/ports.ts`; `src/components/v2/OpinActions.tsx`; `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1.md`; `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md`. |
| **Dependencias** | Corpus congelado y censo; `opin.historical`; `app.getRules`; `safety.report`; notificaciones; moderación con `staff_memberships`; legales y normas; presentación de autor histórico. |
| **Decisiones aprobadas** | `D-OPIN-LEG-01=C`, `02=C`, `03=A`, `04=A+B`, `05=B (30 días, renovable)`, `PII-01=C`, `CUTOFF-01=B`. Ver APPLIED R1. |
| **Siguiente paso** | Preflight backend de solo lectura con censo A/B/C/D. No activar. |
| **No hacer** | No crear composer, no importar, no escribir en Firebase, no anunciar en nav/landing/asistente/`/ahora`. |

### 3.2 Esencias

| Campo | Valor |
|---|---|
| **ID** | `HS-02` |
| **Superficie** | Esencias (feed de vivencias/pensamientos) |
| **Rutas / entrada** | `/esencias`, `/esencias/:id`; sin enlace en navegación |
| **Estado visible hoy** | `HiddenSurface`: «Esencias todavía no está abierta.» Salidas a Personas y al inicio. |
| **Estado primario** | `OCULTO` |
| **Estado backend** | Cero operaciones `essence.*` en `ports.ts` y en `capabilities.json`. `src/proposals/essences.ts` tiene 12 operaciones de presentación; su adaptador de producción siempre devuelve `BACKEND_NOT_READY`. |
| **Evidencia** | `src/routes/_app/esencias/index.tsx`, `$id.tsx`; `src/proposals/essences.ts`; `src/components/v2/Essences.tsx`; `src/contracts/ports.ts`; `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md`; `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md`. |
| **Dependencias** | Contrato `essence.*`; reglas de moderación por intención; notificaciones; ranking; decisión de caducidad. |
| **Decisiones aprobadas** | `D-ES-01=B`, `02=B`, `03=C`, `04=B`, `05=B (P0)`, `06=B`. Ver APPLIED R1. |
| **Siguiente paso** | Diseño backend del contrato. No implementar UI ni activar. |
| **No hacer** | No anunciar como «próximamente», no reutilizar el prototipo como si fuera contrato, no convertirlo en superficie de solicitud. |

### 3.3 Presencia / Disponibles ahora

| Campo | Valor |
|---|---|
| **ID** | `HS-03` |
| **Superficie** | Presencia y panel «Disponibles ahora» |
| **Rutas / entrada** | `/ahora`, panel «Disponibles ahora»; `/personas` |
| **Estado visible hoy** | El bloque «Disponibles ahora» está condicionado a `useCapability('presence.join').allowed`, que es `false`; no se muestra. El resto de `/ahora` funciona sin presencia. |
| **Estado primario** | `READY_FOR_REVIEW` |
| **Estado backend** | QA canónico: `PRESENCE_QA_CERTIFIED = YES` (17/17), `PRESENCE_PASS = YES`, `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW = YES`. En V2, `presence.*` sigue `NOT_IMPLEMENTED_YET` y `allowed=false`. |
| **Evidencia** | `src/routes/_app/ahora.tsx:132,196`; `src/contracts/capabilities.json`; `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1.md`; `V2_P0_CANONICAL_BACKEND_NEW_QA_EXECUTION_AND_CERTIFICATION_R1.md`. |
| **Dependencias** | Revisión de reactivación frontend; decisión de producto sobre recolección de presencia; privacidad; no mostrar estado inventado. |
| **Decisión pendiente** | ¿Se recolecta presencia si no se muestra? ¿Se muestra «Disponibles ahora» con opt-in explícito? |
| **Siguiente paso** | Revisión de producto/frontend con el QA certificado. No activar por inercia. |
| **No hacer** | No mostrar «en línea» inventado; no usar presencia para clasificar participantes ni elegibilidad de greeter. |

### 3.4 Foto: blur / reveal

| Campo | Valor |
|---|---|
| **ID** | `HS-04` |
| **Superficie** | Foto de perfil con difuminado y revelación |
| **Rutas / entrada** | Perfil, tarjetas de persona, chat, OPIN |
| **Estado visible hoy** | No hay flujo de revelación. El contrato solo contempla `PhotoPresentation` `none | blurred`; `photo.*` no está implementado. |
| **Estado primario** | `BLOQUEADO` |
| **Estado backend** | `photo.*` = `NOT_IMPLEMENTED_YET`. QA: `FULL_PHOTO_BLUR_REVEAL_PASS = NO`; `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION = NO`. |
| **Evidencia** | `src/contracts/models.ts:40`; `src/contracts/capabilities.json`; `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1.md`; `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1.md` (copy pendiente). |
| **Dependencias** | Certificación backend; copy aprobado; reglas de consentimiento y reporte de imagen. |
| **Decisión pendiente** | Política de revelación y de reporte de foto. |
| **Siguiente paso** | Esperar certificación. No escribir copy que prometa reveal. |
| **No hacer** | No añadir `kind: 'legacy_archive'` a este flujo: la representación histórica es otra cosa. |

### 3.5 Soporte interactivo

| Campo | Valor |
|---|---|
| **ID** | `HS-05` |
| **Superficie** | Soporte: contacto, tickets, historial |
| **Rutas / entrada** | `/soporte`, `/soporte/nuevo`, `/soporte/:id`; entrada «Ayuda y soporte» en menú de cuenta |
| **Estado visible hoy** | Tres rutas con `HiddenSurface`: «El envío de mensajes de soporte todavía no está habilitado.» Salidas a normas y seguridad. Sin formulario. |
| **Estado primario** | `BLOQUEADO` |
| **Estado backend** | `src/proposals/support.ts` define 6 operaciones propuestas y categorías `cuenta | app | otro`; no hay `support.*` en `ports.ts`. El panel admin V1 no es portable y `staff_memberships` no existe. |
| **Evidencia** | `src/routes/_app/soporte/*`; `src/proposals/support.ts`; `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1.md`; `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md`; `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` (`DG-05`). |
| **Dependencias** | Backend de tickets; `staff_memberships`; política P0 de soporte; canal legal de contacto. |
| **Decisión pendiente** | Niveles de soporte, SLA, categorías definitivas y si hay soporte humano en lanzamiento. |
| **Siguiente paso** | Diseño backend + decisión de política. |
| **No hacer** | No prometer soporte en legales ni en UI mientras no exista canal. |

### 3.6 Novedades

| Campo | Valor |
|---|---|
| **ID** | `HS-06` |
| **Superficie** | Bloque de Novedades / changelog |
| **Rutas / entrada** | Sin ruta propia; el bloque se retiró de la UI |
| **Estado visible hoy** | No existe. La bandeja de notificaciones sí existe, pero no es un changelog. |
| **Estado primario** | `DESPUÉS` |
| **Estado backend** | No requiere backend nuevo para un changelog estático; no hay contenido aprobado. |
| **Evidencia** | `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` (C19). |
| **Dependencias** | Decisión de producto y contenido; no bloquea lanzamiento. |
| **Decisión pendiente** | ¿Vuelve como página, bloque o no vuelve? |
| **Siguiente paso** | Posponer. |
| **No hacer** | No inventar novedades ni anunciar funciones ocultas. |

### 3.7 Cookies / preferencias

| Campo | Valor |
|---|---|
| **ID** | `HS-07` |
| **Superficie** | Banner y panel de cookies/preferencias |
| **Rutas / entrada** | Sin ruta; no hay sección en `/ajustes` |
| **Estado visible hoy** | No existe banner ni panel. `SECTIONS` de ajustes solo tiene `privacidad`, `notificaciones`, `bloqueos`, `apariencia`. |
| **Estado primario** | `BLOQUEADO` |
| **Estado backend** | No hay inventario de cookies ni base legal aprobada. |
| **Evidencia** | `src/routes/_app/ajustes/$section.tsx:14`; `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` (C17); `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md`; `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md`. |
| **Dependencias** | Decisión legal: ¿hay cookies no esenciales? ¿Se requiere consentimiento? Inventario real. |
| **Decisión pendiente** | Owner/legal. |
| **Siguiente paso** | Inventario técnico + decisión legal. No crear banner vacío. |
| **No hacer** | No afirmar «usamos cookies esenciales» sin inventario. |

### 3.8 PWA / install prompt

| Campo | Valor |
|---|---|
| **ID** | `HS-08` |
| **Superficie** | Instalación PWA y prompt de instalación |
| **Rutas / entrada** | Manifest público; sin prompt en UI |
| **Estado visible hoy** | El prompt se retiró. Hay manifest, pero no hay service worker ni flujo de instalación certificado. |
| **Estado primario** | `DESPUÉS` |
| **Estado backend** | No aplica; depende de assets y SW. |
| **Evidencia** | `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` (C18); `public/manifest*` si existe en el build; `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md`. |
| **Dependencias** | Service worker, estrategia de caché, actualización, pruebas de instalación. |
| **Decisión pendiente** | ¿PWA en lanzamiento o después? |
| **Siguiente paso** | Posponer; no bloquear P0. |
| **No hacer** | No prometer instalación en landing. |

### 3.9 Admin / Staff

| Campo | Valor |
|---|---|
| **ID** | `HS-09` |
| **Superficie** | Panel admin V1 y módulo Staff/Moderación V2 |
| **Rutas / entrada** | `/admin` (retirada); sin rutas V2 de staff |
| **Estado visible hoy** | No hay panel. `adminPrototype` = `NOT_NEEDED_V2`. |
| **Estado primario** | `BLOQUEADO` |
| **Sub-estado** | El panel admin V1 es `NO_VUELVE`: no es portable. El módulo Staff/Moderación V2 es `BLOQUEADO`. |
| **Estado backend** | `staff_memberships` es la autoridad canónica y **no existe** en la base. Sin ella no hay moderación, supervisor, soporte ni sanciones. |
| **Evidencia** | `V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_R1.md`; `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md`; `src/contracts/capabilities.json` (`adminPrototype`); `src/contracts/ports.ts` (sin `admin.*`). |
| **Dependencias** | `staff_memberships`; 62 requisitos P0 de política; roles y auditoría; separación de funciones. |
| **Decisión pendiente** | Modelo de roles, quién es staff en lanzamiento, y si se usa un canal externo temporal. |
| **Siguiente paso** | Diseño de autoridad de staff. No portar V1. |
| **No hacer** | No crear un panel nuevo sin `staff_memberships`; no dar permisos por email hardcodeado. |

### 3.10 `/sistema`

| Campo | Valor |
|---|---|
| **ID** | `HS-10` |
| **Superficie** | Galería interna `/sistema` de V1 |
| **Rutas / entrada** | `/sistema` (retirada) |
| **Estado visible hoy** | No existe. |
| **Estado primario** | `NO_VUELVE` |
| **Estado backend** | No aplica. |
| **Evidencia** | `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` (C21); `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1.md` (F21). |
| **Dependencias** | Ninguna. |
| **Decisión pendiente** | Ninguna: es una herramienta interna sin valor de producto V2. |
| **Siguiente paso** | Ninguno. Se conserva el registro. |
| **No hacer** | No restaurar como si fuera una función de usuario. |

### 3.11 Relaciones

| Campo | Valor |
|---|---|
| **ID** | `HS-11` |
| **Superficie** | Relaciones: seguidos, favoritos, interés mutuo, conexiones |
| **Rutas / entrada** | Antigua pestaña «Relaciones» del perfil; hoy sustituida por «Reacciones» |
| **Estado visible hoy** | No hay pestaña de relaciones. El perfil muestra «Reacciones» deshabilitada; no hay «Relaciones». |
| **Estado primario** | `OWNER_DECISION` |
| **Estado backend** | No hay operaciones `follow.*`, `relation.*` ni `connection.*` en `ports.ts`. `opin.setFavorite` existe, pero no es una relación social. |
| **Evidencia** | `src/routes/_app/perfil.tsx:23-25`; `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` (C24); `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1.md` (F22); `CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_R1.md`. |
| **Dependencias** | Decisión de producto: ¿vuelven los follows? ¿O el modelo es favoritos + reacciones? |
| **Decisión pendiente** | Owner. |
| **Siguiente paso** | Presentar opciones: (a) no vuelve, (b) vuelve como «Conexiones», (c) se cubre con favoritos. No implementar. |
| **No hacer** | No reintroducir follows por inercia ni crear una pestaña vacía. |

### 3.12 Reacciones

| Campo | Valor |
|---|---|
| **ID** | `HS-12` |
| **Superficie** | Reacciones a OPIN/Esencias y pestaña «Reacciones» del perfil |
| **Rutas / entrada** | `/perfil` pestaña «Reacciones»; acciones en OPIN/Esencias |
| **Estado visible hoy** | Pestaña deshabilitada (`ready: false`). Las acciones de reacción existen en `OpinActions.tsx` pero la capacidad global está apagada. |
| **Estado primario** | `BLOQUEADO` |
| **Estado backend** | `opin.setReaction` = `AVAILABLE_AFTER_BOUNDED_FIX false`; no hay `essence.*`; `reactionSummary` existe en el modelo, pero no hay datos certificados. |
| **Evidencia** | `src/routes/_app/perfil.tsx:25`; `src/components/v2/OpinActions.tsx`; `src/contracts/capabilities.json`; `src/contracts/models.ts` (`reactionSummary`). |
| **Dependencias** | OPIN/Esencias backend; notificaciones `opin_reaction` y `essence_like`; reglas de reacciones. |
| **Decisión pendiente** | ¿La pestaña «Reacciones» muestra reacciones dadas o recibidas? ¿Incluye Esencias? |
| **Siguiente paso** | Backend de OPIN/Esencias. |
| **No hacer** | No activar la pestaña con datos vacíos. |

### 3.13 Cuenta eliminada

| Campo | Valor |
|---|---|
| **ID** | `HS-13` |
| **Superficie** | Eliminación de cuenta y periodo de gracia |
| **Rutas / entrada** | `/perfil` → «Eliminar cuenta» (fila inerte) |
| **Estado visible hoy** | Fila de ajustes con hint «Periodo de gracia y datos», sin acción. No hay ruta ni operación. |
| **Estado primario** | `BLOQUEADO` |
| **Estado backend** | No hay `account.delete` ni `account.*` en `ports.ts`. No hay periodo de gracia implementado. |
| **Evidencia** | `src/routes/_app/perfil.tsx:132`; `src/contracts/ports.ts`; `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` (`DG-01`, `LI-05`); `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md`. |
| **Dependencias** | Decisión legal de retención y borrado; backend de eliminación; qué pasa con OPIN/comentarios/archivo. |
| **Decisión pendiente** | Owner/legal: retención, gracia, anonimización, efecto sobre contenido histórico. |
| **Siguiente paso** | Cerrar decisión legal. No prometer borrado en legales. |
| **No hacer** | No dejar la fila como si funcionara; no implementar un borrado sin política de retención. |

### 3.14 Sesiones

| Campo | Valor |
|---|---|
| **ID** | `HS-14` |
| **Superficie** | Seguridad y verificación: sesiones activas, cierre remoto, verificación |
| **Rutas / entrada** | `/perfil` → «Seguridad y verificación» (fila inerte) |
| **Estado visible hoy** | Fila con hint «Contraseña, sesiones y verificación», sin acción. |
| **Estado primario** | `DESPUÉS` |
| **Estado backend** | No hay `session.*` ni `security.*` en `ports.ts`. |
| **Evidencia** | `src/routes/_app/perfil.tsx:131`; `src/contracts/ports.ts`; `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` (`DG-04`). |
| **Dependencias** | Backend de sesiones; legal. No bloquea el lanzamiento si no se promete. |
| **Decisión pendiente** | ¿Entra en P0 o después? |
| **Siguiente paso** | Posponer; mantener la fila inerte y el copy sin promesas. |
| **No hacer** | No describir gestión de sesiones en legales si no existe. |

### 3.15 Edad / intereses

| Campo | Valor |
|---|---|
| **ID** | `HS-15` |
| **Superficie** | Edad (atestación 18+) e intereses del perfil |
| **Rutas / entrada** | Onboarding; perfil; ajustes |
| **Estado visible hoy** | La edad se pide en onboarding y se acepta la política; no se verifica. `profiles.age` no existe en la base y el feed V1 fallaba por eso. Los intereses no tienen operación V2. |
| **Estado primario** | `BLOQUEADO` |
| **Sub-estado** | Edad `BLOQUEADO`; intereses `DESPUÉS`. |
| **Estado backend** | No hay operación de verificación de edad; `acceptPolicyAge` no está certificado. No hay `interests.*` en `ports.ts`. |
| **Evidencia** | `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` (`LI-01`, `LI-05..LI-08`); `_auditoria_opin_firebase_supabase/VERIFICACIONES_1_7.md`; `src/contracts/ports.ts`. |
| **Dependencias** | Decisión legal: edad atestada vs verificada; retención; intereses como dato. |
| **Decisión pendiente** | Owner/legal. |
| **Siguiente paso** | Cerrar `D-01` legal. No afirmar verificación. |
| **No hacer** | No mostrar «verificado» ni inferir edad; no usar intereses para inferir orientación. |

### 3.16 Comentarios recibidos

| Campo | Valor |
|---|---|
| **ID** | `HS-16` |
| **Superficie** | Pestaña «Comentarios» del perfil (comentarios recibidos) |
| **Rutas / entrada** | `/perfil` pestaña «Comentarios» |
| **Estado visible hoy** | Pestaña deshabilitada (`ready: false`). |
| **Estado primario** | `DESPUÉS` |
| **Estado backend** | Depende de OPIN; no hay operación específica de «comentarios recibidos». |
| **Evidencia** | `src/routes/_app/perfil.tsx:23`; `src/contracts/ports.ts`. |
| **Dependencias** | OPIN backend y notificaciones. |
| **Decisión pendiente** | Solo el alcance de la pestaña. La parte histórica ya está resuelta por `D-OPIN-LEG-03=A`: los posts históricos admiten comentarios nuevos, pero no tienen autor V2 que pueda «recibirlos», así que nunca aparecen como comentarios recibidos de una cuenta. |
| **Siguiente paso** | Después de OPIN. |
| **No hacer** | No activar la pestaña vacía. |

### 3.17 Legal / ajustes

| Campo | Valor |
|---|---|
| **ID** | `HS-17` |
| **Superficie** | Documentos legales y centro de ajustes |
| **Rutas / entrada** | `/legal/*`, `/normas-comunidad`, `/ajustes/:section`, `/perfil` |
| **Estado visible hoy** | Términos, privacidad y normas están vacíos (`StatePanel pending`). Ajustes tiene 4 secciones vivas: privacidad, notificaciones, bloqueos, apariencia. Las filas de seguridad y eliminación están inertes. No hay sección de cookies. |
| **Estado primario** | `BLOQUEADO` |
| **Sub-estado** | Legal `BLOQUEADO`; ajustes `READY_FOR_REVIEW`. |
| **Estado backend** | No hay aceptación de normas en onboarding (solo edad + política). Hay dos ubicaciones de normas en conflicto. 8 decisiones del owner bloquean la redacción; 2 bloquean el switch. |
| **Evidencia** | `src/routes/_app/ajustes/$section.tsx:14,66`; `src/routes/_app/perfil.tsx:131-132`; `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md`; `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md`; `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md`. |
| **Dependencias** | 8 decisiones legales; textos; aceptación de normas; retención; edad; soporte; borrado. |
| **Decisión pendiente** | `D-LEGAL-01..10` (paquete del owner). |
| **Siguiente paso** | Cerrar decisiones y redactar. No publicar legales vacíos ni aceptar normas inexistentes. |
| **No hacer** | No describir OPIN/Esencias mientras estén ocultos (`LX-02`); no afirmar retenciones no decididas. |

---

## 4. Reconciliación con documentos previos

| Superficie | Estado previo documentado | Estado en este registro | Motivo del cambio |
|---|---|---|---|
| OPIN | `HIDDEN + UNLINKED + BACKEND_GATED` | `OCULTO` + spec de producto READY_FOR_BACKEND_PREFLIGHT | Se separa la visibilidad (oculta) del estado de producto (especificado). El backend sigue sin certificar. |
| Esencias | `HIDDEN + UNLINKED`, cero contrato | `OCULTO` + contrato de producto READY_FOR_BACKEND_DESIGN | Se define el producto; el contrato backend sigue en cero. |
| Presencia | `BACKEND_GATED` | `READY_FOR_REVIEW` | El QA canónico certificó 17/17 y declaró `PRESENCE_READY_FOR_FRONTEND_REACTIVATION_REVIEW = YES`. El contrato V2 aún no lo implementa. |
| Admin | «removido / bloqueado» | `BLOQUEADO` con panel V1 `NO_VUELVE` | Se separa el panel V1 (no portable) del módulo Staff V2 (necesario y bloqueado). |
| Relaciones | «pestaña reemplazada» | `OWNER_DECISION` | No hay decisión de producto documentada sobre si vuelve. |
| Reacciones | «pestaña deshabilitada» | `BLOQUEADO` | Depende de OPIN/Esencias, no solo de la UI. |
| Legal/ajustes | «legales vacíos» | `BLOQUEADO` + ajustes `READY_FOR_REVIEW` | Se separa el bloqueo legal del estado de las 4 secciones de ajustes. |

**No se eliminó ninguna superficie.** Las filas `NO_VUELVE` conservan su evidencia y su motivo.

---

## 5. Decisiones que mueven el registro

| Decisión | Mueve | Efecto |
|---|---|---|
| `D-OPIN-LEG-01..05` | OPIN | Permite cerrar el censo y el preflight. |
| `D-ES-01..06` | Esencias | Permite diseñar el contrato. |
| Presencia: recolectar o no | Presencia | Puede pasar de `READY_FOR_REVIEW` a activación o a `NO_VUELVE`. |
| Modelo de staff | Admin/Staff, Soporte, OPIN, Esencias | Desbloquea moderación y supervisor. |
| Relaciones: volver o no | Relaciones | `DESPUÉS`, `NO_VUELVE` o contrato nuevo. |
| Cookies: inventario y base legal | Cookies | `BLOQUEADO` → `DESPUÉS` o implementación. |
| Retención y borrado | Cuenta eliminada, Legal | Desbloquea `account.delete` y legales. |
| Edad atestada vs verificada | Edad, Legal | Define onboarding y copy. |
| PWA y Novedades | Ambas | Pueden quedar en `DESPUÉS` sine die. |

---

## 6. Lo que este registro no hace

- No elimina rutas, componentes ni datos.
- No cambia estados de capacidades ni manifiestos.
- No implementa ninguna superficie.
- No activa OPIN, Esencias, presencia, foto, soporte ni admin.
- No decide por el owner en las filas `OWNER_DECISION`.
- No sustituye el registro maestro de blockers (`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md`); lo complementa desde producto.

**Fin del documento.**

# V2 · PROPUESTA DE MÓDULOS DEL PANEL ADMIN

**Modo:** `AUDIT / PRODUCT_ARCHAEOLOGY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Basado en:** `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md`

> Arquitectura **funcional**, no técnica. No se diseña SQL, no se implementa interfaz, no se crean capacidades nuevas en el contrato. Los nombres de capacidad son **clases provisionales** hasta que Agent 2 fije `staff_memberships`.

---

# 0 · Resumen

| | |
|---|---|
| Módulos propuestos | **13** |
| `P0` | **6** |
| `P1` | **5** |
| `P2` | **2** |
| Capacidades V1 condenadas a no reaparecer | **6** (`DROP_LEGACY`) |
| Decisiones del owner que tocan la propuesta | **10** (`OD-A1`…`OD-A10`) |

**Criterio de P0, aplicado con dureza:** un módulo es P0 sólo si **sin él no se puede operar el producto el día del lanzamiento** sin recurrir a SQL a mano. Todo lo demás es P1 o P2, aunque exista en V1.

---

# 1 · Los 13 módulos

| MÓDULO | PURPOSE | P0/P1/P2 | REQUIRED_CAPABILITY | BACKEND_DEPENDENCY | FRONTEND_DEPENDENCY | OWNER_DECISION |
|---|---|---|---|---|---|---|
| **M-01 Dashboard** | Ver el estado del producto en una pantalla | **P1** | `ADMIN_MAX` | `get_analytics_day` (existe) | Módulo nuevo | — |
| **M-02 Usuarios** | Buscar una persona, ver su estado y suspenderla | **P0** | `MODERATION_ACT` + `IDENTITY_WRITE` | Tablas de perfiles; sanción por RPC (existe) | Módulo nuevo | **OD-A1** (identidad) |
| **M-03 Moderación / reportes** | Atender denuncias y aplicar sanciones | **P0** | `MODERATION_VIEW` + `MODERATION_ACT` | `admin_update_report_status`, `admin_create_moderation_action`, `admin_revoke_moderation_action` (existen) | Módulo nuevo | **OD-A3** (leer el chat de la denuncia) |
| **M-04 Soporte / tickets** | Atender los tickets de la spec de staff | **P0** | `SUPPORT_VIEW` · `SUPPORT_HANDLE` · `SUPPORT_CLOSE` | Grupo `support` **no existe**; 3 operaciones de administración por construir | Consola nueva; nada reutilizable de V1 | — (cerrado en AUTH-1…3) |
| **M-05 Chat / salas** | Borrar un mensaje abusivo de una sala pública | **P0** | `CONTENT_DELETE` | `admin_delete_public_message(s)` (existen) | Módulo mínimo | — |
| **M-06 OPIN** | Moderar publicaciones y comentarios del feed | **P1** | `MODERATION_ACT` | `opinService` es **sólo Firebase** (1662 líneas) | Módulo nuevo | — |
| **M-07 Esencias** | Moderar esencias y respuestas | **P2** | `MODERATION_ACT` | Esencias viven en `src/proposals/`, fuera del contrato canónico | — | — |
| **M-08 Fotos / privacidad** | Revisar denuncias de foto y contenido revelado | **P1** | `MODERATION_VIEW` + `CONTENT_DELETE` | Operaciones de foto por certificar | Módulo nuevo | — |
| **M-09 Notificaciones** | Enviar un aviso a una audiencia | **P1** | `NOTIFY_BROADCAST` | `admin_broadcast_system_notification` (existe) | Módulo nuevo | **OD-A4**-adyacente: el copy masivo debe respetar la taxonomía de 19 eventos |
| **M-10 Publicidad / eventos** | Gestionar anuncios y eventos | **P2** | `CONFIG_WRITE` | `featuredAdsService`, `eventosService` con rama Supabase | Módulo nuevo | **OD-A7** |
| **M-11 Configuración de producto** | Límites, textos y flags de producto | **P1** | `CONFIG_WRITE` | No existe fuente de configuración | Módulo nuevo | — |
| **M-12 Seguridad / auditoría** | Ver quién hizo qué y cuándo | **P0** | `AUDIT_VIEW` | `ticket_logs`, `moderation_actions`, `audit_events` | Lista de solo lectura | — |
| **M-13 Staff / permisos** | Conceder y revocar membresías | **P0** | `ADMIN_MAX` | **`staff_memberships` no existe** — Agent 2 | Módulo mínimo | **OD-A10** |

---

# 2 · Por qué estos 6 son P0

| Módulo | Sin él, en el día uno… |
|---|---|
| **M-02 Usuarios** | no se puede suspender a nadie que esté acosando |
| **M-03 Moderación** | las denuncias se acumulan sin respuesta; es el incumplimiento más visible |
| **M-04 Soporte** | el producto acaba de especificar tickets y no habría quién los atienda |
| **M-05 Chat** | un mensaje abusivo en una sala pública no se puede quitar |
| **M-12 Auditoría** | nadie puede demostrar qué se hizo; sin esto, M-02 y M-03 son actos sin testigo |
| **M-13 Staff** | sin membresías no hay autoridad legítima: el panel no podría ni abrirse con el modelo de AUTH-1…3 |

**M-13 es el bloqueante raíz:** los otros cinco P0 dependen de que exista una autoridad. Y `staff_memberships` **no existe todavía**.

---

# 3 · Por qué estos NO son P0

| Módulo | Motivo |
|---|---|
| **M-01 Dashboard** | Se opera con consultas puntuales. Bonito, no necesario. |
| **M-06 OPIN** | El feed puede moderarse desde M-03 mientras el volumen sea bajo. |
| **M-08 Fotos** | Depende de operaciones de foto aún sin certificar. |
| **M-09 Notificaciones** | Un broadcast mal enviado es peor que ninguno. Necesita la taxonomía cerrada. |
| **M-11 Configuración** | Los valores pueden vivir en el despliegue hasta que duelan. |
| **M-07 Esencias** | Fuera del contrato canónico; P2 por definición. |
| **M-10 Publicidad/eventos** | No hay producto publicitario aprobado. |

---

# 4 · Qué NO debe hacer el panel V2

Seis cosas que V1 hace y que la propuesta excluye por decisión, no por falta de tiempo:

1. **No cambia roles.** La autoridad es una membresía, no un campo (L-01).
2. **No actualiza usuarios en lote** con campos arbitrarios (L-02).
3. **No borra por patrones hardcodeados** (L-03).
4. **No publica como si fuera la comunidad** (L-04, S-07, **OD-A2**).
5. **No cambia el email de login** sin tocar Auth (S-04, **OD-A1**).
6. **No exporta datos de usuarios a CSV** en P0 (**OD-A9**).

---

# 5 · Autoridad: clases de capacidad

Nombres **provisionales**; Agent 2 los fija al modelar `staff_memberships`.

| Clase | Alcance | Quién debería tenerla |
|---|---|---|
| `ADMIN_MAX` | Todo, incluida la concesión de membresías | Sólo la máxima autoridad (AUTH-2) |
| `MODERATION_VIEW` | Ver reportes y sanciones | Moderación y admin |
| `MODERATION_ACT` | Sancionar, revocar, cambiar estado de reporte | Moderación y admin |
| `CONTENT_DELETE` | Borrar contenido público | Moderación y admin |
| `SUPPORT_VIEW` / `SUPPORT_HANDLE` / `SUPPORT_CLOSE` | Ya cerradas | Sólo soporte, aislado (AUTH-3) |
| `IDENTITY_WRITE` | Cambiar username/email de un usuario | Sólo admin, con auditoría |
| `NOTIFY_BROADCAST` | Enviar a una audiencia | Sólo admin |
| `CONFIG_WRITE` | Cambiar configuración de producto | Sólo admin |
| `AUDIT_VIEW` | Leer el rastro de acciones | Admin; moderación en lectura propia |

**Regla que no se negocia:** `SUPPORT_*` **no** incluye ninguna de las demás (AUTH-3). Un miembro de soporte no ve sanciones, no borra contenido público y no lee conversaciones privadas.

---

# 6 · Dependencias y orden

```
staff_memberships (Agent 2)
        │
        ├─► M-13 Staff/permisos  ──┐
        │                          │
        └─► capacidades ───────────┼─► M-02 Usuarios ──► M-12 Auditoría
                                   ├─► M-03 Moderación
                                   ├─► M-04 Soporte
                                   └─► M-05 Chat
```

**Nada del panel V2 puede empezar antes de `staff_memberships`.** No porque falte UI, sino porque sin autoridad no hay a quién autorizar: cada módulo necesita saber quién puede entrar, y hoy la única respuesta disponible es `is_admin_user()`, que AUTH-3 excluye como autoridad final.

Ese es el hallazgo que ordena todo el resto: **el panel no es un proyecto de frontend, es un proyecto de autoridad.**

---

# 7 · Consecuencia contractual

`capabilities.json:1119-1129` marca `adminPrototype` como `NOT_NEEDED_V2` con `phase: "Outside current MVP"`.

Esta propuesta **contradice esa entrada para el subconjunto P0**: seis módulos que sí son necesarios para lanzar. No la modifico — no se tocan contratos en esta tarea. Queda registrado como **solicitud de enmienda** que la ingeniería tendrá que resolver antes de que Agent 1 pueda construir nada del panel.

Si la enmienda no se hace, el panel V2 no puede existir aunque se implemente: `gatePorts` respondería `BACKEND_NOT_READY` a todas sus operaciones, por diseño.

---

# 8 · Veredicto

`V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_READY`

13 módulos, 6 en P0, 9 clases de capacidad, una ruta de dependencias que empieza en `staff_memberships` y seis cosas que el panel no debe volver a hacer. Sin diseñar SQL, sin implementar interfaz y sin crear capacidades en el contrato.

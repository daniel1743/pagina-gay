# V2 · DECISIONES DEL OWNER — RESUELTAS (PANEL ADMIN)

**Modo:** `PRODUCT_DECISION / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Cierra:** `V2_ADMIN_PANEL_OWNER_DECISION_PACKAGE_R1.md`
**Abre:** `V2_ADMIN_PANEL_P0_REQUIREMENTS_R1.md`

> Registro de lo que el owner ha decidido. No se implementa nada: ni frontend, ni backend, ni SQL, ni Supabase, ni Production. `capabilities.json` sigue sin modificar.

---

# 0 · Resumen

| | |
|---|---|
| Decisiones planteadas | **10** |
| Decisiones resueltas | **10** |
| `OWNER_DECISIONS_REQUIRED` restantes | **0** |
| Áreas del Admin P0 | **6** (las fijadas por el owner) |
| Decisiones anteriores reabiertas | **0** |
| Registro | `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED` |

**Lectura en una línea:** hay panel, pero mínimo y acotado; se retira la autoridad vieja **después** de que la nueva esté verificada, nunca antes; y ninguna de las facultades peligrosas de V1 —identidad, exportación, IA externa, publicidad, publicación anónima— entra en P0.

---

# 1 · Las diez resoluciones

| ID | RESOLUCIÓN | Efecto | Doc |
|---|---|---|---|
| `D-01` | `YES_P0_MINIMAL_ADMIN` | Hay Admin V2 mínimo antes de lanzar. No mega-panel, no migración 1:1 | §3 |
| `D-02` | `YES_REPORT_SCOPED_CONTEXT_ONLY` | Contexto asociado a una denuncia, mínimo necesario. Sin acceso general ni navegación libre | `P0 §RM` |
| `D-03` | `NO_ANONYMOUS_STAFF_POSTING` | Sin publicación anónima del staff. Foro fuera de P0; si vuelve, voz institucional identificada | `P0 §RM`, §4 |
| `D-04` | `NO_IDENTITY_EDIT_P0` | Sin cambios de email/Auth/identidad en P0. Recuperación excepcional = capability futura auditada | `P0 §US` |
| `D-05` | `NO_EXTERNAL_PROVIDER_P0` | Sin proveedor externo administrativo en P0 | `P0 §RM` |
| `D-06` | `NO_IDENTIFIABLE_EXPORT_P0` | Sin exportaciones identificables. Vistas internas y métricas agregadas | `P0 §AD` |
| `D-07` | `DROP_OR_DEFER_OBSERVATION_TOOLS` | Historial de sala, asistente y ranking fuera de P0. Feature pulse pierde razón de ser por BAÚL | `P0 §AD` |
| `D-08` | `NO_ADVERTISING_ADMIN_P0` | Publicidad y destacados fuera del P0. Si vuelven, producto/módulo nuevo | `P0 §OM` |
| `D-09` | `SERVER_LIMITS_FIRST` | Sin editor de límites. Primero enforcement en servidor y contador no reseteable | `P0 §OM` |
| `D-10` | `RETIRE_LEGACY_AUTHORITY_AFTER_NEW_AUTH_VERIFIED` | Retirada **después** de construir, vincular y verificar el nuevo acceso, con recovery comprobado | `P0 §ST` |

---

# 2 · Lo que queda vinculado

## D-01 · Panel mínimo

Se construye un Admin V2 mínimo antes del lanzamiento, con las seis áreas de §3. Se descarta explícitamente la migración 1:1 de V1 y el mega-panel. **Consecuencia:** todo lo que no esté en esos seis ámbitos queda fuera del P0 por decisión, no por falta de tiempo.

## D-02 · Contexto acotado a la denuncia

La moderación puede consultar **exclusivamente** el contenido y el contexto necesario asociados a una denuncia concreta. Requisitos vinculantes:

- acceso **report-scoped**, no por persona ni por sala;
- **mínimo contexto necesario**, no el hilo completo por defecto;
- **capability explícita** — no se hereda de ser admin;
- **auditoría de acceso**, no sólo de la sanción;
- **prohibida la navegación libre** de conversaciones privadas.

## D-03 · Sin anonimato del staff

El staff no publica fingiendo ser un usuario anónimo. **Consecuencia:** se descarta `C-31`, `C-32`, `C-35` y `C-36`. El foro queda fuera de P0. Si el foro vuelve, la voz institucional debe estar **identificada como Chactivo / Moderación / Equipo**, nunca como anónimo.

## D-04 · Sin edición de identidad

El staff no cambia email, Auth ni identidad del usuario en P0. **Consecuencia:** se descartan `C-16` y `C-17`, y con ellos la divergencia de `S-04` deja de poder reproducirse desde el panel. Una recuperación excepcional de cuenta será, en el futuro, capability **separada, auditada y con verificación**.

## D-05 · Sin proveedor externo

No se integra ningún proveedor externo administrativo en P0. **Consecuencia:** se descarta `C-45` y con ello el flujo de `S-10` —el contenido de las personas deja de salir a un tercero. Reevaluable sólo si una capacidad futura demuestra necesidad real y supera revisión de privacidad y seguridad.

## D-06 · Sin exportación identificable

No hay exportaciones administrativas de datos identificables en P0. **Consecuencia:** se descarta `C-09`. Se prefieren vistas internas y métricas agregadas (`C-42`, que ya existe). Una exportación identificable futura exigirá capability propia, motivo obligatorio, registro y política de retención.

## D-07 · Herramientas de observación

Fuera de P0 el historial administrativo de sala legacy (`C-43`), el asistente administrativo (`C-44`) y el ranking legacy (`C-29`). **Además:** `feature pulse` (`C-08`) pierde su razón de ser donde depende de BAÚL, que está fuera de V2 — se confirma el `DROP` que el paquete R1 ya había señalado.

## D-08 · Sin publicidad

Publicidad y canales destacados no forman parte del Admin P0. **Consecuencia:** se descartan `C-26`, `C-27` y `C-28`. Si vuelven publicidad o eventos, será **producto o módulo nuevo**, no migración del sistema V1.

## D-09 · Límites primero en servidor

No se construye editor administrativo de límites. El orden vinculante es: (1) enforcement real en servidor; (2) almacenamiento y contador **no reseteables mediante `localStorage`**; (3) límites documentados. El panel de configuración de límites es P1, y no se abre antes de (1).

## D-10 · Retirada ordenada de la autoridad vieja

La autoridad legacy por email/Firebase se retira. **Orden obligatorio, sin excepciones:**

1. construir `staff_memberships`;
2. vincular la máxima autoridad a identidad Auth con UUID inmutable;
3. verificar login, acceso y capabilities del nuevo Admin;
4. **verificar recovery / break-glass apropiado**;
5. sólo entonces retirar la autoridad Firebase/email legacy.

**Nunca retirar primero la autoridad vieja.** El paso 4 es nuevo respecto al paquete R1 y es el que evita el escenario en que se cierra la puerta vieja sin haber abierto la nueva.

---

# 3 · P0 ADMIN CERRADO

Las seis áreas, en el orden fijado por el owner:

| # | Área | Qué contiene | Fuente |
|---|---|---|---|
| 1 | **Staff / permisos** | Membresías: ver, conceder, revocar; autoridad canónica | `AUTH-1`, `AUTH-2`, `AUTH-3`, `D-10` |
| 2 | **Usuarios / sanciones** | Buscar, ver estado, sancionar, revocar | `D-01`, `D-02`, `D-04` |
| 3 | **Reportes / moderación** | Cola, estado de la denuncia, contexto acotado, sanción | `D-01`, `D-02`, `D-03`, `D-05` |
| 4 | **Soporte / tickets** | Cola, hilo, responder, asignar, nota interna, resolver, cerrar | Spec de staff cerrada (`STAFF_AUTHORITY_DECISIONS_CLOSED`) |
| 5 | **Seguridad / auditoría** | Rastro de acciones y de lecturas de contexto; sólo lectura | `D-06`, spec §10 |
| 6 | **Operación mínima estrictamente necesaria** | Ver §5 | `D-01`, `D-08`, `D-09` |

**Excluido del P0 por decisión expresa del owner**, y así queda registrado como «no debe existir» y no como «pendiente»:

dashboard decorativo · bots · usuarios falsos · IA administrativa · feature pulse · historial legacy indiscriminado · publicidad · exportaciones identificables · editor de límites · foro admin legacy · cambios administrativos de Auth/email.

---

# 4 · Lo que las respuestas añaden al paquete R1

Cuatro requisitos que no estaban escritos y ahora sí:

| # | Nuevo | De dónde sale |
|---|---|---|
| 1 | **Recovery / break-glass verificado antes del corte** | `D-10`, paso 4. Debe existir para la máxima autoridad, y **no puede reintroducir la autoridad por email**, o `D-10` se deshace a sí misma. |
| 2 | **Identidad institucional del foro**, si vuelve | `D-03`: mensaje identificado como Chactivo / Moderación / Equipo |
| 3 | **Recuperación excepcional de cuenta** como capability separada, auditada y con verificación | `D-04` |
| 4 | **Límites documentados** además de aplicados en servidor | `D-09`, paso 3 |

Y dos cambios de clasificación:

- **`C-08` feature pulse → `DROP` definitivo.** Ya lo proponía el paquete R1; el owner lo cierra citando su dependencia de BAÚL.
- **`C-46` eventos → producto/módulo nuevo si vuelve**, no migración de V1 (`D-08`).

---

# 5 · Una ambigüedad registrada, y cómo se resolvió

**Hecho:** la sexta área se llama «Operación mínima estrictamente necesaria» y no enumera contenido; el paquete R1 tenía un módulo **Chat** (retirar un mensaje público denunciado, `admin_delete_public_message`, RPC ya existente) que **no aparece nombrado** en la lista de seis áreas del owner.

**Cómo se resuelve aquí:** se interpreta que retirar el contenido denunciado cae dentro de «operación mínima estrictamente necesaria», porque sin ella la moderación puede sancionar a una persona pero no puede quitar el mensaje abusivo que sigue visible. Queda registrado en `P0_REQUIREMENTS` como `OM-01` con su trazabilidad y marcado como **interpretación**, no como decisión cerrada.

**Cómo se corrige si la lectura es otra:** basta con retirar `OM-01` del P0. No arrastra nada más: la sanción sigue existiendo en Usuarios y Reportes, y la retirada de contenido pasaría a P1 junto con el resto de acciones sobre salas.

**Actualización (2026-10-28):** el owner confirmó la lectura — `OM-01 = P0`, dentro de «Operación mínima estrictamente necesaria» y **sin módulo Chat independiente** (`V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md` §1). La ambigüedad queda cerrada.

---

# 6 · Enmienda de contrato registrada

`v2-integration/approved/src/contracts/capabilities.json:1119-1129` declara `adminPrototype` como `NOT_NEEDED_V2` con `phase: "Outside current MVP"`.

Con `D-01 = YES_P0_MINIMAL_ADMIN` esa entrada queda **`SUPERSEDED`** por un Admin V2 P0 acotado. Lo que debe cumplir la enmienda cuando se redacte:

1. **`adminPrototype` no se reescribe**: se marca superado. Borrarlo borraría el registro de lo que V1 fue.
2. **Grupo nuevo por facultad, no por pantalla**, alineado con las seis áreas.
3. **Quién y qué, separados**: la operación y la capacidad que la autoriza son ejes distintos, o el aislamiento de soporte (`AUTH-3`) no se puede expresar.
4. **Nada se declara disponible por existir**: fail-closed por operación, con certificación y evidencia.
5. **Certificación por área**, no del grupo entero.

**NO se modifica `capabilities.json` en esta tarea.** La enmienda queda registrada como necesaria y pendiente.

---

# 7 · Veredicto

`V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED`

10 de 10 decisiones resueltas, 0 pendientes, 0 decisiones anteriores reabiertas. P0 cerrado en seis áreas con exclusiones explícitas. Una ambigüedad registrada, resuelta por interpretación declarada y después **confirmada por el owner** (§5). Enmienda de contrato registrada, no ejecutada.

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada eliminado.

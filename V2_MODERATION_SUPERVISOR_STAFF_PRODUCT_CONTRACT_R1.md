# V2 · CONTRATO DE PRODUCTO — MODERACIÓN, SUPERVISOR Y STAFF

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1`
**Modo:** `PRODUCT / UX / MODERATION / DECISION_SUPPORT / DESIGN_ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`
**Rama:** `integrar-cambios`
**Base vigente:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md` · `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md` · `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md`
**Autoridad previa:** `AUTH-1`, `AUTH-2`, `AUTH-3` · `D-01…D-10` · `ST-01…ST-12` · `US-*`, `RM-*`, `TK-*`, `AD-*`, `OM-*`, `X-*`
**Estado de las decisiones:** `D-MOD-01`…`D-MOD-07` = **`OWNER_APPROVED`**, 0 `PENDING` — registro en `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md`
**Handoff de backend vigente:** `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md`

> **No se reabre ninguna decisión cerrada.** Este documento define producto y permisos conceptuales. **No hay SQL, ni DDL, ni RLS, ni endpoints, ni mutación de backend, ni Production, ni deploy, ni activación de OPIN/Esencias.**
>
> `staff_memberships` **sigue sin existir físicamente**. Este contrato fija qué debe significar; no finge el sustrato.

---

# 0 · Resumen

| | |
|---|---|
| Roles de staff definidos | **5** (`owner`, `admin`, `supervisor`, `moderator`, `support`) |
| Estados de caso | **6** (`received`, `triaged`, `in_review`, `actioned`, `appealed`, `closed`) |
| Acciones de moderación | **14** con semántica separada |
| Superficies cubiertas | OPIN live, OPIN histórico, comentarios, replies, Esencias, perfiles y reportes de seguridad |
| Decisiones owner | **7 `OWNER_APPROVED`**, **0 `PENDING`** (`D-MOD-01`…`D-MOD-07`) |
| Handoff de backend vigente | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md` |
| Implementable hoy | **0** — bloqueante raíz: `staff_memberships` |
| Veredicto | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_READY` |

**Lectura en una línea:** el staff no es un rol en un campo de perfil; es una membresía con ámbito. La moderación no mezcla contenido con cuenta, el histórico no se borra, la IA no sanciona, y toda decisión sensible tiene caso, motivo, actor, antes/después y apelación humana.

---

# 1 · Alcance y reglas de autoridad

## 1.1 Lo que este contrato sí define

1. Qué puede ver, moderar, ocultar, restaurar, escalar y qué no puede hacer cada rol.
2. El flujo `REPORT → TRIAGE → REVIEW → ACTION → APPEAL → CLOSED`.
3. La semántica de `ALLOW`, `HIDE`, `REMOVE`, `REDIRECT`, `RESTRICT`, `ESCALATE`, `BLOCK`, `RESTORE` y las acciones que no deben confundirse con ellas.
4. Qué significa **Supervisor** y dónde termina la automatización.
5. Cómo se modera el archivo histórico sin mutarlo.
6. Apelaciones, notificaciones y auditoría a nivel de producto.
7. Las decisiones que el owner todavía debe tomar.

## 1.2 Lo que este contrato no hace

- No modela tablas, columnas, RLS, RPC ni capabilities.
- No implementa ni activa OPIN/Esencias.
- No define retención legal definitiva, reporte a autoridades ni borrado de cuenta.
- No reabre `AUTH-1/2/3` ni las 10 decisiones del panel admin.
- No convierte a la IA en autoridad.

## 1.3 Reglas de autoridad que heredan sin cambios

| Regla | Fuente | Consecuencia en este contrato |
|---|---|---|
| `staff_memberships` es la autoridad canónica; `profiles.role` es legado/transición | `AUTH-1` | Un `role='admin'` sin membresía no abre nada |
| Sólo la máxima autoridad concede y revoca; nadie se concede a sí mismo; todo auditado | `AUTH-2`, `ST-03`, `ST-04`, `ST-07`, `D-MOD-01=B` | La concesión es una operación de autoridad, no de moderación. `owner` gestiona `owner`/`admin`; `admin` gestiona `supervisor`/`moderator`/`support` |
| Soporte no arrastra moderación, rewards ni eventos | `AUTH-3` | `SUPPORT_*` no concede ninguna operación de este contrato |
| Sin membresía vigente no hay capacidad; sin rol por defecto | `ST-09`, `X-01` | Fail-closed por operación |
| Contexto sólo desde una denuncia concreta; mínimo necesario; caduca al cerrar | `D-02`, `RM-03`…`RM-12` | El moderador no navega personas ni conversaciones |
| La IA administrativa y la moderación automática están fuera del P0 | `D-05`, `D-07`, P0 §2.2 | Clasificar y recomendar no es decidir |
| Break-glass sólo de la máxima autoridad, auditado y excepcional | `ST-10`…`ST-12` | No es un atajo de moderación |

**No se inventa un rol por encima de `owner`.** `admin` no es idéntico a `owner`: no gestiona membresías `owner`/`admin`, no ve el original histórico, no libera `legal_hold` y no usa break-glass (`D-MOD-01=B`, `D-MOD-07=A`).

---

# 2 · Principios de diseño

1. **Membresía, no insignia.** El rol es un paquete de capacidades resuelto en servidor; el cliente nunca calcula permisos.
2. **Mínimo privilegio.** Cada rol recibe lo que su función exige y nada más. La comodidad no amplía un rol.
3. **Contenido y cuenta son ejes distintos.** Ocultar un post no sanciona a su autor; sancionar a una cuenta no borra su contenido.
4. **Nada de shadow bans.** Toda acción de visibilidad o de cuenta se comunica a quien tenga cuenta, salvo que la ley o una investigación lo impidan.
5. **El histórico se conserva.** Se puede ocultar de la vista pública; no se borra ni se reescribe.
6. **La IA no sanciona.** Clasifica y recomienda. La decisión es humana.
7. **Sin caso no hay acción.** Toda acción tiene caso, motivo, actor y rastro antes/después.
8. **Conflicto de interés = recusación.** Nadie modera un caso del que es reportero, denunciado, autor o participante.
9. **Una acción, una notificación.** No se notifica dos veces el mismo hecho.
10. **Fail-closed.** Sin capacidad, sin membresía, sin clasificador o sin certeza suficiente, no se publica ni se sanciona: se retiene para revisión humana.

---

# 3 · Modelo de staff

## 3.1 Roles

| Rol | Propósito | Autoridad |
|---|---|---|
| `owner` | Autoridad máxima no delegable | Gestiona membresías `owner`/`admin`, gobierna apelaciones finales, break-glass, legal hold, original histórico |
| `admin` | Administración operativa | Moderación completa, auditoría operativa y gestión de `supervisor`/`moderator`/`support`; **no** gestiona `owner`/`admin` |
| `supervisor` | Moderación senior | Casos escalados, apelaciones, restauración, `suspend` ≤30 días y `ban` permanente |
| `moderator` | Moderación de primera línea | Cola, revisión, ocultar/eliminar contenido, `restrict` ≤7 días |
| `support` | Soporte de tickets | Sólo cola e hilo de soporte; cero moderación |

**Composición:** una persona puede tener más de una membresía (`ST-06`). Las capacidades se suman, pero cada operación exige la capacidad concreta. Tener `support` no añade moderación; tener `moderator` no añade soporte.

**`Supervisor` es un rol humano.** No es el clasificador, ni el recomendador, ni un alias de `admin`. Los componentes automáticos se llaman **Clasificador** y **Recomendador** (§7).

## 3.2 `owner`

| Dimensión | Regla |
|---|---|
| **Qué puede ver** | Toda la cola y todos los casos de moderación; toda la auditoría; directorio de staff; original histórico (sólo él, con motivo y auditoría). No ve chats privados. No ve tickets de soporte salvo que tenga membresía `support`. |
| **Qué puede moderar** | Todo el contenido live y los overlays del histórico; todas las sanciones de cuenta, incluidas las permanentes. |
| **Qué puede ocultar** | Cualquier contenido; cualquier overlay histórico. |
| **Qué puede restaurar** | Cualquier acción reversible; cualquier sanción; cualquier overlay. |
| **Qué puede escalar** | Es la última instancia. Puede delegar la moderación, pero **no** delega la concesión de `owner`/`admin`; la de `supervisor`/`moderator`/`support` está delegada en `admin` (`D-MOD-01=B`). |
| **Qué NO puede hacer** | Concederse o revocarse a sí mismo (`ST-04`); editar email/Auth/identidad (`D-04`); exportar datos identificables (`D-06`); leer chats privados; publicar como anónimo (`D-03`); borrar el archivo histórico; usar IA para sancionar; operar sin rastro. |
| **Break-glass** | Sólo `owner`, excepcional, auditado, revocable y documentado (`ST-10`…`ST-12`). |

## 3.3 `admin`

| Dimensión | Regla |
|---|---|
| **Qué puede ver** | Cola, casos, contexto mínimo, auditoría operativa y estado de sanciones. Directorio de staff acotado a `supervisor`/`moderator`/`support`: no ve membresías `owner`/`admin`. No ve chats privados. No ve tickets salvo membresía `support`. |
| **Qué puede moderar** | Todo el contenido live y comentarios/replies; overlays históricos; sanciones temporales y permanentes sin límite de duración (`D-MOD-02=B`). |
| **Qué puede ocultar** | Cualquier contenido live; overlays históricos. |
| **Qué puede restaurar** | Contenido, cuentas y overlays. |
| **Qué puede escalar** | A `owner`; puede recibir escalados de `supervisor` y `moderator`. |
| **Qué NO puede hacer** | Conceder/revocar membresías `owner`/`admin`; break-glass; liberar un legal hold; ver el original histórico; soporte; chats privados; identidad; exportación; moderar su propio caso. |

## 3.4 `supervisor`

| Dimensión | Regla |
|---|---|
| **Qué puede ver** | Cola, casos, contexto mínimo y auditoría de moderación. No ve el directorio de staff, ni soporte, ni chats privados, ni el original histórico. |
| **Qué puede moderar** | Todo el contenido live; comentarios/replies; overlays históricos. `suspend` ≤30 días y `ban` permanente (`D-MOD-02=B`). |
| **Qué puede ocultar** | Contenido live; overlays históricos. |
| **Qué puede restaurar** | Contenido, cuentas y overlays; revocar sanciones temporales. |
| **Qué puede escalar** | A `admin`/`owner`. Es el destino natural del escalado de `moderator`. |
| **Qué NO puede hacer** | Gestionar staff; soporte; break-glass; liberar legal hold; leer el original histórico; chats privados; identidad; exportación; resolver una apelación de su propia decisión. |

## 3.5 `moderator`

| Dimensión | Regla |
|---|---|
| **Qué puede ver** | Cola y casos asignados; contexto mínimo autorizado; su propio historial de acciones. No ve auditoría global, directorio, soporte ni chats privados. |
| **Qué puede moderar** | Contenido live: `HIDE`, `REMOVE`, `CLOSE_DISCUSSION`. Cuentas: `RESTRICT` hasta 7 días como máximo aprobado (`D-MOD-02=B`). No puede `SUSPEND` ni `BAN`. |
| **Qué puede ocultar** | Contenido live y comentarios/replies. Puede aplicar `ARCHIVAL_HIDE` y cierre de discusión sobre histórico; **no** puede restaurarlos. |
| **Qué puede restaurar** | Nada. La restauración es de `supervisor` o superior. |
| **Qué puede escalar** | A `supervisor`/`admin`/`owner` con motivo. |
| **Qué NO puede hacer** | Restaurar; resolver apelaciones; sanciones permanentes; restaurar overlays históricos; staff; soporte; legal hold; original histórico; chats privados; identidad; exportación; moderar su propio caso o un caso donde participó. |

## 3.6 `support`

| Dimensión | Regla |
|---|---|
| **Qué puede ver** | Cola de soporte, hilo del ticket y notas internas (`SUPPORT_VIEW`). No ve denuncias, sanciones, contenido público moderado, auditoría de moderación ni chats privados. |
| **Qué puede moderar** | Nada. Soporte no es un canal de denuncia (`TK-06`). |
| **Qué puede ocultar** | Nada. |
| **Qué puede restaurar** | Nada. |
| **Qué puede escalar** | Sólo dentro de soporte: prioridad, asignación y nota interna. **No** crea denuncias, no deriva automáticamente y no escala a moderación. |
| **Qué NO puede hacer** | Todo lo de moderación; buscar personas; ver sanciones; leer contexto de denuncias; gestionar staff; break-glass; exportar; cambiar identidad. |

## 3.7 Matriz de permisos conceptuales

`✔` = permitido con la capacidad y el caso; `—` = prohibido; `own` = sólo sus propias acciones. **No quedan celdas `P`.**

| Operación | owner | admin | supervisor | moderator | support |
|---|---|---|---|---|---|
| Ver cola de moderación | ✔ | ✔ | ✔ | ✔ | — |
| Ver caso y contexto mínimo | ✔ | ✔ | ✔ | ✔ | — |
| Abrir/ampliar contexto con motivo | ✔ | ✔ | ✔ | ✔ | — |
| Ocultar contenido live | ✔ | ✔ | ✔ | ✔ | — |
| Eliminar (soft) contenido V2 | ✔ | ✔ | ✔ | ✔ | — |
| Cerrar discusión | ✔ | ✔ | ✔ | ✔ | — |
| Overlay histórico (ocultar/cerrar) | ✔ | ✔ | ✔ | ✔ | — |
| Restaurar overlay histórico | ✔ | ✔ | ✔ | — | — |
| Restringir cuenta ≤7 días | ✔ | ✔ | ✔ | ✔ | — |
| Restringir cuenta 8–30 días | ✔ | ✔ | ✔ | — | — |
| Restringir cuenta >30 días | ✔ | ✔ | — | — | — |
| Suspender cuenta ≤30 días | ✔ | ✔ | ✔ | — | — |
| Suspender cuenta >30 días | ✔ | ✔ | — | — | — |
| Ban permanente | ✔ | ✔ | ✔ | — | — |
| Restaurar contenido/cuenta | ✔ | ✔ | ✔ | — | — |
| Resolver apelación | ✔¹ | ✔¹ | ✔¹ | — | — |
| Escalar caso | ✔ | ✔ | ✔ | ✔ | — |
| Ver auditoría global | ✔ | ✔ | — | — | — |
| Ver auditoría de moderación | ✔ | ✔ | ✔ | own | — |
| Directorio de staff | ✔ | ✔² | — | — | — |
| Conceder/revocar membresía | ✔ (owner, admin) | ✔² (supervisor, moderator, support) | — | — | — |
| Break-glass | ✔ | — | — | — | — |
| Legal hold (aplicar/liberar) | ✔ | — | — | — | — |
| Ver original histórico | ✔³ | — | — | — | — |
| Ver tickets de soporte | sólo con `support` | sólo con `support` | — | — | ✔ |
| Leer chats privados | — | — | — | — | — |
| Cambiar identidad/Auth | — | — | — | — | — |
| Exportar datos identificables | — | — | — | — | — |
| Publicar como anónimo | — | — | — | — | — |

¹ Escalón (`D-MOD-03=B`): `supervisor` revisa a `moderator`; `admin`/`owner` revisan a `supervisor`; `owner` revisa a `admin`; la decisión del `owner` es final y no apelable.
² El `admin` sólo gestiona `supervisor`/`moderator`/`support` y no ve las membresías `owner`/`admin` (`D-MOD-01=B`).
³ Sólo `owner`, con motivo obligatorio y auditoría (`D-MOD-07=A`).

---

# 4 · Cola de moderación

## 4.1 Flujo canónico

```
REPORT → TRIAGE → REVIEW → ACTION → APPEAL → CLOSED
```

| Etapa | Estado del caso | Quién | Qué ocurre | Qué ve el usuario |
|---|---|---|---|---|
| **REPORT** | `received` | Cualquier usuario elegible | Se crea denuncia y recibo; se abre caso o se vincula a uno existente | Recibo; estado `received` |
| **TRIAGE** | `triaged` | `moderator`+ | Categoría, severidad, duplicados, conflicto, bandera legal; asignación | Sin cambio visible |
| **REVIEW** | `in_review` | `moderator`+ | Revisión humana con contexto mínimo; ampliación con motivo; escalado | Sin cambio visible |
| **ACTION** | `actioned` | Según acción | Se aplica contenido y/o cuenta; se notifica; se abre ventana de apelación | Acción y motivo; vía de apelación |
| **APPEAL** | `appealed` | Afectado con cuenta | Apelación única; revisión por otra persona | Estado de apelación |
| **CLOSED** | `closed` | Sistema/revisor | Apelación decidida o ventana agotada; denuncia `closed` | Cierre; sin detalle interno |

**Estados exactos del caso:** `received`, `triaged`, `in_review`, `actioned`, `appealed`, `closed`. **No hay estado `escalated`**: escalar es un atributo de ruteo (`escalationLevel = none | supervisor | owner`) y una alerta interna, no un estado paralelo.

**Estados exactos de la denuncia:** `received`, `reviewing`, `closed`. La notificación `report_status_changed` sólo se emite en `closed` (matriz canónica de 19 eventos).

## 4.2 Reglas de transición

1. `received → triaged` exige categoría, severidad y conflicto comprobado.
2. `triaged → in_review` exige asignación o toma del caso.
3. `in_review → actioned` exige una decisión con motivo; puede ser `NO_ACTION`.
4. `actioned → appealed` sólo si la acción es apelable y el afectado apela dentro de la ventana.
5. `actioned → closed` si no hay apelación al vencer la ventana, o si la acción no es apelable.
6. `appealed → closed` sólo con `appealOutcome` decidido.
7. Un salto no permitido devuelve `CONFLICT`; una transición repetida es idempotente.
8. `duplicate` no crea caso nuevo: vincula la denuncia al caso existente y cierra con `outcome=duplicate`.
9. `out_of_scope` cierra el caso y explica al denunciante dónde va su asunto, sin copiar contenido.
10. Un caso cerrado no se reabre por una denuncia nueva; se abre caso nuevo vinculado si hay hechos nuevos.

## 4.3 Cobertura por superficie

| Superficie | Target | Acciones posibles | Particularidad |
|---|---|---|---|
| OPIN live | `opin_post` | ocultar, eliminar soft, cerrar discusión, restaurar, sanción de cuenta | Ciclo de 30 días no se altera por moderación |
| OPIN histórico | `historical_post` | `ARCHIVAL_HIDE`, cerrar discusión, restaurar overlay | Nunca `REMOVE`; archivo inmutable |
| Comentarios | `opin_comment` | ocultar, eliminar soft, restaurar | Live y nuevo comentario sobre histórico son V2 |
| Replies | `opin_comment` con padre | ocultar, eliminar soft, restaurar | Padre histórico no convierte el reply en histórico |
| Esencias | `essence`, `essence_reply` | `allow`, `redirect`, `review`, `block`; hide/remove post-publicación | `redirect` sólo si OPIN está disponible |
| Perfiles | `profile` | investigación, restricción, suspensión, ban | No hay edición de identidad |
| Seguridad | `public_message`, `private_message` reportado | contexto acotado, retirada de mensaje público | Chats privados sólo por denuncia, con capability |

## 4.4 Prioridad y SLA

- Prioridad: `P0_CRITICAL` (menores, ilegal, doxxing, amenaza), `P1_HIGH` (acoso, suplantación), `P2_NORMAL`, `P3_LOW`.
- **No hay SLA obligatorio.** La cola ordena por prioridad, antigüedad y `awaitingHuman`; ninguna pantalla promete plazos.
- La ausencia de SLA no autoriza a dejar un caso `P0_CRITICAL` sin revisión: se escala a `supervisor`/`owner` y genera alerta interna.

---

# 5 · Acciones de moderación

## 5.1 Semántica exacta

| Acción | Nivel | Efecto | Reversible | Quién | Autor ve | Nota |
|---|---|---|---|---|---|---|
| `ALLOW` | Contenido / publicación | Nada cambia; se cierra sin acción | — | `moderator`+ | Sin aviso | Decisión registrada; no es “no hacer nada” sin caso |
| `BLOCK_PUBLICATION` | Publicación | No se publica; no hay contenido público | Sí, por apelación | Automático o `moderator`+ | Rechazo con categoría y vía de apelación | **No es sanción de cuenta** |
| `REDIRECT` | Publicación (Esencias) | No se publica; se ofrece OPIN si está disponible | — | `moderator`+ | Explicación y destino | Sin sanción; si OPIN no existe, se explica y se rechaza |
| `HIDE` | Contenido | Deja de ser visible; se conserva | Sí | `moderator`+ | “Oculto” + motivo | No borra; no muta histórico |
| `REMOVE` | Contenido V2 | Soft delete; no visible; conservado para auditoría/legal | Sí, `supervisor`+ | `moderator`+ | “Eliminado” + motivo | **Nunca** sobre archivo histórico |
| `CLOSE_DISCUSSION` | Contenido | No se aceptan comentarios; el contenido sigue visible | Sí | `moderator`+ | “Comentarios cerrados” | No es sanción de cuenta |
| `RESTRICT` | Cuenta | Limita crear/comentar/reaccionar/mensajear | Sí | `moderator` ≤7d; `supervisor`+ | Motivo, duración, apelación | No oculta contenido existente |
| `SUSPEND` | Cuenta | Suspensión temporal; no interactúa | Sí | `supervisor`+ | Motivo, duración, apelación | Distinta de `RESTRICT` por alcance |
| `BAN` | Cuenta | Sanción permanente | Sí, por apelación | `supervisor`+ (`D-MOD-02=B`) | Motivo, apelación | La IA nunca la aplica |
| `RESTORE` | Contenido/cuenta | Vuelve al estado anterior a la acción | — | `supervisor`+ | “Restaurado” | No borra la acción original ni la auditoría |
| `ESCALATE` | Caso | Sin efecto directo; sube a `supervisor`/`owner` | — | `moderator`+ | Sin cambio, salvo retención | Genera alerta interna |
| `WARN` | Cuenta | Aviso, sin restricción | — | `moderator`+ | Aviso y motivo | No sustituye una sanción |
| `LEGAL_HOLD` | Caso | Impide borrado/expiración del objeto | Sólo `owner` libera | `owner` | Sin cambio | Preserva evidencia; no decide legalidad |
| `ARCHIVAL_HIDE` | Contenido histórico | Overlay V2: no visible al público; archivo intacto | Sí, `supervisor`+ | `moderator`+ | “No disponible” | **No es `REMOVE`**; hash y manifiesto no cambian |

## 5.2 Lo que no se puede mezclar

| Confusión prohibida | Regla |
|---|---|
| Ocultar ≠ eliminar | `HIDE` conserva y es reversible; `REMOVE` es soft delete y también reversible, pero nunca sobre histórico |
| Bloquear usuario ≠ bloquear contenido | `BLOCK_PUBLICATION` rechaza una publicación; `BAN`/`SUSPEND`/`RESTRICT` son sanciones de cuenta; el bloqueo entre usuarios es producto, no moderación |
| Cerrar conversación ≠ sancionar | `CLOSE_DISCUSSION` sólo impide comentarios nuevos; no limita la cuenta |
| Mandar a revisión ≠ sancionar | `review` es una retención pre-publicación; no hay acción pública ni sanción |
| Eliminar contenido ≠ sancionar cuenta | Se registran como acciones distintas; una no implica la otra |
| Histórico oculto ≠ histórico borrado | `ARCHIVAL_HIDE` mantiene el documento, el hash y el manifiesto; no existe borrado histórico en P0 |
| `BLOCK` de Esencia ≠ `BAN` de cuenta | `block` rechaza la publicación; la cuenta sigue intacta salvo decisión humana separada |

## 5.3 Contenido ilegal, menores y doxxing

Protocolo obligatorio, sin excepción:

1. **Retener o hidratar primero, decidir después.** Pre-publicación: `review`/`block`. Post-publicación: `HIDE` humano inmediato; nunca dejar visible mientras se debate.
2. **Preservar evidencia.** `LEGAL_HOLD` sobre el caso y el objeto; no borrar, no editar, no exportar.
3. **Separar cuenta de contenido.** Se puede ocultar el contenido sin sancionar la cuenta; la sanción de cuenta exige decisión humana aparte.
4. **Escalar a `owner`.** Menores, ilegal y doxxing no se resuelven en primera línea.
5. **No notificar a terceros automáticamente.** En doxxing, no se avisa a la persona expuesta sin decisión de `owner`/legal; avisar puede ampliar el daño.
6. **No reportar a autoridades por iniciativa del sistema.** La comunicación externa es una decisión legal fuera del alcance de este contrato.
7. **Notificar al autor con mínimo detalle.** Categoría, no texto sensible, no identidad del reportero.
8. **Apelación humana.** Aun en categorías críticas, la apelación existe; no se resuelve por el mismo actor.

---

# 6 · Supervisor y automatización

## 6.1 Definición

**Supervisor** es el rol humano de moderación senior. Recibe escalados, revisa apelaciones, restaura contenido/cuentas y aplica sanciones permanentes cuando la política lo permita. **No es un modelo, no es un algoritmo y no sanciona automáticamente.**

Los componentes automáticos tienen nombres propios y funciones limitadas:

| Componente | Qué hace | Qué no hace |
|---|---|---|
| **Clasificador** | Etiqueta categoría, severidad y confianza sobre el texto completo | No decide, no oculta, no sanciona, no notifica |
| **Recomendador** | Sugiere `allow`/`redirect`/`review`/`block` y una acción | No ejecuta; no tiene autoridad |
| **Supervisor** | Decide sobre casos escalados y apelaciones | No es automático; no concede membresías |

## 6.2 Las cinco capas separadas

| # | Capa | Automático | Efecto | Autoridad |
|---|---|---|---|---|
| 1 | **Clasificación** | Sí | Etiqueta y confianza | Ninguna |
| 2 | **Recomendación** | Sí | Sugerencia con motivo | Ninguna |
| 3 | **Decisión humana** | No | Acción sobre contenido/cuenta | `moderator`/`supervisor`/`admin`/`owner` |
| 4 | **Acción automática permitida** | Sí, sólo pre-publicación | `allow` / `review` / `block` de publicación | Regla de producto, auditada |
| 5 | **Acción que siempre requiere humano** | No | Todo lo demás | Humano con capacidad |

## 6.3 Acciones automáticas permitidas en P0

Frontera aprobada: **`D-MOD-05=A`**. Sólo sobre **contenido que aún no se ha publicado**:

| Resultado | Cuándo | Efecto | Apelación |
|---|---|---|---|
| `allow` | Bajo riesgo y confianza suficiente | Se publica | — |
| `review` | Incertidumbre, categoría sensible o clasificador no disponible | No se publica hasta decisión humana | Sí, revisión humana |
| `block` | Categoría claramente prohibida (contacto, menores, ilegal, doxxing) | No se publica; se explica | Sí, revisión humana |

**Prohibido automáticamente en P0:** ocultar contenido ya publicado, eliminar, cerrar discusión, restringir/suspender/banear cuentas, ocultar histórico, resolver apelaciones, liberar legal hold.

## 6.4 Acciones que siempre requieren humano

1. `HIDE`, `REMOVE`, `CLOSE_DISCUSSION` sobre contenido publicado.
2. `ARCHIVAL_HIDE` y su restauración.
3. `RESTRICT`, `SUSPEND`, `BAN`, `RESTORE` de cuenta.
4. Cualquier sanción permanente.
5. Resolución de apelación.
6. `LEGAL_HOLD` y su liberación.
7. Acceso al original histórico.
8. Cierre de un caso con acción aplicada, salvo el cierre administrativo por ventana de apelación agotada.

## 6.5 Fail-closed e incertidumbre

- **Clasificador no disponible:** el contenido nuevo entra en `review`; no se publica en silencio. Las lecturas no se bloquean.
- **Recomendador no disponible:** la cola humana sigue operando; no hay auto-decisión.
- **Confianza baja o categoría ambigua:** `review`.
- **Confianza alta en categoría prohibida:** `block` de publicación; nunca sanción de cuenta.
- **Confianza alta sobre contenido ya publicado:** sólo recomendación; la acción es humana.
- **Sin proveedor externo** (`D-05`): el clasificador no envía contenido a terceros. Si no hay clasificador first-party, se usa `review` humano.
- **Sin inferencia sensible:** no se infiere orientación, salud, religión, identidad ni relaciones. Sólo se clasifica la infracción.
- **Auditoría del modelo:** se registra versión, categoría, confianza y motivo; nunca el texto completo en el rastro.

**La IA no puede sancionar permanentemente una cuenta por sí sola. En P0 no sanciona ninguna cuenta en absoluto.**

---

# 7 · OPIN histórico

## 7.1 Reglas de archivo

1. El texto y los metadatos del archivo son **inmutables**.
2. La moderación sólo puede aplicar **overlays V2**: `hidden_in_v2`, `discussion_closed`, `pii_redaction_display`.
3. El hash del documento y el manifiesto **no cambian** por moderar.
4. No hay `REMOVE` ni borrado histórico en P0.
5. El autor legacy no tiene cuenta, no recibe sanciones y no puede apelar.
6. La actividad nueva sobre un post histórico (comentarios, replies, likes, reacciones, favoritos, reportes) es **contenido V2** y se modera como tal.
7. Un comentario nuevo de un usuario V2 puede ocultarse/eliminarse y su autor puede ser sancionado; el post histórico sigue intacto.
8. La PII histórica ya se redactó en la importación; el moderador no la “des-redacta” en la cola.

## 7.2 `ARCHIVAL_CONTENT_HIDDEN` vs `CONTENT_DELETED`

| Dimensión | `ARCHIVAL_CONTENT_HIDDEN` | `CONTENT_DELETED` |
|---|---|---|
| Objeto | Post/comentario histórico | Contenido V2 (live o nuevo sobre histórico) |
| Dónde vive | Archivo inmutable | Base V2 |
| Qué cambia | Overlay de visibilidad V2 | Soft delete |
| ¿Se conserva? | Sí, íntegro | Sí, para auditoría/legal |
| ¿Reversible? | Sí, `supervisor`+ | Sí, `supervisor`+ |
| Hash/manifiesto | Sin cambio | No aplica |
| Autor | Legacy, sin cuenta | Cuenta V2 |
| Notificación al autor | Ninguna (no hay cuenta) | `moderation_decision` |
| Sanción de cuenta | Ninguna | Posible, como acción separada |
| Nombre en API/UI/auditoría | `archival_hidden` | `deleted` |

**Prohibición de vocabulario:** no se llama “eliminado” a un histórico oculto, ni “archivado” a un contenido V2 borrado. La UI, la API y la auditoría usan el término correcto.

## 7.3 Denuncia sobre histórico

- Target: `historical_post` o `historical_comment`.
- Resultado posible: `ARCHIVAL_HIDE`, `CLOSE_DISCUSSION`, `NO_ACTION`.
- El denunciante recibe `report_status_changed` al cerrar; nunca el detalle de la acción.
- No se notifica a un autor legacy inexistente.
- Si el problema es un comentario nuevo, el target es el comentario V2, no el post histórico.

---

# 8 · Apelaciones

## 8.1 Quién puede apelar

| Actor | ¿Puede apelar? | Condición |
|---|---|---|
| Autor de contenido V2 | Sí | Acción apelable, dentro de la ventana |
| Cuenta restringida/suspendida/baneada | Sí | Acción apelable |
| Autor de comentario/reply V2 | Sí | Acción sobre su comentario |
| Autor legacy | No | No existe cuenta ni sesión |
| Denunciante | No | Puede denunciar hechos nuevos, no apelar la decisión |
| Tercero | No | Salvo que sea el titular de la cuenta afectada |

## 8.2 Qué es apelable

| Acción | Apelable | Nota |
|---|---|---|
| `HIDE`, `REMOVE`, `CLOSE_DISCUSSION` | Sí | Incluye contenido V2 |
| `ARCHIVAL_HIDE` | No | No hay autor con cuenta; sólo revisión interna de oficio |
| `RESTRICT`, `SUSPEND`, `BAN` | Sí | Sanción de cuenta |
| `BLOCK_PUBLICATION`, `REDIRECT` | Sí | Revisión humana de la clasificación |
| `ALLOW`, `NO_ACTION` | No | No hay perjuicio |
| `WARN` | No | No limita |
| `LEGAL_HOLD` | No | No cambia visibilidad |
| `duplicate`, `out_of_scope` | No | Se explica el destino |

## 8.3 Cuándo no procede

1. Fuera de la ventana de **14 días** (`D-MOD-03=B`).
2. Segunda apelación sobre la misma acción.
3. Apelante sin legitimación.
4. Acción ya restaurada.
5. Caso cerrado por `duplicate`/`out_of_scope`.
6. Intento de usar la apelación para revelar la identidad del reportero.

## 8.4 Qué ve el usuario

- Referencia del caso, no el id interno de la denuncia.
- Tipo de acción, categoría de motivo y duración.
- Vía y plazo de apelación.
- Estado de la apelación y resultado.
- **Nunca** identidad del reportero, notas internas, clasificación del modelo ni texto de terceros.

## 8.5 Quién resuelve

| Decisión original | Revisor | Regla |
|---|---|---|
| `moderator` | `supervisor` distinto | Independencia obligatoria |
| `supervisor` | `admin` u `owner` distinto | No el mismo actor |
| `admin` | `owner` | — |
| `owner` | — | Decisión final, no apelable (owner único, `D-MOD-01=B`) |

**Ventana: 14 días** desde la aplicación de la acción (`D-MOD-03=B`). **Sin SLA.** La cola de apelaciones ordena por antigüedad y criticidad; no promete plazo.

## 8.6 Auditoría y restauración

- La apelación deja `Appeal` + `AuditEvent`: quién, cuándo, motivo, revisor, conflicto comprobado, resultado.
- `outcome ∈ upheld | reversed | modified | rejected`.
- `reversed` restaura el estado anterior; `modified` aplica una acción menor; `upheld` mantiene.
- La acción original **no se borra**; se marca `reversed` y se conserva.
- La restauración no borra la auditoría ni la notificación original.

---

# 9 · Notificaciones

## 9.1 Usuarios

| Destinatario | Evento | Cuándo | Contenido | Identidad del reportero |
|---|---|---|---|---|
| Denunciante | `report_status_changed` | Sólo al pasar a `closed` | “La revisión terminó”; sin sanción ni detalle | Nunca |
| Autor V2 afectado | `moderation_decision` | Al aplicar acción | Tipo, categoría, duración, apelación | Nunca |
| Autor V2 afectado | `moderation_appeal_result` | Al decidir apelación | Resultado y restauración | Nunca |
| Autor legacy | Ninguno | — | No hay cuenta | — |
| Denunciante en histórico | `report_status_changed` | Al cerrar | Sin detalle de overlay | Nunca |

## 9.2 Staff

| Destinatario | Evento interno | Cuándo | Contenido |
|---|---|---|---|
| `moderator` asignado | `StaffAlert: assigned` | Al asignar/tomar | Referencia de caso, prioridad |
| `supervisor` | `StaffAlert: escalated` | Al escalar | Referencia, motivo, criticidad |
| `owner` | `StaffAlert: legal_hold` | Al aplicar legal hold | Referencia, categoría |
| Revisor de apelación | `StaffAlert: appeal_received` | Al apelar | Referencia, plazo |

Las alertas de staff **no son notificaciones de usuario**, no se envían por push, no contienen PII y no aparecen en la bandeja del afectado.

## 9.3 Reglas

1. Una acción = una notificación como máximo; precedencia: decisión > apelación > cierre.
2. `report_status_changed` no revela si hubo sanción, ni su tipo, ni la persona denunciada.
3. `moderation_decision` no revela al reportero, ni el texto denunciado, ni notas internas.
4. Las notificaciones de cuenta/sanción son transaccionales; no se silencian por preferencia (`D-MOD-04=B`).
5. El histórico oculto no genera notificación a un autor inexistente.
6. No se notifica a terceros en doxxing sin decisión de `owner`/legal.

---

# 10 · Privacidad y auditoría (nivel producto)

| Requisito | Regla |
|---|---|
| Identidad del reportero | No se expone en la cola ni en notificaciones. Cualquier acceso excepcional del `owner` exige motivo y auditoría y no forma parte de las operaciones P0 de este contrato |
| Contexto | Sólo desde una denuncia; mínimo necesario; ampliación con motivo; caduca al cerrar |
| Chats privados | Fuera de la moderación general; sólo contexto report-scoped con `MODERATION_CONTEXT` |
| Histórico | Original accesible **sólo al `owner`**, con motivo obligatorio y auditoría; el resto ve `contentDisplay` redactado; no reidentificación |
| Menores/ilegal/doxxing | Evidencia preservada; acceso mínimo; sin difusión externa automática |
| Auditoría | Append-only; actor, acción, objeto, antes/después, motivo, requestId; sin cuerpos ni PII |
| Retención | 24 meses para acciones, apelaciones, sanciones y membresías; 12 meses para lecturas de contexto; `legal_hold` indefinido y prevalente (`D-MOD-06=B`) |
| Exportación | Prohibida en P0 |
| Logs/realtime | Sin contenido, sin PII, sin identidad de reportero |

**Regla de oro:** el staff puede cambiar mucho sin que el usuario lo vea —prioridad, asignación, notas, clasificación— pero sólo cruzan la frontera **una acción comunicada, un estado y una notificación**.

---

# 11 · Decisiones del owner aplicadas

Las **7 decisiones nuevas** fueron aprobadas exactamente como se recomendaron. Registro completo en `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md`.

| ID | Tema | Opción aplicada | Estado |
|---|---|---|---|
| `D-MOD-01` | Autoridad máxima y delegación | **B** — owner único; `owner` gestiona `owner`/`admin`; `admin` gestiona `supervisor`/`moderator`/`support` | `OWNER_APPROVED` |
| `D-MOD-02` | Sanciones permanentes y límites | **B** — `moderator` `restrict` ≤7d; `supervisor` `suspend` ≤30d y `ban`; `admin`/`owner` sin límite | `OWNER_APPROVED` |
| `D-MOD-03` | Ventana y revisor de apelación | **B** — 14 días; revisor de nivel superior; decisión del owner final | `OWNER_APPROVED` |
| `D-MOD-04` | Notificaciones de sanción y apelación | **B** — `moderation_decision` y `moderation_appeal_result`; taxonomía 19→21 | `OWNER_APPROVED` |
| `D-MOD-05` | Frontera de la acción automática | **A** para P0 — sólo `allow`/`review`/`block` pre-publicación | `OWNER_APPROVED` |
| `D-MOD-06` | Retención de la auditoría | **B** — 24 meses acciones/apelaciones; 12 meses lecturas; legal hold indefinido | `OWNER_APPROVED` |
| `D-MOD-07` | Acceso al original histórico/PII | **A** para P0 — sólo `owner`, con motivo y auditoría | `OWNER_APPROVED` |

**0 decisiones `PENDING` dentro de `D-MOD-01…07`.** Ninguna decisión previa se reabrió y no se inventó ninguna decisión nueva.

---

# 12 · Criterios de aceptación de producto

1. Un usuario con `profiles.role='admin'` y sin membresía recibe `FORBIDDEN` en todas las áreas.
2. `support` no puede ver ni ejecutar ninguna operación de moderación.
3. `moderator` no puede restaurar contenido ni overlays, ni resolver apelaciones.
4. `supervisor` no puede conceder membresías ni leer chats privados.
5. Nadie se concede, amplía ni revoca su propia membresía.
6. Toda concesión/revocación y todo intento denegado deja rastro.
7. La revocación surte efecto en la petición siguiente.
8. El flujo de caso sólo admite las transiciones definidas; un salto devuelve `CONFLICT`.
9. Una denuncia duplicada se vincula, no crea un caso nuevo.
10. Ocultar no elimina; eliminar no aplica a histórico; cerrar discusión no sanciona cuenta.
11. Una sanción de cuenta no oculta contenido automáticamente, y viceversa.
12. No existe shadow ban: toda acción de visibilidad/cuenta se comunica a quien tenga cuenta.
13. El histórico sólo cambia por overlay; hash y manifiesto permanecen.
14. Un comentario nuevo sobre histórico se modera como contenido V2.
15. El autor legacy no recibe sanciones ni notificaciones.
16. El denunciante sólo recibe cierre; nunca la acción ni la identidad del autor.
17. La apelación la resuelve alguien distinto de quien decidió.
18. La restauración conserva la acción original y la auditoría.
19. La IA no aplica sanciones de cuenta; sólo `allow`/`review`/`block` pre-publicación.
20. Sin clasificador, el contenido nuevo va a `review`, no se publica en silencio.
21. Ninguna operación lee chats privados sin denuncia y capability.
22. Ninguna operación exporta datos identificables.
23. La auditoría es append-only, sin cuerpos ni PII.
24. El legal hold impide borrado/expiración y sólo `owner` lo libera.
25. Las alertas de staff no llegan a la bandeja del usuario.
26. `admin` no puede conceder ni revocar `owner`/`admin`; el intento devuelve `FORBIDDEN` y queda auditado.
27. `admin` no ve membresías `owner`/`admin` en el directorio.
28. `moderator` no puede aplicar `restrict` de más de 7 días, ni `suspend`, ni `ban`.
29. La ventana de apelación es de 14 días; una apelación tardía se rechaza y el rechazo queda registrado.
30. El revisor pertenece al nivel superior al decisor; la decisión del `owner` no es apelable.
31. `moderation_decision` y `moderation_appeal_result` son los dos únicos eventos nuevos; la taxonomía es de 21 y ninguno revela al reportero.
32. La retención es de 24/12 meses con `legal_hold` prevalente, y sólo el `owner` abre el original histórico.

---

# 13 · Veredicto

`V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_READY`

**`D-MOD-01`…`D-MOD-07` = `OWNER_APPROVED`; 0 `PENDING`.** Cinco roles con mínimo privilegio, flujo de seis estados, catorce acciones separadas, Supervisor humano con automatización limitada a pre-publicación, archivo histórico no destructivo, apelación humana de 14 días y retención definida. **Sin SQL, sin backend, sin Production, sin deploy, sin Firebase y sin activar OPIN/Esencias.**

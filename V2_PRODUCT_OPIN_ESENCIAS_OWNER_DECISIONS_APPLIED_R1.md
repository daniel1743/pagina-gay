# V2 — Decisiones del owner aplicadas: OPIN histórico y Esencias

**Gate:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1`
**Rol:** Agente 3 Naranja — Producto / UX / Copy / Decision Support
**Fecha de aprobación:** 2026-10-29
**Base:** `V2_PRODUCT_OPIN_LEGACY_AND_ESENCIAS_OWNER_DECISION_PACKET_R1` (revisado por el owner; todas las recomendaciones aprobadas).
**Modo:** solo lectura. Sin SQL, sin backend mutation, sin Production, sin Firebase mutation, sin deploy, sin activar OPIN ni Esencias.

---

## 1. Registro formal de aprobación

Las siguientes decisiones dejan de estar pendientes. **Ninguna queda en `PENDING`.** El valor aprobado es el que gobierna el diseño backend y los criterios QA.

| ID | Opción aprobada | Regla vigente | Documento de producto actualizado | Handoff |
|---|---|---|---|---|
| `D-OPIN-LEG-01` | **C** | Representación legacy estilizada por defecto para todos; excepción de foto histórica solo con autorización del owner, base de privacidad, rehosting y etiqueta de archivo. Determinismo por `legacy_author_id`. | Spec OPIN §2.2, §2.5, §2.11; Spec de autor §3.3, §5.5, §13 | `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md` |
| `D-OPIN-LEG-02` | **C** | Los 8 posts sembrados se excluyen del archivo público; se conserva copia interna no visible con motivo `seeded` para auditoría. | Spec OPIN §2.4, §2.11, §7 | Igual |
| `D-OPIN-LEG-03` | **A** | Actividad nueva completa sobre histórico admisible: comentarios, replies, like, reacciones, favorito y reporte. Sin follow al autor histórico. Notificaciones solo entre usuarios V2. | Spec OPIN §2.6, §3.7, §7 | Igual |
| `D-OPIN-LEG-04` | **A+B híbrido** | Recuperar y adjuntar solo los huérfanos con relación demostrable; el resto queda en cuarentena no visible, conservado y auditado. | Spec OPIN §2.3, §2.4, §7 | Igual |
| `D-OPIN-LEG-05` | **B** | OPIN nuevo se cierra/archiva a los 30 días, sigue visible como cerrado y el autor puede renovarlo. Sin borrado automático. El histórico nunca caduca. | Spec OPIN §2.7, §3.2, §7 | Igual |
| `D-OPIN-LEG-PII-01` | **C** | Ocultar el teléfono conservando el resto del texto, con marcador visible y revisión manual de casos ambiguos. El original queda en almacenamiento restringido. | Spec OPIN §2.3, §2.4, §7 | Igual |
| `D-OPIN-LEG-CUTOFF-01` | **B** | Un único export de solo lectura en `2026-10-17T00:00:00Z`, con manifiesto de conteos, IDs, hash por documento y SHA-256. Importar solo desde el manifiesto; sin dependencia runtime de Firebase. | Spec OPIN §2.3, §2.4, §7 | Igual |
| `D-ES-01` | **B** | Dos tipos: **Esencia** y **Tema**. Sin categorías ni etiquetas en P0. | Spec Esencias §4.3, §4.8 | `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md` |
| `D-ES-02` | **B** | Longitud 3–500 caracteres, con contador y validación de servidor. | Spec Esencias §4.3, §4.8 | Igual |
| `D-ES-03` | **C** | **Tema** permanente. **Esencia** visible 30 días; después solo la autora o autor. Borrado en cualquier momento por el autor. Sin borrado automático. | Spec Esencias §4.3, §4.8 | Igual |
| `D-ES-04` | **B** | Save en P0. Repost diferido; no se implementa ni se notifica en P0. | Spec Esencias §4.8 | Igual |
| `D-ES-05` | **B para P0** | Afinidad solo con señales explícitas y explicables; diversidad y opt-out. Arquitectura compatible con aprendizaje conductual futuro, pero **sin ML ni inferencias sensibles ahora**. | Spec Esencias §4.5, §4.8 | Igual |
| `D-ES-06` | **B** | Moderación contextual por intención + revisión humana + apelación + redirección a OPIN cuando corresponda. Resultados: `allow`, `redirect`, `review`, `block`. | Spec Esencias §4.4, §4.8 | Igual |

---

## 2. Actualización formal de los documentos de producto

| Documento | Cambio aplicado |
|---|---|
| `V2_PRODUCT_OPIN_LEGACY_AND_ESENCIAS_OWNER_DECISION_PACKET_R1.md` | Todas las filas pasan de `PENDING` a `OWNER_APPROVED`; el documento queda como registro histórico y remite a este documento. |
| `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1.md` | §2.7 (caducidad), §4.8 (Esencias) y §7 (decisiones del owner) actualizados con los valores aprobados. |
| `V2_OPIN_LEGACY_AUTHOR_PRESENTATION_SPEC_R1.md` | §3.3, §5.5 y §13 actualizados: la excepción de foto ya no es una decisión pendiente, es una excepción acotada por `D-OPIN-LEG-01 = C`. |
| `V2_HIDDEN_SURFACES_MASTER_REGISTRY_R1.md` | Filas OPIN y Esencias actualizadas: decisiones cerradas; los estados de superficie siguen `OCULTO` hasta backend. |

**Autoridad:** este documento es la fuente vigente de las 13 decisiones. El packet anterior se conserva como evidencia del proceso, no como fuente de decisiones pendientes.

---

## 3. Invariantes de registro

Los invariantes completos y verificables están en cada handoff. Los transversales son:

1. **Ninguna escritura nueva en Firebase.** Firebase es fuente histórica de solo lectura; toda actividad nueva vive en Supabase.
2. **Ningún UID de Firebase expuesto.** `legacy_author_id` es UUID aleatorio; el fingerprint de origen es server-only y no reversible.
3. **Ningún avatar gris.** La representación histórica es ilustración de archivo o foto excepcional autorizada; nunca silueta gris, iniciales ni `UserXIcon`.
4. **Ningún dato de contacto visible.** La PII se redacta en la importación, no en el render.
5. **Ningún post sembrado visible.** Los 8 quedan en copia interna auditada.
6. **Ningún huérfano visible sin relación.** Se adjunta con evidencia o queda en cuarentena.
7. **Ningún contador histórico sin verificación.** No se suma con el actual sin etiqueta.
8. **Ninguna notificación a autores históricos.** Solo usuarios V2.
9. **Ninguna activación.** OPIN y Esencias siguen ocultas y sin capacidades certificadas.
10. **Ninguna decisión de este paquete se reabre sin un gate nuevo.**

---

## 4. Secuencia de backend

### OPIN

1. Congelar el corpus con el manifiesto del corte `2026-10-17T00:00:00Z`.
2. Producir el censo A/B/C/D con motivos y recuentos.
3. Importar a un modelo de archivo separado del live: autores legacy, posts históricos, comentarios históricos, ledger de exclusiones y cuarentena.
4. Implementar actividad nueva sobre histórico con referencias opacas y sin notificaciones a legacy.
5. Implementar ciclo de vida live: 30 días, cierre/archivo, renovación, sin borrado automático.
6. Implementar moderación y supervisor con `staff_memberships`, cola, acciones y auditoría.
7. Certificar `opin.historical`, las 15 operaciones `opin.*`, `realtime.opin`, `app.getRules`, `safety.report` y notificaciones.
8. Recién entonces, preflight de UI y activación separada.

### Esencias

1. Diseñar el contrato `essence.*` con dos tipos, longitud, save, privacidad, moderación contextual, notificaciones y ranking.
2. Implementar `staff_memberships` y la cola de moderación compartida.
3. Implementar `essence.*`, `realtime.essence` y reglas.
4. Certificar con los criterios QA del handoff.
5. Recién entonces, preflight de UI y activación separada.

---

## 5. Lo que sigue bloqueado

- OPIN y Esencias siguen `OCULTO`.
- No hay importación, ni tabla, ni operación, ni capacidad certificada por este documento.
- No se activa ninguna superficie.
- Las demás decisiones del registro maestro siguen fuera de este paquete: presencia, relaciones, cookies, admin/staff, cuenta eliminada, edad y legales.
- El backend de OPIN sigue bloqueado por `staff_memberships`, `opin.historical`, `app.getRules`, `safety.report`, notificaciones y el censo.
- El backend de Esencias sigue bloqueado por la ausencia total de contrato `essence.*`.

---

## 6. Veredicto

`V2_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_AND_BACKEND_HANDOFF_READY`

**Condición:** decisiones registradas como `OWNER_APPROVED`; handoffs listos para que backend haga diseño y preflight. No autoriza SQL, importación, deploy, mutación de Firebase ni activación.

**Fin del documento.**

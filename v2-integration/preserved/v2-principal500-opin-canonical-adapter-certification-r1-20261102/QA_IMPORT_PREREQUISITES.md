# QA_IMPORT_PREREQUISITES — condiciones previas antes de importar a QA

```text
REMOTE_QA_FOUNDATION = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING
QA_IMPORT_EXECUTED   = NO
DESTINO PERMITIDO    = lbabocnkvdxjuddbaarn (QA)
DESTINO PROHIBIDO    = uvggszuvxdrdbaaedqyr (PRODUCTION)
OWNER SQL/BACKEND    = MORADO
```

Este gate **no** importa a QA. Este documento fija qué falta para que una
importación sea legítima.

---

## 1 · Estado remoto conocido (evidencia real, read-only)

| Comprobación | Estado |
|---|---|
| Esquema foundation aplicado en QA | **SÍ** — `messages` 17 cols, `opin_posts` 15, `opin_comments` 14, `import_ledger` 11, con campos legacy presentes |
| Filas fixture del lote `fixtures-r1*` | **SÍ** — 20 / 10 / 2 / 32, todas con `legacy_source` |
| Limpieza de fixtures | **NO ejecutada** |
| Filas de contenido real | **0** |
| `REPAIR_ONEPASTE` | **NO ejecutado** — SHA `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| Canal SQL/DDL desde esta sesión | **NO** — sólo PostgREST `service_role` (filas) |
| Sala activa | sólo `principal` |
| `anon` en `messages` / `opin_posts` / `opin_comments` | **401** |
| Certificación remota de la foundation | **NO** — `APPLIED_BUT_NOT_CERTIFIED` en la evidencia de origen |

Conclusión: el esquema está, pero **la base no está limpia ni certificada**.

---

## 2 · Precondiciones obligatorias (todas)

1. **Reparación certificada ejecutada en QA.**
   El owner ejecuta `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql`
   en el SQL Editor de QA (o entrega credencial DDL) y devuelve
   `RESULTADO_REPARACION`.
2. **Verificación posterior.**
   Correr `VERIFIER_FINAL` + `POST_CLEANUP`: 0 filas `fixtures-r1*`,
   0 recibos, schema reconciliado, ledger vacío.
3. **Autorización explícita** para el import (gate separado, con destino QA
   fijado y abort armado si el `ref` no es `lbabocnkvdxjuddbaarn`).
4. **Decisión del owner sobre los gaps semánticos** (mínimo):
   - `pausado` (1 fila): dejarla en cuarentena del runner o admitirla en el
     enum del runner/ejecutor.
   - `status` ausente (107 filas): aceptar el default `buscando` o usar
     `--strict-status` y mantenerlas fuera hasta decidir.
   - `type` ausente (244 filas): aceptar el default `crush`.
5. **Mapa autoritativo de autores o aprobación explícita de importar como
   `LEGACY_UNOWNED`.** Hoy no hay mapa: las 1183 filas irían con
   `author_id = null` + `historical_author`. El esquema lo admite, pero el
   producto debe aceptar que esos perfiles no son clickeables.
6. **Ejecutor remoto aprobado** (gate aparte). El runner R2 es local-only y no
   escribe en QA. El ejecutor debe:
   - escribir `legacy_source`, `is_historical`, `import_batch`,
     `imported_at`, `historical_author` (jsonb);
   - resolver `reply_to_id` (33) y `opin_comments.post_id` (427) legacy → UUID;
   - leer del output del adaptador los campos que el plan no emite
     (`expires_at`, `state`, `is_active`, `is_stable`, `contact_method`, media,
     tombstone, avatar);
   - escribir `import_ledger` con `payload_hash` (64 hex), `entity_type`,
     `legacy_id`, `import_batch`, `status`;
   - ser idempotente por las mismas claves `chat:messages:<id>`,
     `opin:posts:<id>`, `opin:comments:<id>`.
7. **Plan de rollback y conteos pre/post** por tabla y por lote.
8. **Ventana y batch id** definidos (`import_batch`), con posibilidad de
   borrado selectivo por lote si algo falla.

---

## 3 · Lo que este gate ya deja listo

- Corpus transformado, determinista y con hashes.
- Idempotencia probada offline (RUN 1 inserta 1182; RUN 2 inserta 0 y no
  duplica).
- Cuarentena estable e identificable por ref segura.
- Identidad sin invención: 0 cuentas, 0 UUID fabricados.
- PII: 0 hallazgos, sin restaurar ni borrar marcadores.
- Manifiesto candidato con todos los hashes.

---

## 4 · Lo que sigue bloqueado

```text
BLOCKED_BY = REMOTE_QA_FIXTURES_UNCLEANED
           + REMOTE_QA_REPAIR_NOT_EXECUTED
           + NO_EXPLICIT_IMPORT_AUTHORIZATION
           + NO_REMOTE_EXECUTOR_APPROVED
           + ABSENT_STATUS_POLICY_UNDECIDED
           + PAUSADO_POLICY_UNDECIDED

RESUME_WHEN = REPAIR_ONEPASTE ejecutado y verificado en QA
              + owner decide status/type/identidad
              + ejecutor aprobado en gate separado

NEXT_EXACT_ACTION = owner ejecuta el repair certificado en QA y devuelve
                    RESULTADO_REPARACION; luego abrir gate de ejecutor remoto
```

**STOP.** No se importó nada. No se ejecutó SQL. No se tocó Production.

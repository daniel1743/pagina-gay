# CH-01 · A5.2 — CONTINUACIÓN DEL PREFLIGHT DE STEP 2

> **SUPERSEDED (2026-10-20):** ver `CH01_A5_2_STEP2_PREFLIGHT_RESUME_REPORT.md`
> (manifiesto exacto recibido y rehearsal completo ejecutado).


```
id:      CHACTIVO_CH01_A5_2_STEP2_PREFLIGHT_CONTINUATION
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2 / STEP_2_PREFLIGHT
mode:    CONTINUE_EXISTING_PREFLIGHT — detenido en la validación de entrada
fecha:   2026-10-19 (local -03:00)
branch:  integrar-cambios · HEAD 4634076a (sin cambios)
```

> **Resultado en una frase:** la continuación **no puede comenzar** porque el
> manifiesto exacto `CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE` (`capturePhase:
> pre_step2`, `projectRef: uvggszuvxdrdbaaedqyr`) **no está en el workspace**.
> No se inventó clasificación ni se ejecutó ningún rehearsal sobre datos
> supuestos. Veredicto: `STEP2_PREFLIGHT_BLOCKED`.

---

## 1. Manifest validation

| Requisito | Resultado |
|---|---|
| Archivo entregado por el owner | **NO ENCONTRADO** |
| `id = CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE` | ningún JSON del repo lo contiene |
| `capturePhase = pre_step2` | no verificable |
| `projectRef = uvggszuvxdrdbaaedqyr` | no verificable (no hay archivo) |
| Secciones (`tables…triggers`, `traffic`) | no verificables |
| JSON válido / no truncado | no verificable |

**Búsqueda realizada (sólo local, sin tocar el remoto):**

| Ruta | Resultado |
|---|---|
| Raíz del repo (`*MANIFEST*`, `*PRE_STEP2*`, profundidad 3) | sólo `CH01_A52_PRE_STEP2_MANIFEST.json` (**parcial, `complete:false`**, del preflight anterior) y `public/dist/manifest.json` (PWA) |
| `supabase/preflight/**` | sólo `ch01_a52_pre_state_manifest.sql` (la query, no una captura) |
| JSONs con el id `CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE` | **0 coincidencias** |
| `%USERPROFILE%\Downloads` (últimas 6 h) y zips recientes (`*MANIFEST*|*PRE_STEP2*|*A52*`) | **0 coincidencias** |
| `.env`, `.env.local`, `supabase/.temp/*` (mtimes 08-oct / 25-sep) | sin credenciales nuevas; el pooler sigue apuntando a **otro** ref |

> `CH01_A52_PRE_STEP2_MANIFEST.json` **no** es la fuente de verdad: declara
> `complete:false`, `captureBlocked: CATALOG_NOT_OBSERVABLE_FOR_TARGET` y sólo
> contiene identidad + inventario OpenAPI + agregados. Le faltan las 10
> secciones de catálogo (constraints, indexes, functions, policies, RLS,

---

## 2. Why the preflight cannot resume

| Paso solicitado | Estado | Motivo |
|---|---|---|
| Validar manifiesto | **FAIL** | entrada ausente |
| Reconciliar `is_conversation_member` (`exists:false` vs “PRESENT”) | **NOT PERFORMED** | requiere el manifiesto exacto; no se adivina |
| Comparar 9 firmas / 21 policies / realtime / índices / trigger de perfiles | **NOT PERFORMED** | ídem |
| Clasificar 93/93 | **NOT PERFORMED** | sin `exists` por objeto |
| Clon disposable exacto | **NOT PERFORMED** | sin tipos/defaults/NOT NULL/ACL/policies reales |
| Migración + post-manifiesto + post-verify | **NOT PERFORMED** | el clon no sería exacto |
| Privilegios | **NOT RE-RUN** (evidencia previa 15/15 en PG 17.11) | la guarda ya está probada y no depende del manifiesto |
| Failure injection (7) | **NOT PERFORMED** | requiere clon exacto |
| Rollback generation / rehearsal / schema diff | **NOT PERFORMED** | el generador falla cerrado sin `pre`/`post` |

**Por qué no se improvisa:** clasificar con suposiciones o clonar desde
OpenAPI produciría un “PASS” sin valor probatorio y podría ocultar justo los
conflictos que el manifiesto debía resolver (firma real de
`is_conversation_member`, membresías realtime preexistentes, índices y
policies). El diseño delta-aware prohíbe inferir el pre-estado.

---

## 3. Readiness carried forward (sin cambios)

| Evidencia | Estado |
|---|---|
| Compatibilidad estática migración ↔ remoto (OpenAPI) | 0 tablas / 0 columnas / 0 usos-antes-de-crear |
| Guarda de privilegios en PostgreSQL real | **15/15 PASS** |
| Rollback delta-aware (maquinaria) | **20/20 PASS** |
| Atomicidad estructural | **6/6 PASS** |
| Regresión local | **105/105 PASS** |
| Datos remotos (snapshot read-only) | **CLEAN** (0 filas de chat; 4 perfiles; 10 salas) |

Nada de esto sustituye al manifiesto exacto ni al rehearsal real.

---

## 4. Required input (una acción para desbloquear)

Guardar la captura exacta como `CH01_A52_PRE_STEP2_MANIFEST.json`, con la
salida de `supabase/preflight/ch01_a52_pre_state_manifest.sql` en fase
`pre_step2`:

```json
{
  "manifestVersion": 1,
  "id": "CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE",
  "capturePhase": "pre_step2",
  "projectRef": "uvggszuvxdrdbaaedqyr",
  "capturedAt": "…",
  "migration": "supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql",
  "sections": {
    "tables": [], "columns": [], "constraints": [], "indexes": [],
    "functions": [], "policies": [], "rls": [], "realtime": [],
    "tableGrants": [], "traffic": {}, "triggers": []
  }
}
```

Requisitos de aceptación (los valida el generador):
- `projectRef` exacto y `capturePhase = pre_step2`;
- `exists` booleano en **cada** uno de los 93 objetos del delta;
- payloads completos (`definition`, `owner`, `grants`, `using/withCheck`,
  `replicaIdentity`, `relrowsecurity/relforcerowsecurity`, `definition` de trigger);
- `traffic` explícito (aunque sea `UNSET`).

En cuanto exista, la continuación es automática: validación → reconciliación
de discrepancias → 93/93 → clon exacto → migración → post-manifiesto →
post-verify → privilegios → 7 inyecciones → rollback real →
`schema_diff = EMPTY`.

---

## 5. Remaining owner gates

| ID | Gate | Estado |
|---|---|---|
| B1 | Manifiesto exacto `pre_step2` | **BLOCKED — archivo ausente** |
| B3 | Backup/PITR y punto de recuperación | **PENDIENTE** |
| B4 | Freeze de escrituras (opción A: build/deploy controlado) | **DECISIÓN PENDIENTE** |

---

## 6. Integrity

```
remote_INSERT = 0 · remote_UPDATE = 0 · remote_DELETE = 0 · remote_UPSERT = 0
remote_DDL = 0 · remote_RPC_mutations = 0 · remote_RLS/policy/trigger/realtime_mutations = 0
migrations_applied_remote = 0 · commits = 0 · pushes = 0 · deploys = 0
```

- Sin peticiones al remoto en esta continuación (sólo inspección local).
- Sin uso del pooler de otro proyecto.
- Sin clasificación inventada, sin clon aproximado, sin rollback fabricado.
- HEAD `4634076a`; `public/version.json` sin cambios.

---

## 7. Final gate

| Requisito | Estado |
|---|---|
| `pre_step2_manifest` validado | **FAIL (input missing)** |
| `93/93` clasificados | NOT PERFORMED |
| rehearsal / post-verify / failure injection | NOT PERFORMED |
| rollback generation / rehearsal | NOT PERFORMED |
| gates B3/B4 | PENDIENTES |

```
STEP2_PREFLIGHT_BLOCKED
```

**STOP** — la migración **no** se aplicó y no se autoriza Step 2. Se requiere
`CH01_A52_PRE_STEP2_MANIFEST.json` (id
`CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE`, `capturePhase: pre_step2`) para
reanudar.

> realtime, table grants, triggers, replica identity, notNull/default).

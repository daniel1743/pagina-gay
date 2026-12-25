# CH-01 A5.2 — STEP 2 PREFLIGHT (RESUME) — INFORME DE EVIDENCIA

**Fecha:** 2026-10-20
**Rama:** `integrar-cambios` · **HEAD esperado:** `4634076a`
**Manifiesto usado:** `CH01_A52_PRE_STEP2_MANIFEST.json` (owner-provided, `pre_step2`)
**Alcance:** preflight local/descartable. **Cero mutaciones remotas.**

---

## 1. Validación del manifiesto exacto

| Campo | Esperado | Observado | Resultado |
|---|---|---|---|
| `id` | `CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE` | idéntico | ✅ |
| `projectRef` | `uvggszuvxdrdbaaedqyr` | idéntico | ✅ |
| `capturePhase` | `pre_step2` | idéntico | ✅ |
| `manifestVersion` | `1` | idéntico | ✅ |
| `captureSource` | `supabase/preflight/ch01_a52_pre_state_manifest.sql` | idéntico | ✅ |

**Cobertura del delta: 93/93 objetos, 0 faltantes, 0 ambiguos.**

| Sección | Objetos |
|---|---|
| `tables` | 1 |
| `columns` | 30 |
| `constraints` | 3 |
| `indexes` | 10 |
| `functions` | 9 |
| `policies` | 21 |
| `rls` | 8 |
| `realtime` | 6 |
| `tableGrants` | 4 |
| `triggers` | 1 |
| **Total** | **93** |

No se usó el manifiesto parcial (`complete:false`) ni descubrimiento previo.

---

## 2. Discrepancia `is_conversation_member` — explicación

El manifiesto declara **ausente** `public.is_conversation_member(uuid, uuid)`
(`exists:false`), mientras que el informe previo la daba por **PRESENTE**.

Ambas observaciones son compatibles y la diferencia es de **firma**, no de existencia:

1. La evidencia previa era la ruta PostgREST `/rpc/is_conversation_member`, que **no expone la firma**.
2. El manifiesto consulta `to_regprocedure('public.is_conversation_member(uuid, uuid)')` → **no existe** esa identidad exacta.
3. La policy **pre-existente** `private_messages_member_insert` (capturada con su definición)
   invoca `is_conversation_member(conversation_id)` con **un** argumento. PostgreSQL resuelve y
   valida funciones al crear la policy, por lo que **existe una sobrecarga de 1 argumento**
   (la firma canónica de 2 no existe).

**Consecuencia crítica (defecto D1):** la migración declaraba
`is_conversation_member(uuid, uuid DEFAULT auth.uid())`. Al añadir esa firma con DEFAULT,
la llamada de 1 argumento pasa a ser **ambigua**. Rehearsal reproducible:

```
ERROR: function public.is_conversation_member(uuid) is not unique
SUGERENCIA: Could not choose a best candidate function...
```

La migración **abortaba en Stage F** (primera policy que llama con 1 argumento), es decir,
Step 2 **no era aplicable** sobre el pre-estado real.

### Corrección D1 (local, sin commit)

- Se elimina el `DEFAULT auth.uid()` de la firma canónica (identidad `(uuid, uuid)` intacta).
- Las **7** llamadas de 1 argumento en policies pasan a 2 argumentos explícitos
  (`..., auth.uid()`), incluyendo la policy de receipts.
- La sobrecarga legacy de 1 argumento **no se toca** (queda fuera del delta y del rollback).
- No hay llamadas del cliente a esta RPC (`src/**` = 0 coincidencias), por lo que no hay
  cambio de contrato para la app.

---

## 3. Defecto D2 — ACL declarada vs. ACL real

El delta declaraba `revoke insert,update,delete` sobre **`messages`**, pero:

- `supabaseChatService.js:160` **inserta** y `:201` **actualiza** `messages` directamente por PostgREST.
  Revocar esos privilegios **rompería el chat público**.
- La migración revocaba además sobre **`private_messages`**, cuya ACL **no está capturada**
  en el manifiesto → el rollback no podría restaurarla (drift silencioso).

### Corrección D2 (local, sin commit)

- `messages` se marca `step2Action: 'preserved'` en el delta (ACL intacta; clasificación NOOP).
- Se retira el `revoke ... private_messages` de la migración (mutación no declarada/no capturada).
- Se mantiene la revocación en `conversations`, `conversation_members`, `private_message_receipts`
  (todas capturadas y verificadas).

> Hardening pendiente (follow-up, no bloqueante): capturar la ACL de `private_messages` en un
> manifiesto v2 permitiría revocarla con rollback exacto.

---

## 4. Clasificación exacta 93/93

Ver `CH01_A52_STEP2_DELTA_CLASSIFICATION.md`.

| Clase | Total |
|---|---|
| `CREATED` | 71 |
| `REPLACED` | 6 |
| `PRE_EXISTING_NOOP` | 16 |
| `DROPPED_BY_STEP2` | 0 |

`DROPPED_BY_STEP2 = 0` es correcto: la firma de 8 argumentos de `send_private_message` ya
estaba ausente antes de Step 2 (`exists:false`), por lo que no hay nada que retirar.


---

## 5. Rehearsal descartable (PostgreSQL 17.11)

Clon construido **exclusivamente** desde el manifiesto; verificación de fidelidad contra el
manifiesto del owner **antes** de migrar.

| Etapa | Resultado |
|---|---|
| Fidelidad pre-estado (10 secciones delta, 93 objetos) | **0 diferencias** |
| Aplicación de la migración (transacción única) | **exit 0** |
| Post-verify estructural | **9/9 PASS** |
| Privilegios de perfil (incluye overlay de peor caso) | **11/11 PASS** |
| Inyección transaccional de fallos | **7/7 PASS** |
| Generación de rollback | **exit 0** |
| Aplicación de rollback sobre copia del migrado | **exit 0** |
| `schema_diff` vs manifiesto exacto | **32/32 forward-fix · 0 inesperados** |

Fingerprints SHA-256 del catálogo delta:

- `pre  = 7DD8F387D868FA9B5E76F7F79D7AD54A3BECD553D2515C72789AB96F2B2361FD`
- `post = C97E00C38FBE126582CDE5B6C9A2C5DEDEBE93DFBB6E2B38E5A859A25A660D75`

### 5.1 Post-verify (9/9)

Presencia 93/93 · receipts `REPLICA IDENTITY FULL` · RLS receipts · realtime 6 tablas ·
trigger `profiles_protect_system_fields` · guard `SECURITY INVOKER` con
`PROFILE_PRIVILEGED_FIELD_READONLY` · ACL write revocada en conversations/members/receipts ·
`messages` conserva INSERT/UPDATE · pre-existentes sin cambios.

### 5.2 Privilegios (11/11)

`auth.uid` probe · `role=admin` denegado · `role` sin cambio permitido · `verified` denegado ·
`is_premium` denegado · `display_name` permitido · `profile_visible` permitido · otro usuario 0 filas ·
`anon` 0 filas · INSERT con `role=admin` denegado · `service_role` permitido.

> Overlay documentado: el manifiesto no captura RLS/policies de `profiles`; se aplicó el peor caso
> (RLS habilitada + policies owner-update/insert/select permisivas) para probar la guarda.

### 5.3 Inyección de fallos (7/7)

`early_after_begin` · `mid_ddl_before_stage_b` · `after_backfill_before_d` ·
`after_constraints_before_e` · `after_rpcs_before_f` · `after_policies_before_g` · `before_commit`.

En los 7: la migración **falla cerrada** y el catálogo vuelve **exactamente** al fingerprint pre
(atomicidad de la transacción única).

### 5.4 Rollback y `schema_diff`

Rollback delta-aware generado desde `pre`/`post`:
restaura las 4 policies pre-existentes, ACLs exactas y realtime; retira las 6 policies nuevas,
6 índices, 3 constraints, 9 funciones y el trigger; **no** toca `PRE_EXISTING`.

Diferencias vs. pre (todas forward-fix deliberado, flags destructivos OFF):

| Categoría | N |
|---|---|
| Columnas creadas por Step 2 (no se dropean) | 29 |
| Tabla `private_message_receipts` (no se dropea) | 1 |
| RLS de la tabla receipts | 1 |
| ACL de la tabla receipts | 1 |
| **Inesperadas** | **0** |

---

## 6. Supuestos y riesgos residuales

1. **`is_conversation_member(uuid)` legacy**: su existencia está probada (policy pre-existente
   que la invoca), pero su **cuerpo no está capturado**. El clon lo modela equivalente sin
   `left_at` (la columna no existía). El rollback no lo toca. Si el owner requiere exactitud
   total del cuerpo, hace falta capturarlo en un manifiesto v2.
2. **Columnas no-delta**: tipos reconstruidos desde OpenAPI + contrato local; no afectan a la
   fidelidad de los 93 objetos delta (0 diferencias).
3. **RLS/policies de `profiles`**: no capturadas; los tests usan overlay de peor caso.
4. **ACL de `private_messages`**: sin hardening por falta de captura pre (ver D2).
5. **`anon`/`authenticated` conservan grants legacy de escritura en `messages`**: RLS los limita;
   no se altera para no romper el cliente.

---

## 7. Gates externos

| Gate | Estado |
|---|---|
| **B3** backup/PITR + timestamp de recuperación | **PENDIENTE** |
| **B4** mecanismo de write-freeze (A build/deploy controlado · B revocar escrituras en ventana) | **PENDIENTE** |

---

## 8. Veredicto

```
STEP2_PREFLIGHT_BLOCKED
```

**Motivo:** el artefacto de migración bajo revisión (worktree; **no versionado** — no existe en
HEAD `4634076a`) **no era aplicable** sobre el pre-estado real (ambigüedad de
`is_conversation_member`, demostrada). La corrección D1+D2 está aplicada **solo en el working
tree** y el rehearsal completo sobre el artefacto corregido pasa al 100%, pero **no está
autorizada ni commiteada** (commit/push prohibidos en este encargo).

### Ruta exacta de desbloqueo

1. Owner aprueba el parche D1+D2 (o autoriza commit del mismo).
2. Owner resuelve **B3** y **B4**.
3. Re-ejecutar `node scripts/ch01-a52-step2-run.mjs main` (≈45 s) → debe repetir
   `0 / 9/9 / 11/11 / 7/7 / 32-0`.
4. Solo entonces: `READY_FOR_EXPLICIT_STEP_2_APPLY_AUTHORIZATION`.

---

## 9. Artefactos

| Archivo | Contenido |
|---|---|
| `CH01_A52_PRE_STEP2_MANIFEST.json` | Manifiesto exacto del owner |
| `CH01_A52_POST_STEP2_MANIFEST.json` | Captura `post_step2` del clon migrado |
| `CH01_A52_STEP2_DELTA_CLASSIFICATION.md` | 93/93 clasificados |
| `CH01_A52_STEP2_PREFLIGHT_RESULTS.json` | Resultados, fingerprints y diff |
| `CH01_A52_ROLLBACK_PREVIEW.sql` | Rollback exacto generado |
| `scripts/ch01-a52-step2-run.mjs` | Harness de rehearsal (`pre` / `diag` / `main`) |
| `scripts/ch01-a52-step2-rehearsal.mjs` | Utilidades de clúster/psql/captura |
| `scripts/ch01-a52-classify-delta.mjs` | Clasificador |
| `supabase/preflight/ch01_a52_pre_state_clone.sql` | Pre-estado reconstruido (documentado) |

**Regresión:** 127/127 tests PASS en las 11 suites contratadas.


# FAILURE CODE ANALYSIS · ERROR 2

```
error:    TS2345 en tools/photo-worker/worker.ts(180,53)
símbolo:  JobStore.fail / FailureCode
clase:    PORT_CONTRACT_TOO_NARROW
```

## 1. Localización

| Elemento | Valor |
|---|---|
| Línea reportada | `tools/photo-worker/worker.ts:180` |
| Expresión | `store.fail(action.versionId, action.reason)` |
| Tipo esperado por el puerto | `FailureCode` |
| Tipo recibido | `'upload_expired' \| 'processing_timeout'` |
| Origen del valor | `MaintenanceAction.kind === 'mark_failed'` (`maintenance.ts:31`) |

## 2. `FailureCode` — definición y origen

`src/server/photo/derivative/processor.ts:43`

```ts
/** Vocabulario de fallo de `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md` §F. */
export type FailureCode =
  | 'size_mismatch'
  | 'unsupported_format'
  | 'dimensions'
  | 'derivative_size'
  | 'processing_error';
```

No es una lista abierta. El modelo de seguridad de Storage lo declara
**cerrado**:

> `preserved/photo-upload-producer-preflight-r1-20261029/V2_PHOTO_STORAGE_SECURITY_MODEL_R1.md:204`
> `photo_processing_failed` → `version`, `reason` cerrado
> (`size_mismatch`, `unsupported_format`, `dimensions`, `derivative_size`, `processing_error`)

Es el vocabulario de **fallos de procesamiento**: cosas que están mal en la
foto o en el motor.

## 3. Valor usado por el sweep — origen

`src/server/photo/derivative/maintenance.ts`

```ts
export type MaintenanceAction =
  | { readonly kind: 'mark_failed';
      readonly reason: 'upload_expired' | 'processing_timeout'; ... }
  | { readonly kind: 'delete_object'; ... };

// líneas 134 / 141 / 176
planFail(row.id, 'upload_expired', `pending_upload de ${Math.round(age)} min`);
planFail(row.id, 'processing_timeout', `processing de ${Math.round(age)} min`);
planFail(finding.versionId, 'processing_timeout', finding.detail);
```

Tampoco es un valor improvisado. El diseño del pipeline lo fija:

> `preserved/agent2-backend-blockers-20261027/P0_PROFILE_PHOTO_SERVER_PIPELINE_DESIGN_R1.md:231-232`
> `pending_upload` con `created_at < now() - 2 h` → `failed` (`upload_expired`)
> `processing` con `created_at < now() - 15 min` → `failed` (`processing_timeout`)

Y consta como comportamiento ejecutado en la evidencia de QA congelada:

```
approved/evidence/photo-upload-processing-r1/evidence.json:119
"state=failed error=upload_expired object=400 sweepExit=0"

approved/evidence/photo-upload-processing-r1/evidence.json:161
"kind":"mark_failed","reason":"upload_expired", … ok:true
```

## 4. Todos los consumidores

### 4.1 De `FailureCode`

| Consumidor | Uso |
|---|---|
| `processor.ts` · `ProcessingOutcome.failed.code` | resultado del procesamiento |
| `processor.ts` · `markFailed(deps, versionId, code: FailureCode)` | escritura de fallo de foto |
| `processor.ts` · `JobStore.fail(versionId, reason: FailureCode)` | **puerto de persistencia** |
| `photo-derivative-processor.test.ts:15,148` | tipado de aserciones de test |
| `supabase-io.ts:180` | implementación del puerto: `reason` se infiere de `JobStore` |

### 4.2 Del valor del sweep

| Consumidor | Uso |
|---|---|
| `worker.ts:180` | `store.fail(action.versionId, action.reason)` |
| `worker.ts` · log `sweep.applied` | publica la acción aplicada |
| `tools/photo-worker/e2e.ts:456` | comprueba `process_error === 'upload_expired'` |

### 4.3 De la base

`photo_fail(p_version_id uuid, p_reason text)` en el candidato canónico P1:

```sql
create or replace function public.photo_fail(p_version_id uuid, p_reason text)
...
  update public.profile_photo_versions
     set state = 'failed',
         process_error = left(coalesce(p_reason, 'processing_failed'), 200)
```

`process_error` es `text` sin `CHECK`
(`PHOTO_P1_CANONICAL_CANDIDATE.sql:204`). Es decir: **la base no conoce ninguno
de los dos vocabularios**; guarda lo que reciba, truncado a 200 caracteres.
Prueba adicional: `photo_cancel` escribe `cancelled_by_owner`, un tercer valor
que tampoco está en `FailureCode`.

## 5. Decisión

### ¿Debe ampliarse `FailureCode`?

**No.** `FailureCode` es un vocabulario cerrado por diseño y describe fallos de
la foto o del motor. `upload_expired` y `processing_timeout` no son fallos de la
foto: son cierres por **tiempo**. Meterlos en el union difuminaría la distinción
que el propio modelo de seguridad fija, y obligaría a revisar todos los
consumidores de `FailureCode` para casos que el procesador nunca produce.

### ¿El sweep usa un código equivocado?

**No.** Los dos valores están prescritos por el diseño, ejecutados en QA y
verificados por `e2e.ts`. Sustituirlos por `processing_error` para satisfacer el
tipo cambiaría el valor escrito en `process_error`, invalidaría la evidencia
congelada y perdería diagnóstico (no se distinguiría caducidad de timeout).

### ¿Dónde está el defecto entonces?

En el **contrato del puerto**. `JobStore.fail` es la firma tipada de
`photo_fail(p_reason text)`, un campo de texto compartido por varios escritores.
Declararlo como `FailureCode` describía sólo uno de ellos. El error es correcto:
el puerto estaba más estrecho que la realidad que representa.

## 6. Corrección propuesta

```ts
/** Cierres del planificador de mantenimiento (`maintenance.ts`). NO son fallos
 *  de la foto: la fila se cierra por tiempo, no por lo que contiene. */
export type MaintenanceCloseReason = 'upload_expired' | 'processing_timeout';

/** Lo que el puerto `fail` escribe en `process_error`. */
export type FailReason = FailureCode | MaintenanceCloseReason;

export type JobStore = Readonly<{
  // ...
  fail(versionId: string, reason: FailReason): Promise<boolean>;
}>;
```

- `FailureCode` queda **intacto**: el vocabulario de procesamiento sigue cerrado.
- `MaintenanceCloseReason` queda **cerrado**: no se acepta cualquier `string`.
- El procesador sigue escribiendo sólo `FailureCode` (sus llamadas no cambian).
- El sweep escribe sus dos valores, ahora declarados en el contrato.
- Si el sweep añadiera un tercer motivo, `worker.ts:180` volvería a fallar y
  obligaría a una decisión explícita: el acoplamiento sigue comprobado.

### Por qué no `reason: string`

Sería la solución de una línea, pero borra la garantía que el tipo aporta: el
procesador podría escribir cualquier texto sin que el compilador lo note. El
gate pide no usar `any` como atajo; `string` aquí es el mismo atajo con otro
nombre.

### Por qué no tocar `maintenance.ts`

Su unión de dos literales ya es correcta y se repite en dos sitios del módulo.
Añadir una dependencia `maintenance → processor` sólo para compartirla sería
peor que la duplicación: el compilador ya verifica la compatibilidad en la línea
que importa (`worker.ts:180`). El diff se queda en el contrato del puerto.

## 7. Verificación

| Compilación | Errores |
|---|---|
| baseline | 2 |
| candidato | **0** |

Los 85 tests de foto siguen pasando, incluidos los que afirman el valor exacto
escrito (`asFailed(..., 'size_mismatch')`, `calls.fail`), lo que confirma que el
vocabulario del procesador no cambió.

```
E2_CLASS = PORT_CONTRACT_TOO_NARROW
FAILURE_CODE_UNION_WIDENED = NO
SWEEP_CODE_CHANGED = NO
PORT_CONTRACT_CORRECTED = YES
RUNTIME_EFFECT = NONE (sólo tipos)
```

# APPLIED DIFF

```
gate:      V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
aplicado:  YES (workspace local; sin commit ni push)
```

## 1. Estado final

| Archivo | SHA-256 final | Líneas |
|---|---|---|
| `src/server/photo/derivative/engine.ts` | `aebab990c2e8aef133fb0ccf3a3ee14f4608c7d6b62b8ead5c3fa5f50a2f3438` | LF, 165 |
| `src/server/photo/derivative/processor.ts` | `92cd4ef5d0d571e8cc01b666fab5b6adbaa11c921e640b0bdbd510a38a752394` | LF, 465 |
| `tools/photo-worker/worker.ts` | `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` | sin cambios |

Ambos SHA-256 coinciden exactamente con los obtenidos en la copia temporal del
gate `V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1`.

```
FILES_CHANGED = 2
HUNKS         = 3
+32 / -2
```

## 2. Prueba de que el canonical = baseline + candidato

En una copia temporal se aplicó el candidato en reversa sobre los archivos
actuales:

```
patch -p1 -R -i PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff
→ sha256(engine.ts)    = 381af4824ded7125c9c60cf77c3886f49f49fd583bd62ecaac0a205b9704db14
→ sha256(processor.ts) = ea9a27c5f193a1d80db26e7f7e37de1ca818843a35f77df130043409f95f66a7
```

Son los SHA-256 del baseline registrados en `PRE_APPLY.md`. Por tanto el árbol
actual es exactamente baseline + candidato: no hay ediciones posteriores.

## 3. Diff aplicado

```diff
--- a/src/server/photo/derivative/engine.ts
+++ b/src/server/photo/derivative/engine.ts
@@ -65,12 +65,22 @@
 };
 
 /**
+ * Modos de encaje que la receta puede nombrar. Espejo literal de
+ * `keyof sharp.FitEnum`; no se importa el tipo de sharp (ver cabecera).
+ */
+export type SharpFit = 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
+
+/**
  * Forma ESTRUCTURAL de lo que se usa de sharp. No se importa el tipo real para
  * que el módulo compile sin la dependencia; un `Sharp` auténtico encaja aquí.
+ *
+ * `fit` se declara con los literales reales de `keyof FitEnum`, no con `string`:
+ * `ResizeOptions.fit` sólo admite esos valores, y un `string` genérico hacía
+ * que el contrato local fuese MÁS estricto que la API real de sharp.
  */
 export type SharpLike = Readonly<{
   rotate(): SharpLike;
-  resize(width: number, height: number, options: { fit: string; position: string }): SharpLike;
+  resize(width: number, height: number, options: { fit: SharpFit; position: string }): SharpLike;
   blur(sigma: number): SharpLike;
   webp(options: { quality: number }): SharpLike;
   metadata(): Promise<{
--- a/src/server/photo/derivative/processor.ts
+++ b/src/server/photo/derivative/processor.ts
@@ -49,6 +49,15 @@
   | 'processing_error';
 
 /**
+ * Cierres del planificador de mantenimiento (`maintenance.ts`). NO son fallos
+ * de la foto: la fila se cierra por tiempo, no por lo que contiene. Vocabulario
+ * distinto y cerrado, tomado de `P0_PROFILE_PHOTO_SERVER_PIPELINE_DESIGN_R1.md`:
+ * `pending_upload` caducada → `upload_expired`; `processing` atascada →
+ * `processing_timeout`.
+ */
+export type MaintenanceCloseReason = 'upload_expired' | 'processing_timeout';
+
+/**
  * Fallos que NO se escriben como `failed`: son de infraestructura o de
  * configuración, no de la foto. La fila se queda en `processing` y el escaneo
  * de huérfanos la verá como `stale_processing`. Es preferible una fila stale
@@ -105,13 +114,24 @@
   | { readonly kind: 'forbidden' }
   | { readonly kind: 'transient'; readonly detail: string };
 
+/**
+ * Lo que el puerto `fail` escribe en `process_error`.
+ *
+ * `photo_fail(p_reason text)` guarda texto libre (`left(...,200)`): la base no
+ * distingue ambos vocabularios. El puerto tampoco debe fingir que sólo existe
+ * uno, pero NO se amplía `FailureCode`: ese union sigue siendo el vocabulario
+ * cerrado de fallo de procesamiento. Este alias sólo declara que el mismo
+ * puerto de persistencia recibe también los cierres por tiempo.
+ */
+export type FailReason = FailureCode | MaintenanceCloseReason;
+
 /** Lecturas y escrituras de la base. El procesador no habla PostgREST. */
 export type JobStore = Readonly<{
   loadVersion(versionId: string): Promise<PhotoVersionRow | null>;
   /** Valor de `photo_get_rules()` en crudo; el parseo es del procesador. */
   loadRules(): Promise<unknown>;
   setDerivative(versionId: string, path: string, bytes: number): Promise<SetDerivativeResult>;
-  fail(versionId: string, reason: FailureCode): Promise<boolean>;
+  fail(versionId: string, reason: FailReason): Promise<boolean>;
   /** Respaldo por sondeo cuando el aviso se pierde (NOTIFY no es duradero). */
   listProcessing(limit: number): Promise<readonly string[]>;
 }>;
```

## 4. Confirmación de alcance

| Comprobación | Resultado |
|---|---|
| Sólo dos archivos modificados | SÍ |
| `worker.ts` sin cambios | SÍ (`94b62c64…`) |
| SQL P1 sin cambios | SÍ |
| Storage / QA / Production / Supabase | sin acceso |
| `git commit` / `git push` | NO ejecutados |

```
APPLIED = YES (workspace)
COMMITTED = NO
PUSHED = NO
```

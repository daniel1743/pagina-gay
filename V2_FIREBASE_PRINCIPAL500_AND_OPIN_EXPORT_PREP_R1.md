# V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1

**Gate:** `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1` · **Agente:** AGENTE 1
**Modo:** TARGETED LEGACY EXTRACTION PREPARATION · **Prioridad:** P0_CRITICAL
**Proyecto fuente:** `chat-gay-3016f` (Firebase/Firestore/Auth de V1)
**Fecha de ejecución:** 2026-10-31
**Veredicto:** `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1_QUOTA_BLOCKED`

> **Causa:** Firestore sigue devolviendo `429 RESOURCE_EXHAUSTED / "Quota exceeded."` (plan
> **Spark**, 50.000 lecturas/día). La regla del gate se aplicó literalmente: se preparó el
> extractor resumible, se construyó el corpus OPIN **sin lecturas de Firestore** y se detuvo.
> No se repitieron las decenas de miles de lecturas del censo anterior.
> No se migró nada a Supabase.

---

## 0. Garantías

- **Cero escrituras** en Firebase (Firestore, Auth, Storage, Functions) y en Supabase.
- **Cero** deploys, migraciones, imports o borrados.
- Token OAuth leído de la sesión local del CLI de Firebase ya autenticada; **no** se imprimió
  ni se exportó.
- Artefactos sensibles **fuera de git**, en
  `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo_legacy_exports_R1\`.
- Este markdown **no contiene** correos, hashes de contraseña, tokens, contenidos de mensajes
  privados, listas de UID ni PII en claro.
- Frontend aprobado intacto: **FROZEN_100**.

---

## 1. Resultado requerido

```yaml
PRINCIPAL_MESSAGES_FOUND: "UNKNOWN (BLOCKED_BY_QUOTA)"
PRINCIPAL_LAST500_READY: "BLOCKED_BY_QUOTA"

PRINCIPAL_ANONYMOUS_AUTHORS: "UNKNOWN (BLOCKED_BY_QUOTA)"
PRINCIPAL_REGISTERED_AUTHORS: "UNKNOWN (BLOCKED_BY_QUOTA)"

OPIN_POSTS_SELECTED: "256"
OPIN_COMMENTS_SELECTED: "427"
OPIN_PII_REDACTED_ITEMS: "28"
OPIN_QUARANTINED_ITEMS: "43"        # 8 posts + 35 comentarios

EXPORT_MANIFEST_READY: "YES"
EXPORT_SHA256_READY: "PARTIAL"      # OPIN sí; principal pendiente de cuota

FIREBASE_CHANGED: "NO"
SUPABASE_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
DEPLOY: "NO"
DATA_MIGRATED: "NO"
```

`PRINCIPAL_MESSAGES_FOUND` y los recuentos de autores quedan en **UNKNOWN** por la misma razón
que en el censo: no se midieron, no se estimaron y no se inventaron.

---

## 2. Corpus `principal` — extractor preparado, no ejecutado

**Consulta exacta que ejecutará** (mecanismo determinista, orden de V1):

```
rooms/principal : runQuery
  from: messages
  orderBy(timestamp DESCENDING)
  limit 500
  → se invierte a oldest→newest para preservar el orden de lectura del hilo
```

**Clasificación de autoría** (decisiones del owner aplicadas en código):

| Caso | `author_type` | Supabase | UI |
|---|---|---|---|
| Auth resuelve proveedor no anónimo | `REGISTERED_MAPPED` | vínculo `PENDING_MAPPING` | perfil clickeable |
| Auth resuelve solo `anonymous` | `ANONYMOUS_OR_UNMAPPED` | sin cuenta | snapshot, `profile_clickable: false` |
| UID no existe en Auth (fail-closed) | `ANONYMOUS_OR_UNMAPPED` | sin cuenta | snapshot, `profile_clickable: false` |

**Normalización incluida:**

- `reply` → `{message_id, usable, parent_in_window}`; no se duplica contenido del padre.
- `media` → sólo `{kind, path, content_type, size_bytes}`; nunca binarios.
- Tombstones detectados por `deleted`, `isDeleted`, `type=deleted`, `status=deleted`;
  el contenido se vacía y se conserva la fila para no romper la numeración.
- `data:` URIs de avatar descartados (no portables y falsos positivos de PII).
- Los UID se conservan **sólo** para el mapeo server-side; la nota `privacy` del JSON lo
  declara y no deben exponerse al cliente.

**Resumibilidad:** fases `messages → auth → profiles → assemble → done`, con
`principal500_state.json` persistido tras cada fase. Un `429` escribe
`principal500_export.status.json` con `BLOCKED_BY_QUOTA` y sale con código 2.

**Costo cuando se libere la cuota:** ≤ 500 lecturas de mensajes + ≤ 500 lecturas de perfil
(`users/{uid}`, sólo autores registrados) ≈ **≤ 1.000 lecturas**. No requiere repetir el censo.

---

## 3. Corpus OPIN — export saneado construido

Fuente: dump del repositorio `_auditoria_opin_firebase_supabase/ch01_dryrun` (2026-10-16).
**Cero lecturas de Firestore**, por eso no compite con la cuota.

| Métrica | Valor |
|---|---|
| Posts en el dump | 264 |
| Posts seleccionados | **256** |
| Posts en cuarentena | 8 (sembrados) |
| Comentarios en el dump | 462 |
| Comentarios seleccionados | **427** |
| Comentarios en cuarentena | 35 (17 sobre sembrados, 18 huérfanos) |
| Ítems con PII redactada | **28** |
| Ocurrencias redactadas | 28 |
| Avatares `data:` descartados | 3 |
| Residuos con forma de teléfono | **0** |

**Saneamiento aplicado**

- Patrón: `(\+?56[\s.-]?)?9[\s.-]?\d{4}[\s.-]?\d{4}` → `[REDACTED_PHONE]`.
- Campos eliminados: `likedBy`, `reactions` (listas de UID), `contactValue`.
- Agregados conservados: `likeCount`, `commentCount`, `reactionCounts` (sin UID).
- Autoría histórica: `author_snapshot_only: true`, `profile_clickable: false`,
  `link_to_supabase_user: "PENDING_MAPPING"`. **No se crean cuentas falsas.**

**Diferencia frente al censo:** el censo contó `OPIN_MIGRATABLE: 231` y `OPIN_QUARANTINE: 33`
porque aislaba el contenido con PII. Este gate aplica la decisión del owner —*redactar antes de
importar*—: esos 25 posts y 3 comentarios se conservan con el teléfono sustituido en lugar de
descartarse. De ahí 256/43 en vez de 231/33. No es una contradicción: es la regla de este gate.

**Delta vivo pendiente:** el censo del 2026-10-31 midió 267 posts y 476 comentarios en vivo;
el baseline tiene 264 y 462. Quedan **3 posts y 14 comentarios** sin reconciliar. Se
reconciliarán cuando vuelva la cuota leyendo **sólo** documentos con `createdAt > 2026-10-16`,
no la colección completa.

---

## 4. Artefactos

Todos **fuera del repositorio**, en
`C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo_legacy_exports_R1\`:

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `opin_historical_export_sanitized.json` | 462.535 | `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a` |
| `migration_source_manifest.json` | 6.381 | `e194837bba0f7880d2c9f7a5f22ce0a64de3f9efd46bdde9895234d1694559f1` |
| `principal500_export.json` | — | **no existe** (`BLOCKED_BY_QUOTA`) |
| `principal500_export.status.json` | 260 | estado `BLOCKED_BY_QUOTA`, fase `messages` |
| `principal500_state.json` | 131 | fase `messages`, sin documentos |
| `extract_principal500.mjs` | 12.442 | extractor resumible |
| `build_opin_export.mjs` | 8.448 | constructor OPIN (0 lecturas) |
| `build_manifest.mjs` | 6.139 | generador del manifiesto |

**Uso del extractor**

```bash
node extract_principal500.mjs            # ejecuta o reanuda
node extract_principal500.mjs --status   # estado sin red
node extract_principal500.mjs --reset    # descarta estado
```

Al terminar imprime `PRINCIPAL_LAST500_READY YES`, conteos agregados y el SHA-256 del export.
Nunca imprime contenido ni UID.

---

## 5. Bloqueadores

1. **Cuota de Firestore agotada (Spark).** Es el único bloqueador del corpus `principal`.
   Se libera a medianoche del Pacífico; el extractor está listo y es barato (≤ 1.000 lecturas).
2. **Reconciliación viva de OPIN.** 3 posts y 14 comentarios posteriores al baseline.
   Mismo bloqueador de cuota.
3. **Mapeo de identidad.** `link_to_supabase_user` queda en `PENDING_MAPPING` en ambos
   corpus: el mapeo Auth→Supabase es de otro gate y no se ejecutó aquí.

---

## 6. Plan de reanudación

1. Esperar la ventana de cuota.
2. `node extract_principal500.mjs` → obtiene `principal500_export.json` + SHA-256.
3. Releer **sólo** el delta OPIN (`createdAt > 2026-10-16`), sanear con el mismo patrón y
   regenerar el export.
4. `node build_manifest.mjs` → manifiesto con ambos corpus en `READY` y todos los hashes.
5. Entregar al supervisor. **No migrar** hasta decisión explícita.

---

## 7. Bloque de integridad

```yaml
CODE_CHANGED: "NO"
REPO_FILES_CREATED: "1 (este informe; todo lo demás vive fuera del repo)"
FIREBASE_CHANGED: "NO"
SUPABASE_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
DEPLOY: "NO"
DATA_MIGRATED: "NO"
PII_EXPORTED_TO_MARKDOWN: "NO"
SENSITIVE_ARTIFACTS_OUTSIDE_GIT: "YES"
FRONTEND_STATUS: "FROZEN_100"
VERDICT: "V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1_QUOTA_BLOCKED"
```

**STOP.** No se migra, no se importa, no se borra. Se espera la liberación de cuota y la
decisión del supervisor.

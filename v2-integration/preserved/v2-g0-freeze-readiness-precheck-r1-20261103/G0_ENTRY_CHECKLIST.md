# G0_ENTRY_CHECKLIST

Las condiciones de entrada al `G0_FREEZE`, con su valor **medido hoy** y el criterio exacto para
pasarlas a `YES`.

```
REGLA DURA: G0 sólo puede comenzar cuando ACTIVE_PRODUCT_WRITERS = 0
```

---

## §1 · Tabla

| # | condición | estado hoy | evidencia / criterio para pasar a YES |
|---|---|---|---|
| 1 | `CIAN_WRITER_CLOSED` | **UNKNOWN** | no hay declaración de cierre. Huella de trabajo: `evidence/norms-owner-decision-r1/**`, `evidence/legal-publication-readiness-r1/**`, `evidence/public-copy-sanitization-r1/**` (21:09–21:52 UTC) |
| 2 | `MORADO_WRITER_CLOSED` | **UNKNOWN** | huella: `src/v2/rooms-ports.ts`, `src/routes/_app/ahora.tsx`, `src/routes/_app/opin/*`, `src/contracts/capabilities.json` (21:13–22:22) |
| 3 | `SCOTTX_WRITER_CLOSED` | **UNKNOWN** | huella: `src/routes/_app/perfil.tsx`, `src/routes/_app/personas.tsx`, `src/routes/_app/u/$personId.tsx` (21:42–22:10) |
| 4 | `ANTI_GRAVITY_WRITER_CLOSED` | **UNKNOWN** | sin huella atribuible por mtime. Sigue siendo condición porque el enunciado del gate lo exige |
| 5 | `CANONICAL_TREE_QUIET` | **YES** | sin escrituras desde `2026-11-02 22:22 UTC` (~14 h 46 min al momento del snapshot) |
| 6 | `PRODUCT_TESTS_GREEN` | **NOT_MEASURED** | la suite **no** se ejecuta mientras haya escritores (regla del gate). Comandos listos en `PRE_FREEZE_TEST_MATRIX.md` |
| 7 | `CAPABILITY_MANIFEST_STABLE` | **NO** | `src/contracts/capabilities.json` cambió el `2026-11-02 21:33` (`capabilitiesRevision = r11-rooms-20261102.1`), `scopeRevision = unbound`, `remoteCertification = false` |
| 8 | `QA_GATES_CLOSED` | **NO** | Principal: `PARTIAL / NAMED_CONTRACT_GAPS` (22:56) y `PRINCIPAL500_QA_MIGRATION_CERTIFIED = NO`. Norms: `NORMS_STATUS = P0 / NOT CLOSED` |
| 9 | `PRODUCTION_NOT_TOUCHED` | **YES** | ledger: `PRODUCTION_APPLIED_BY_PROMOTION` = 0 en todas las categorías; `PRODUCTION_PENDING_ITEMS = 13`. Ningún gate previo ejecutó deploy ni SQL de producción |
| 10 | `BACKUP_PROTECTION_CONFIRMED` | **NO** | `TRACKED_FILES = 0` y ninguna copia remota del árbol canónico. Ver `BACKUP_PROTECTION_REQUIREMENTS.md` |
| 11 | `ACTIVE_PRODUCT_WRITERS` | **UNKNOWN** (≠ 0) | no verificable por mtime; exige declaración de los cuatro escritores |

## §2 · Lectura del conjunto

```
YES             = 2   (tree quiet, production untouched)
NO              = 3   (capabilities, QA gates, backup protection)
UNKNOWN         = 5   (4 escritores + ACTIVE_PRODUCT_WRITERS)
NOT_MEASURED    = 1   (tests)
```

**Conclusión:** el gate **no** puede abrir `G0` hoy. No por el árbol (que está quieto), sino porque
**nadie ha declarado el cierre** y porque tres condiciones de contenido están en `NO`.

## §3 · Qué falta exactamente, en orden

1. **Cierre de escritores** (1–4): una línea por agente. Sin esto, `ACTIVE_PRODUCT_WRITERS` sigue en
   `UNKNOWN` y la regla dura no se cumple.
2. **Ventana de quietud declarada** (5→ confirmado): hoy hay 14 h 46 min medidos, pero la quietud
   confirmada exige que los escritores estén cerrados; si no, el silencio es sólo una pausa.
3. **`capabilities.json` estable** (7): que su `capabilitiesRevision` no cambie entre la medición y el
   freeze, y que `remoteCertification` no se quede en `false` sin decisión escrita.
4. **QA gates** (8): Principal y Norms son de otro gate; aquí sólo se registra que **no** están
   cerrados.
5. **Protección de copia** (10): hoy el árbol vive en un solo disco. Ver el documento siguiente.
6. **Tests** (6): se ejecutan **después** del cierre, no antes.

## §4 · Condiciones que NO se exigen para congelar (y por qué)

| condición tentadora | ¿bloquea el freeze? | por qué |
|---|---|---|
| Norms/legal aprobados y publicados | **no** | bloquean el `PUBLIC_SWITCH`, no congelar el árbol. Dependencia registrada en `BLOCKERS.md` §3 |
| Promoción de SQL a producción | **no** | es un gate posterior; hoy está en `PRODUCTION_PENDING` y así debe quedar |
| Preview desplegado | **no** | G1 lo dejó preparado y sin ejecutar; el freeze no despliega |
| Árbol versionado en Git | **no** (pero sí la protección de copia) | `G0_FREEZE != PUSH`. Lo que no se admite es que la única copia sea local |
| Cabeceras HG-03 aplicadas | **no** | `nitro.config.ts` no existe y no hace falta para congelar: el freeze congela producto, y HG-03 se aplica después |

## §5 · Plantilla para declarar el cierre (una línea por agente)

```
CIAN_WRITER_CLOSED          = YES  | declarado por: ____  | UTC: ____  | última escritura conocida: ____
MORADO_WRITER_CLOSED        = YES  | declarado por: ____  | UTC: ____  | última escritura conocida: ____
SCOTTX_WRITER_CLOSED        = YES  | declarado por: ____  | UTC: ____  | última escritura conocida: ____
ANTI_GRAVITY_WRITER_CLOSED  = YES  | declarado por: ____  | UTC: ____  | última escritura conocida: ____
```

Sin esas cuatro líneas firmadas, `ACTIVE_PRODUCT_WRITERS` no puede ser `0` y `G0` no empieza. Un
silencio de 14 horas no es una firma.

## §6 · Cómo se vuelve a medir (sin tocar nada)

```powershell
# 1 · ¿apareció algo nuevo desde el snapshot?
$baseline = [datetime]::Parse('2026-11-02T22:22:00Z').ToUniversalTime()
Get-ChildItem 'v2-integration/approved/src','v2-integration/approved/public','v2-integration/approved/scripts','v2-integration/approved/tools' `
  -Recurse -File | Where-Object { $_.LastWriteTimeUtc -gt $baseline } |
  Select-Object LastWriteTimeUtc, FullName

# 2 · ¿sigue estable el manifiesto de capacidades?
(Get-Item 'v2-integration/approved/src/contracts/capabilities.json').LastWriteTimeUtc
(Get-Content 'v2-integration/approved/src/contracts/capabilities.json' -Raw | ConvertFrom-Json).capabilitiesRevision

# 3 · ¿el árbol sigue igual que lo descrito?
node GENERATE_G0_TREE_MANIFEST.mjs --root 'v2-integration/approved' --out "$env:TEMP\g0recheck"
# comparar tree_hash con 2f05a3be… (el de este pre-check)
```

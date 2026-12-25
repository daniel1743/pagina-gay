# CH-01 A5.2 — ACTUALIZACIÓN DE ARTEFACTOS Y AUTORIZACIÓN (F1)

```
ventana contigua:   NO EJECUTADA
mutaciones remotas: 0
freeze activo:      NO (verify exit 6 · marker ausente)
apply / rollback:   0 / 0
```

**Motivo:** hallazgo de fidelidad `F1` que invalidaba el snapshot post y el rollback
previamente autorizados. Corregido y recertificado localmente.

---

## 1. Hallazgo F1 — default ACL de producción no reproducida en el clon

Producción (`pg_default_acl`, rol `postgres`, schema `public`):

```
TABLES    → postgres, anon, authenticated, service_role = arwdDxtm
FUNCTIONS → postgres, anon, authenticated, service_role = X
SEQUENCES → postgres, anon, authenticated, service_role = rwU
```

El clon de ensayo **no** reproducía esos defaults. Consecuencias si se hubiera abierto la ventana:

| Gate | Efecto |
|---|---|
| `POST DIFF` | Habría fallado: la tabla `private_message_receipts` y las 8 funciones nuevas heredan grants en producción que el manifiesto post no contenía |
| Rollback autorizado | Sus `A52_ROLLBACK_DRIFT` guards comparan ACL post; habrían abortado el rollback en producción |

Además, el diseño inicial de freeze (solo tablas existentes) dejaba abiertas las RPC
`SECURITY DEFINER` nuevas tras el commit (ya recogido en G3 → full-freeze).

---

## 2. Corrección aplicada (local, sin remoto)

1. `supabase/preflight/ch01_a52_pre_state_clone.sql` ahora incluye los `ALTER DEFAULT
   PRIVILEGES` de producción (tables, functions, sequences).
2. Recertificación completa regenerada:

| Gate | Resultado |
|---|---|
| Fidelidad pre-estado | **0** |
| Migración | **exit 0** |
| Post-verify | **18/18** |
| Privilegios | **11/11** |
| Inyección de fallos | **7/7** |
| Rollback generación/ejecución | **0 / 0** |
| `schema_diff` | **32 forward-fix · 0 inesperados** |

3. Snapshot post regenerado: `private_message_receipts` incluye `anon/service_role` con DML y
   `authenticated` sólo `SELECT,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN` (revoke de Stage F);
   las funciones nuevas incluyen `PUBLIC` + los tres roles con `EXECUTE`. Coincide con producción.

---

## 3. Artefactos y hashes vigentes

| Artefacto | SHA-256 | Estado |
|---|---|---|
| Migración `…202608270040…sql` | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` | **sin cambios** |
| Rollback `CH01_A52_ROLLBACK_PREVIEW.sql` | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` | **NUEVO** |
| Post manifest `CH01_A52_POST_STEP2_MANIFEST.json` | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` | **NUEVO** |
| `a52_freeze.sql` | `7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC` | full-freeze |
| `a52_restore.sql` | `EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54` | 123 grants |

---

## 4. Estado de la autorización

La autorización previa fijaba `rollback_sha256=123CFE19…F5DB02B`. Ese artefacto ya no existe:
el rollback vigente es `58935F16…8641428`. Por tanto **la autorización anterior no cubre el
artefacto actual** y la ventana **no se abrió**. La autorización del *modo* full-freeze y del
runbook sigue siendo válida; sólo cambia el hash del rollback.

Los ejecutores (`prod-apply`, `prod-window`) ya fijan el hash nuevo y **abortan** si no coincide.

---

## 5. Frase de autorización actualizada (sustituye a la anterior)

```
AUTORIZO CH-01 A5.2 — CONTIGUOUS WINDOW A
project_ref=uvggszuvxdrdbaaedqyr
migration_sha256=6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6
rollback_sha256=58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428
mode=full-freeze window=15m deadline=8m single_file_psql=true
```

Con esa frase, el comando único es:

```bash
node scripts/ch01-a52-prod-window.mjs
```

---

## 6. Garantías de esta fase

| Acción | Conteo |
|---|---|
| Mutaciones remotas | **0** |
| Freeze activado | **0** |
| Apply / rollback | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Pre-estado producción | **0 diferencias** (14:57Z) |
| Writers activos | **0** (3 muestras) |

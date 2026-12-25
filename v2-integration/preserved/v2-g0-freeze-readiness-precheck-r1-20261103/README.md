# V2 · G0 — Pre-check de entrada al freeze

| campo | valor |
|---|---|
| Gate | `V2_G0_FREEZE_READINESS_PRECHECK_R1` |
| Modo | `READ_ONLY / PRE_FREEZE PREPARATION` |
| Fecha local | 2026-11-03 10:08 (-03:00) · 13:08 UTC |
| Raíz canónica | `v2-integration/approved` |
| HEAD observado | `f2d9d7d1` |
| Gates previos | `G1_PREVIEW_PACKAGE_READY` · `HG03_HEADERS_PACKAGE_READY` (ambos cerrados, no se reabren) |
| Estado | **G0 NO EJECUTADO** |

---

## §0 · Qué es esto y qué no

**Es** el punto de entrada preparado al `G0_FREEZE`: el snapshot de quién está escribiendo, el
inventario real del árbol, el método de hash, las condiciones de entrada y los bloqueadores que hoy
impiden congelar.

**No es** el freeze. No se congela, no se hashea como release, no se commitea, no se pushea, no se
construye, no se despliega. Cualquier cifra de este paquete es:

```
PRE_FREEZE_NON_AUTHORITATIVE
```

Un número de hoy no es un número de release: entre este documento y `G0` puede haber escrituras.

## §1 · Contenido

| archivo | para qué |
|---|---|
| `README.md` | este documento |
| `CURRENT_WRITER_SNAPSHOT.md` | snapshot read-only por superficie, con `POSSIBLE_ACTIVE_WRITER` |
| `CANONICAL_TREE_INVENTORY.md` | total / tracked / untracked / ignorado / modificado |
| `G0_ENTRY_CHECKLIST.md` | las 11 condiciones y cuáles están en NO |
| `FREEZE_HASH_PLAN.md` | script futuro `GENERATE_G0_TREE_MANIFEST` + reglas de exclusión |
| `BACKUP_PROTECTION_REQUIREMENTS.md` | `WHAT_MUST_BE_PROTECTED_BEFORE_FREEZE` |
| `PRE_FREEZE_TEST_MATRIX.md` | comandos exactos, a ejecutar **después** del cierre de escritores |
| `RELEASE_INPUT_MATRIX.md` | G1, HG03, E2E, certificaciones, ledger: READY / PARTIAL / BLOCKED / STALE |
| `BLOCKERS.md` | sólo lo que impide congelar el MVP |
| `STATUS.json` | estado legible por máquina |
| `SHA256SUMS.txt` | integridad del paquete |

## §2 · Los tres hechos que ordenan este gate

**1 · El árbol canónico no está en Git, pero el plan de versionado ya existe.**
`v2-integration/.gitignore` contiene un bloque `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` que
excluye `approved/*` y re-incluye explícitamente `src/`, `public/`, `scripts/`, `docs/`,
`delivery/`, y los archivos de configuración de la raíz. **Nunca se ejecutó el `git add`.**
Resultado medido: `TRACKED_FILES = 0`. Y consecuencia que hay que ver: **`approved/tools/**` y
`approved/evidence/**` quedan fuera de ese plan** — el worker de foto y toda la evidencia no
entrarían en Git ni con `git add -A`. El freeze no es un commit, así que esto no lo bloquea por sí
solo, pero sí cambia qué significa «protegido».

**2 · El árbol lleva ~15 h quieto, pero quieto no es cerrado.**
Última escritura: `2026-11-02 22:22 UTC`. Ahora: `2026-11-03 13:08 UTC`. `CANONICAL_TREE_QUIET = YES`
por mtime. `ACTIVE_PRODUCT_WRITERS = 0` **no se puede afirmar**: exige confirmación de CIAN, MORADO,
SCOTTX y Anti Gravity, y este gate no la tiene.

**3 · El manifiesto de capacidades se movió en la última ventana y no está certificado en remoto.**
`src/contracts/capabilities.json` tiene mtime `2026-11-02 21:33`, `capabilitiesRevision =
r11-rooms-20261102.1`, `scopeRevision = unbound`, `remoteCertification = false`. Congelar hoy
congelaría un manifiesto que se declara a sí mismo sin certificación remota.

## §3 · Freeze ≠ Git ≠ deploy

```
G0_FREEZE != PUSH
G0_FREEZE != DEPLOY
G0_FREEZE != PRODUCTION
G0_FREEZE != PUBLIC_SWITCH
```

`G0_FREEZE` significa exactamente una cosa:

```
un árbol V2 único + quieto + hasheado + reproducible
```

- **No** implica que el árbol entre en Git (eso es una decisión del owner, ruta A o B de G1).
- **No** implica desplegar (G1 dejó el runbook de preview preparado y sin ejecutar).
- **No** toca Producción: el ledger mide `PRODUCTION_APPLIED = 0`.
- **No** es el switch público: Norms y legal siguen `P0 / NOT CLOSED`.

## §4 · Freeze del gate

```
G0_EXECUTED         = NO
FREEZE_DECLARED     = NO
BUILD_EXECUTED      = NO
TESTS_EXECUTED      = NO
PREVIEW_DEPLOYED    = NO
PRODUCTION_CHANGED  = NO
PUSH                = NO
COMMIT              = NO
GIT_ADD             = NO
FILES_DELETED       = NO
BACKUP_CREATED      = NO
PACKAGES_MODIFIED   = NO   (ni G1 ni HG03 ni ninguno de preserved/)
```

Artefactos escritos: **este paquete y nada más**.

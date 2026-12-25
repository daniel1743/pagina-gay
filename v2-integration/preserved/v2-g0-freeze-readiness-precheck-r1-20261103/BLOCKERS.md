# BLOCKERS

Sólo lo que **impide congelar el MVP**. Nada de V2.1, nada de mejoras, nada de deuda estética.

---

## §1 · Bloqueadores reales de `G0`

| id | bloqueador | evidencia | qué lo cierra |
|---|---|---|---|
| **G0-B1** | **`ACTIVE_WRITER`** — cuatro escritores sin declaración de cierre; `ACTIVE_PRODUCT_WRITERS = UNKNOWN` | huellas por mtime en PRINCIPAL, PROFILE/PEOPLE/SAFETY, NORMS, LEGAL, RELEASE (21:09–22:22 UTC). Sin firma de CIAN, MORADO, SCOTTX ni Anti Gravity | una línea de cierre por agente (`G0_ENTRY_CHECKLIST.md` §5) |
| **G0-B2** | **`UNPROTECTED_CANONICAL_TREE`** — 1.130 archivos, 0 en Git, 0 copias fuera del disco | `TRACKED_FILES = 0`, `COPIES_OUTSIDE_PRIMARY_DISK = 0`, 728 archivos que ni un `git clone` recuperaría | copia física (o commit+push) con `tree_hash` idéntico (`BACKUP_PROTECTION_REQUIREMENTS.md`) |
| **G0-B3** | **`STALE_CAPABILITIES`** — el manifiesto de capacidades se movió en la última ventana y no está certificado en remoto | `src/contracts/capabilities.json` mtime `11-02 21:33`; `capabilitiesRevision = r11-rooms-20261102.1`; `scopeRevision = unbound`; `remoteCertification = false` | que el manifiesto quede quieto entre el cierre de escritores y el freeze, y decisión escrita sobre `remoteCertification` |
| **G0-B4** | **`UNRESOLVED_P0_SOURCE_CHANGE`** — Principal sigue en `PARTIAL` y eso significa que su fuente puede moverse | `v2-principal500-opin-canonical-adapter-certification-r1` (22:56) = `PARTIAL / NAMED_CONTRACT_GAPS`; `PRINCIPAL500_QA_MIGRATION_CERTIFIED = NO`; 5 bloqueadores propios (`BLK-QA-FOUNDATION`, `BLK-NO-SQL-CHANNEL`, `BLK-NO-REMOTE-EXECUTOR`, `BLK-RUNNER-FIELDS`, `BLK-OPIN-STATUS`) | cierre de MORADO sobre Principal, o decisión explícita de congelar con esa deuda nombrada |
| **G0-B5** | **`FAILED_TEST = NOT_MEASURED`** — no se sabe si la suite está verde | la matriz de tests no se ejecutó (regla del gate: no medir con escritores activos) | `PRE_FREEZE_TEST_MATRIX.md` ejecutada después del cierre |
| **G0-B6** | **`TOOLCHAIN_GAP` (B-04)** — `bun` no está en PATH y el pipeline lo invoca | `bun --version` → no reconocido; `package.json` usa `bun@1.3.3` | instalar bun 1.3.3, o usar `node_modules/.bin` explícito |

## §2 · Por qué estos y no otros

| candidato descartado | por qué no es bloqueador de `G0` |
|---|---|
| Normas sin aprobar (`NORMS_STATUS = P0 / NOT CLOSED`) | bloquea el **switch público**, no congelar el árbol. Dependencia, no bloqueador |
| Foto en producción (`PHOTO_* = PRODUCTION_PENDING`) | es un gate **posterior** al freeze; hoy está exactamente donde debe estar |
| HG-03 sin aplicar (`nitro.config.ts` no existe) | el freeze congela producto; HG-03 se aplica después, sobre el árbol congelado |
| Preview sin desplegar | `G0_FREEZE != DEPLOY` |
| Deuda de cabeceras/release sin cerrar | es del release, no del árbol |
| Archivos sin trackear en Git | el freeze no exige Git; exige **protección** de copia (G0-B2 cubre lo real) |
| Evidencia antigua, documentos de gates pasados | no impiden congelar |

## §3 · Dependencias registradas (no bloquean `G0`, sí el release)

| id | dependencia | para qué bloquea | estado |
|---|---|---|---|
| **DEP-1** | Normas / legal (`NORMS_RECORDABLE = NO`) | `PUBLIC_SWITCH` y la publicación de `/legal/normas` como texto vigente | `P0 / NOT CLOSED` |
| **DEP-2** | Email/signup (`EMAIL_CONFIGURATION_PENDING`, `PRODUCTION_EMAIL_SIGNUP_SMOKE_PENDING`) | alta de usuario en producción | pendiente |
| **DEP-3** | Trigger de perfil en producción (`PRODUCTION_PROFILE_TRIGGER_PENDING`) | primer alta real | pendiente |
| **DEP-4** | Promoción SQL (13 ítems `PRODUCTION_PENDING`) | producción funcional | pendiente, con ledger |
| **DEP-5** | E2E transversal (**PARTIAL**) | certificación end-to-end de superficies | hay runner de foto + harnesses por superficie |
| **DEP-6** | Principal `PARTIAL` | cierre de la superficie Principal | es además bloqueador G0-B4, porque puede mover fuente |

## §4 · Resumen

```
REAL_G0_BLOCKERS = 6

G0-B1 ACTIVE_WRITER                  (4 escritores sin cierre)
G0-B2 UNPROTECTED_CANONICAL_TREE     (0 tracked, 0 copias)
G0-B3 STALE_CAPABILITIES             (manifiesto movido 21:33, remoteCertification=false)
G0-B4 UNRESOLVED_P0_SOURCE_CHANGE    (Principal PARTIAL, 5 bloqueadores propios)
G0-B5 FAILED_TEST = NOT_MEASURED     (suite no ejecutada a propósito)
G0-B6 TOOLCHAIN_GAP                  (bun ausente en PATH)

BLOCKERS_QUE_NO_LO_SON = Normas/legal · foto-producción · HG-03 · preview · Git
```

De los seis, **ninguno es un defecto de producto demostrado**. Cuatro son de proceso (cierre,
protección, medición, herramienta) y dos son de estado (manifiesto, Principal). Es una diferencia
importante: el árbol **puede** congelarse en cuanto se resuelvan; no hay que arreglar nada dentro de
`src/` para llegar a `G0`.

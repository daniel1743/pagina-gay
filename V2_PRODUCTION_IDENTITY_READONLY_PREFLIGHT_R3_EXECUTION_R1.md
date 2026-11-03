# V2 · PREFLIGHT R3 — REGISTRO DE INTENTO DE EJECUCIÓN (R1)

```
GATE_ID      = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3_EXECUTION_R1
AGENTE       = AGENTE 2 MORADO
MODO         = AUTHORIZED PRODUCTION READ-ONLY EXECUTION
TARGET       = Supabase Production — uvggszuvxdrdbaaedqyr
FECHA        = 2026-10-30
RESULTADO    = BLOCKED — NO SE EJECUTÓ
CAUSA        = NO_AUTHORIZED_CHANNEL_IN_SESSION
```

La autorización del owner es válida y está registrada. **No se ejecutó R3** porque esta sesión
no tiene canal SQL hacia Production: no hay credencial de base disponible y el entorno rechaza
la exploración de credenciales. Se detuvo antes de conectar, que es exactamente lo que el
packet manda hacer cuando falta una precondición.

---

## §1 · PRE-EXECUTION GATE — aprobado

| Paso | Comprobación | Resultado |
|---|---|---|
| 1 | Localización del artefacto | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql` en la raíz del repo |
| 2 | SHA-256 local | `217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457` |
| — | Coincidencia con el hash autorizado | **SÍ** |
| 3 | Tamaño | 26 244 B · 501 líneas |
| 4 | Perímetro read-only | `begin;` (`:89`) → `set transaction read only;` (`:93`, antes de toda consulta) → bloques `SELECT`/`DO` de validación → `rollback;` (`:501`) |
| 5 | Herramienta | `psql (PostgreSQL) 17.11` presente |

```
R3_HASH_MATCH = YES
```

## §2 · RECONFIRMACIÓN DE SEGURIDAD (auditoría estática, archivo sin modificar)

| Propiedad | Valor |
|---|---|
| `begin;` + `set transaction read only;` | presentes, en ese orden, antes de cualquier consulta |
| `DO` blocks | sólo validación (lectura de catálogo); el único aborto es `raise exception` |
| `rollback;` final | presente |
| `DML_MUTATIONS` | 0 |
| `DDL_MUTATIONS` | 0 |
| `AUTH_USER_WRITES` | 0 |
| `STORAGE_WRITES` | 0 |
| `PROSRC_EXTRACTION` | 0 (`md5(prosrc)` y `length(prosrc)`, nunca el texto) |
| Archivo modificado | **NO** |

## §3 · CAUSA DEL BLOQUEO

Para conectar hace falta uno de dos canales, y ninguno está disponible **dentro de esta
sesión**:

1. **Contraseña de base de datos de Production** (Session pooler). No está en el repo por
   diseño — la guarda de secretos del cliente impide que llegue ahí — y pedirla o buscarla no
   es algo que deba hacer un artefacto de lectura.
2. **Token de gestión de Supabase** para el canal alternativo. Tampoco presente.

El entorno rechazó explícitamente la inspección de variables de entorno y de credenciales
guardadas (`[Credential Exploration]`). Es correcto que lo haga: **una autorización de lectura
no convierte al agente en buscador de secretos**. Así que se paró aquí.

```
R3_EXECUTED            = NO
PSQL_EXIT_CODE         = NOT_RUN
READ_ONLY_TRANSACTION_CONFIRMED = YES (en el artefacto; no ejercitada en servidor)
MUTATIONS_EXECUTED     = 0
DDL_EXECUTED           = 0
DML_EXECUTED           = 0
AUTH_WRITES            = 0
STORAGE_WRITES         = 0
PRODUCTION_CHANGED     = NO
```

## §4 · LO QUE FALTA PARA EJECUTAR (una sola vez, por el owner)

En su terminal, desde la raíz del repo. La contraseña se pide de forma interactiva, no se
escribe en el comando y no queda en el historial.

```powershell
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat"

$h = (Get-FileHash -Algorithm SHA256 .\V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql).Hash.ToLower()
if ($h -ne '217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457') { throw "R3_HASH_MISMATCH: $h" }

$uri = 'postgresql://postgres.uvggszuvxdrdbaaedqyr@aws-0-<REGION>.pooler.supabase.com:5432/postgres'

$env:PGPASSWORD = Read-Host -AsSecureString | ConvertFrom-SecureString -AsPlainText
$env:PGSSLMODE  = 'require'

$stamp = (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ')
psql $uri -X -q -v ON_ERROR_STOP=1 -f .\V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql `
  2>&1 | Tee-Object -FilePath ".\R3_OUTPUT_$stamp.txt"

Remove-Item Env:PGPASSWORD
```

`<REGION>` y el host exacto se copian de **Dashboard → Connect → Session pooler** del proyecto
`uvggszuvxdrdbaaedqyr`. El usuario **debe** ser `postgres.uvggszuvxdrdbaaedqyr`.

Después: pasar el archivo `R3_OUTPUT_<UTC>.txt` a la conversación. La salida de R3 no contiene
filas, ni correos, ni claves; aun así, antes de adjuntarla se aplican las reglas de redacción
del packet §H.

## §5 · QUÉ HARÁ EL ANÁLISIS CUANDO LLEGUE LA SALIDA

Sin reinterpretar nada:

1. Verificar que estén **las 17 etiquetas** (`0_TARGET_PROOF` … `14_SUMMARY`); una ausencia es
   `INSTRUMENT_FAILURE`, no PASS.
2. Cerrar **UNKNOWN-02** (bloque 8 → 10: existencia, `tgenabled` y huella del cuerpo) y
   **UNKNOWN-05** (bloques 3/5/14: relaciones).
3. Cerrar **UNKNOWN-03** sólo como superficie (bloque 5), nunca como consumidor.
4. Declarar **UNKNOWN-01** y **UNKNOWN-04** como pendientes de panel de Auth.
5. Mantener `R3_COVERAGE_GAP = COLUMNS_NOT_MEASURED`: las columnas de A1 **no** las responde R3.

## §6 · LÍMITES

- Este registro **no** es evidencia de Production: es evidencia de que se respetó el
  pre-execution gate y de por qué no se conectó.
- `R3_READ_ONLY_CERTIFIED = YES` sigue siendo una propiedad **estática** del artefacto hasta
  que una ejecución real la ejercite en el servidor.
- `PUBLIC_SWITCH = BLOCKED` sin cambios.

---

## OUTPUT

```
R3_HASH_MATCH                   = YES
TARGET_PROJECT_REF              = uvggszuvxdrdbaaedqyr
TARGET_ENV                      = PRODUCTION
READ_ONLY_TRANSACTION_CONFIRMED = YES
PSQL_EXIT_CODE                  = NOT_RUN
R3_EXECUTED                     = NO
R3_BLOCKS_COMPLETED             = 0/17
BLOCK_REASON                    = NO_AUTHORIZED_CHANNEL_IN_SESSION
R3_FULLY_RESOLVES               = 0
R3_PARTIALLY_RESOLVES           = 0
R3_DOES_NOT_RESOLVE             = 5   (los 5 siguen abiertos: nada se midió)
R3_COVERAGE_GAP                 = COLUMNS_NOT_MEASURED
MUTATIONS_EXECUTED              = 0
DDL_EXECUTED                    = 0
DML_EXECUTED                    = 0
AUTH_WRITES                     = 0
STORAGE_WRITES                  = 0
ROLLBACK_DESTRUCTIVE_EXECUTED   = NO
PRODUCTION_CHANGED              = NO
PUBLIC_SWITCH_EXECUTED          = NO
OWNER_DECISIONS_REQUIRED_NOW    = 0
NEXT_TECHNICAL_GAPS             = A. owner must run §4 once and return R3_OUTPUT_<UTC>.txt
                                  B. after output: UNKNOWN-02 / -05 closure, UNKNOWN-03 surface
                                  C. UNKNOWN-01 and UNKNOWN-04 remain Auth-panel dependent
                                  D. R3_COVERAGE_GAP: separate column verifier required

VEREDICTO:
V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3_BLOCKED
```

**STOP.**

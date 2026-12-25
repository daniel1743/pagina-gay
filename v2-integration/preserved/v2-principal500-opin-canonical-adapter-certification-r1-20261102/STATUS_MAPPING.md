# STATUS_MAPPING — tabla explícita `CANONICAL_STATUS → RUNNER_STATUS → ACTION`

Regla de oro: **un status canónico se copia verbatim o se bloquea.** No se
promueve `state` a `status`, no se traduce `pausado` a otra cosa, no se inventa
un valor para los ausentes.

---

## 1 · Tabla canónica

| # | `CANONICAL_STATUS` | Filas | `RUNNER_STATUS` emitido | `ACTION` | Fundamento |
|---:|---|---:|---|---|---|
| 1 | `buscando` | 141 | `buscando` | **IMPORT** | equivalencia 1:1, valor de enum destino |
| 2 | `hablando` | 6 | `hablando` | **IMPORT** | 1:1 |
| 3 | `quiero_mas` | 1 | `quiero_mas` | **IMPORT** | 1:1 |
| 4 | `pausado` | 1 | `pausado` | **QUARANTINE (runner)** | el esquema destino lo admite (migración 038), pero el enum del runner R2 no; se pasa verbatim para que el runner lo bloquee sin pérdida de significado |
| 5 | *(ausente)* | 107 | *(clave omitida)* | **IMPORT con default del contrato** | `status` es `not null default 'buscando'` en destino; el runner aplica el mismo default documentado; no se inventa un valor en el adaptador |
| 6 | cualquier otro | 0 en el corpus | verbatim | **QUARANTINE (runner)** | sin equivalencia segura; nunca se reinterpreta |

Total: **1183 filas** (chat 500 no tienen status; la tabla es sólo OPIN posts).

En este corpus no aparece ningún status distinto de los cinco anteriores
(`buscando`, `hablando`, `quiero_mas`, `pausado`, ausente). La fila 6 queda
definida y cubierta por la prueba sintética `C04`/`F01` (`raro`).

---

## 2 · Por qué `state` no se convierte en `status`

`state` es **ciclo de vida**, no intención:

| `state` | Filas | Significado | ¿Se emite como status? |
|---|---:|---|---|
| `EXPIRED` | 241 | el objeto expiró | **NO** |
| `NO_EXPIRY` | 3 | sin vencimiento | **NO** |
| `ACTIVE` | 12 | registro activo hoy | **NO** |

Promover `ACTIVE → active` o `EXPIRED → expired` inventaría una intención que
el usuario nunca declaró y, en el caso de `ACTIVE`, publicaría como “activo”
un post sin status. El adaptador lo conserva como `legacy_state`.

Cruce real `status × state`:

| status | EXPIRED | NO_EXPIRY | ACTIVE |
|---|---:|---:|---:|
| (ausente) | 104 | 3 | 0 |
| `buscando` | 130 | 0 | 11 |
| `hablando` | 5 | 0 | 1 |
| `quiero_mas` | 1 | 0 | 0 |
| `pausado` | 1 | 0 | 0 |

El estado `EXPIRED` aparece incluso en filas con status `buscando` (130), lo
que confirma que `status` y `state` son ejes distintos y no intercambiables.

---

## 3 · Modo estricto (alternativa conservadora)

`--strict-status` no omite el status ausente: emite un marcador explícito
`__ABSENT_STATUS__` que el runner rechaza.

| Modo | Importables | Cuarentena | Duplicados |
|---|---:|---:|---:|
| por defecto (reproduce el preliminar) | **1182** | **1** | 0 |
| `--strict-status` | **1075** | **108** (107 ausentes + `pausado`) | 0 |

El modo por defecto es el que se certifica porque reproduce exactamente el
baseline acordado y porque el valor de fallback coincide con el default de la
columna destino. El modo estricto queda disponible si el owner prefiere no
publicar los 107 posts sin status hasta decidir su tratamiento.

---

## 4 · Evidencia en el plan real

```text
status:buscando     248   (141 canónicos + 107 por default)
status:hablando       6
status:quiero_mas     1
status:pausado        1   -> operación quarantine, error INVALID_STATUS
```

Fila en cuarentena (identificada sin imprimir contenido):

```text
DATASET                 = opin_post
LEGACY_ID (sha256[:16])= f66b8720e796b243
IDEMPOTENCY_KEY (hash) = 9cba87dc353abafa
REASON                  = UNSUPPORTED_STATUS ("pausado")
RUNNER_ERROR            = INVALID_STATUS
CONTENT_PRINTED         = NO
```

---

## 5 · Contraste con el adaptador concurrente rechazado

El artefacto concurrente (`EXTERNAL_ADAPTER_SNAPSHOT.mjs`) sí promueve
`state`:

```js
STATE_MAP = { EXPIRED: 'expired', ACTIVE: 'active' }
```

Con los datos reales eso convertiría 104 posts sin status en `expired`
(importables), 3 `NO_EXPIRY` en cuarentena, y ninguno quedaría con el default
`buscando`. El resultado deja de reproducir el baseline (1182/1) y publica una
intención no declarada. Por eso se rechazó para certificación (ver
`ADAPTER_AUDIT.md`).

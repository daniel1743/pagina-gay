# TRANSFORM_PRINCIPAL_ONLY — transformación exacta

Objetivo: producir **sólo** el input de chat para Principal500 y un input OPIN
vacío válido, sin reabrir la certificación del adaptador.

---

## 1 · Comando ejecutado

```bash
node <PACKAGE_R1>/CANONICAL_TO_RUNNER_ADAPTER.mjs \
  --chat  <...>/chactivo_legacy_exports_R1/principal500_export.json \
  --opin  <...>/chactivo_legacy_exports_R1/opin_historical_export_sanitized.json \
  --out-dir <...>/chactivo_legacy_exports_R1/principal_only_runbook_r2/final
```

- Adaptador: SHA `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d`.
- El adaptador verifica por sí mismo el SHA de ambos exports y aborta si no
  coinciden. **No se usó `--skip-sha-check`.**
- No se usó `--strict-status` (no aplica: no se importa OPIN).
- No hubo red, SDK, SQL ni mutación remota.

El adaptador escribe dos salidas:

| Salida | Uso en este runbook |
|---|---|
| `final/runner-input.chat.principal500.json` | **sí** (500 filas) |
| `final/runner-input.opin.sanitized.json` | **no** (contiene 256+427 filas OPIN) |

---

## 2 · Hashes de la transformación

```text
chat transformado   302256 B  sha256 1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368
OPIN completo       375839 B  sha256 0ceb234bbc80ad28b0ca338c2fb676f834740ac51f053b2e2b709ee898ccbfc0
reporte               1801 B  sha256 69958bcd1f4e3e9eb8183bd5a9c81313b3cdae30d6c1724980328b29072d625e
```

El chat transformado es **byte-idéntico** al de la certificación R1
(`adapter_certification_r1/final/runner-input.chat.principal500.json`). La
transformación es determinista: repetirla produce el mismo SHA.

---

## 3 · Input OPIN vacío (obligatorio)

Se creó un archivo separado:

```bash
printf '[]\n' > <...>/final/runner-input.opin.empty.json
```

```text
bytes   3   (5B 5D 0A)
sha256  37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570
```

### Por qué un array raíz y no un objeto vacío

El runner R2 normaliza las entradas con `collectRows(raw, keys)`. Su última
línea es:

```js
if (selected.length > 0) return selected.map(unwrapDocument);
return [value];
```

Consecuencias:

| Entrada OPIN | Filas que ve el runner | Resultado |
|---|---:|---|
| `[]` | **0** | 500 source / 500 insert / **0 quarantine** |
| `{"posts": [], "comments": []}` | **1** (fila fantasma: el objeto entero) | 501 source / 500 insert / **1 quarantine** `INVALID_*` |
| output OPIN completo | 683 | importaría OPIN — **prohibido** |

La fila fantasma no es un mensaje ni un post: es el objeto contenedor tratado
como fila. Por eso el `--validate` inicial con `{"posts":[],"comments":[]}`
devolvió `501 / 1`. **No se modificó el runner**; se corrigió la entrada.

Cualquier verificación futura debe confirmar:

```text
HEAD del archivo OPIN  = [
sha256                 = 37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570
opin.posts             = 0
opin.comments          = 0
```

---

## 4 · Invariantes del corpus transformado

| Invariante | Valor |
|---|---:|
| Filas chat | 500 |
| `room_id` | `principal` (500/500) |
| Respuestas usables | 33 |
| Respuestas resueltas en el corpus | 33 |
| Respuestas sin resolver | 0 |
| Autores distintos | 201 |
| Referencias de media | 0 |
| PII findings | 0 |
| `contact_value` emitido | **NO** |
| Cuentas / UUIDs creados | 0 / 0 |

---

## 5 · Lo que no se hizo en la transformación

- No se re-extrajo nada de Firebase.
- No se alteró ningún export canónico.
- No se adaptó OPIN para importarlo.
- No se inventaron campos, autores ni IDs.
- No se ejecutó el runner en modo `--execute`.

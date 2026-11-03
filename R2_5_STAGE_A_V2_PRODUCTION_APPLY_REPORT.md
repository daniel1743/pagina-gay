# CHACTIVO V2 — R2_5 Stage A V2 Production Apply

**STOP_PRESTATE_FINGERPRINT_MISMATCH_NO_INVOCATION.**

El preflight REPEATABLE READ READ ONLY de `2026-10-24T00:50:49.592209+00:00` confirmó el proyecto `uvggszuvxdrdbaaedqyr`, TLS `verify-full`, catálogo `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da4` y cero mutaciones. Sin embargo, los fingerprints V3 no coinciden con el estado certificado de R2_4:

| Función | Esperado | Observado |
|---|---|---|
| `respond_private_request` | `7368c225bb0ead5a5c8b6ca079fd91afa19d40c8243849bf23d5bde0c66e15cc` | `39e22f9dba685833f0bd5e6e9100c837d8d945e3e76707f967fa969d76b884d6` |
| `send_private_message` | `7e073354a47c1af5277f03ae6da56ce76866d269d311d838f34e068fc920cbba` | `87ac9fde3b110f505e71a1781a864a931e88eadfb1f173234d0576bc91fb7f02` |
| `send_private_request` | `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad` | `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad` |

La regla del packet exige abortar antes de invocar V2. **Invocaciones V2: 0; autorización consumida: no; rollback: no; mutaciones productivas: 0.** No se editó el candidato ni se sustituyeron hashes.

El candidato sigue siendo `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql`, 8032 bytes, SHA-256 `f707d012597e878c6162061c61f1463349b501187b8b3439c05fdf106fa2dc49`. Cualquier continuación requiere reconciliar el drift de fingerprints y una nueva autorización; no se emite `R2_5_STAGE_A_APPLIED` ni ningún estado de producción lista.

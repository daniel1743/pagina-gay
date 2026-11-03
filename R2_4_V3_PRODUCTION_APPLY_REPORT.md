# CHACTIVO V2 — R2_4 V3 Production Apply Report

Owner: Daniel · Proyecto `uvggszuvxdrdbaaedqyr` · modo `AUTHORIZED_SINGLE_PRODUCTION_APPLY`.

## Resultado

**R2_4_APPLIED; R2_4_POSTSTATE_PASS; R2_4_RPC_RUNTIME_DEBT_CLOSED; R2_4_DIRECT_DML_BYPASS_CLOSED; READY_FOR_NEXT_R2_SECURITY_GATE.** Daniel autorizó exactamente una ejecución del candidato V3. El preflight fresco pasó y el archivo original se invocó una vez, con exit code 0. La conexión independiente posterior confirma persistencia y el delta esperado. Rollback=0; reintentos=0.

No se emiten `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` ni `PRODUCTION_READY`. QA HTTP/Auth/JWT positiva productiva y otros gates de privacidad permanecen fuera de este apply.

## Artefacto y transporte

Archivo ejecutado: `R2_4_COMBINED_RPC_DML_EXECUTABLE_V3.sql`, 15.828 bytes, SHA-256 `e26a831cb3cfae2e906b0721b62e66f1dee235a99a981145df31279117ce22cd`. Se usaron exactamente esos bytes, sin wrapper, transformación o regeneración. Rollback V3: 10.536 bytes, SHA-256 `d5503f3caf8b1277f18a00f8e26516622194801312dc8f44c1ec266614162c19`, no autorizado ni ejecutado.

Proyecto confirmado por HTTPS. libpq usó hostname exacto del pooler, `sslmode=verify-full` y CA oficial SHA-256 `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`. No se exportaron credenciales, crearon fixtures o invocaron RPC de negocio con datos productivos.

## Preflight fresco

Captura REPEATABLE READ READ ONLY: `2026-10-23T15:54:49.877934+00:00`; catálogo SHA-256 `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`. OIDs y versión coincidieron con los guards. Fingerprints V3 antes:

- `send_private_request`: `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad`
- `respond_private_request`: `7368c225bb0ead5a5c8b6ca079fd91afa19d40c8243849bf23d5bde0c66e15cc`
- `send_private_message`: `7e073354a47c1af5277f03ae6da56ce76866d269d311d838f34e068fc920cbba`

R2_1, public.users P0, R2_2, R2_3, B01, profiles F1, políticas, constraints, índices, triggers y privilegios preexistentes pasaron las guardas del candidato.

## Ejecución y postestado

La ejecución comenzó `2026-10-23T15:55:04.396487+00:00`, terminó `15:55:07.234921+00:00`, exit code 0. stdout SHA-256 `7eb70257593da06f682a3ddda54a9d260d4fc514f645237f5ca74b08f8da61a6`; stderr vacío SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.

La recaptura independiente read-only de `2026-10-23T15:55:14.400771+00:00` obtuvo catálogo SHA-256 `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da4`. El cambio corresponde al delta R2_4; el candidato confirmó invariantes ajenas.

Fingerprints V3 después:

- `respond_private_request`: `39e22f9dba685833f0bd5e6e9100c837d8d945e3e76707f967fa969d76b884d6`
- `send_private_message`: `87ac9fde3b110f505e71a1781a864a931e88eadfb1f173234d0576bc91fb7f02`
- `send_private_request`: `955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad` (sin cambio)

Privilegios efectivos después: anon y authenticated no tienen INSERT/UPDATE/DELETE en `private_requests` ni INSERT en `private_messages`; authenticated conserva UPDATE/DELETE de `private_messages`; postgres y service_role conservan sus privilegios. R2_1, public.users P0, R2_2, R2_3, B01 y profiles F1 permanecen preservados en el alcance cotejado.

## Cierre

Apply V3=1; reintentos=0; rollback=0; mutaciones productivas=1 transacción delimitada. No se ejecutaron fixtures, RPC de negocio, R2_5, R3, frontend, Auth, Storage, Realtime, commit, push o deploy. Cualquier rollback requiere una autorización nueva y separada de Daniel.

**Estados:** `R2_4_APPLIED`; `R2_4_POSTSTATE_PASS`; `R2_4_RPC_RUNTIME_DEBT_CLOSED`; `R2_4_DIRECT_DML_BYPASS_CLOSED`; `READY_FOR_NEXT_R2_SECURITY_GATE`.

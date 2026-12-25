# CHACTIVO V2 — R2_5 Safe Read Harness Report

## Resultado

**R2_5_BLOCKED_BY_CALLER_MIGRATION.** Daniel aprobó `SAFE_READ_GATEWAY`. La recaptura productiva REPEATABLE READ READ ONLY confirmó el catálogo vigente y se diseñaron las superficies seguras de perfiles, presencia derivada, discovery y bloqueo. Producción no fue modificada.

## Recaptura

Proyecto `uvggszuvxdrdbaaedqyr`, captura `2026-10-23T17:31:43.876526Z`, catálogo SHA-256 `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da`, TLS `verify-full`. R2_1, public.users P0, R2_2, R2_3, R2_4, B01 y F1 permanecen preservados.

## Diseño y callers

El gateway seguro usa allowlists server-side para perfiles, una superficie derivada de presencia (`ACTIVE_NOW`, `ACTIVE_RECENTLY`, `NO_STATUS`) y un predicado bilateral común de bloqueo. Elimina la dependencia de `profile_visible` omitida y evita exponer `last_seen_at`, `in_private_with` o presencia raw.

El inventario confirmó callers soportados que todavía consumen `profiles` y `room_presence` directamente para hidratación, discovery y presencia. Esos callers requieren adapters/payload migration. No se modificó frontend ni código productivo; tampoco se revocó el acceso raw.

## QA aislada

La arquitectura y sus controles negativos quedaron documentados, pero la matriz end-to-end de safe surfaces no se certifica aún: el harness local necesita implementar las vistas/RPC derivadas y adaptar los payloads de callers dentro del entorno temporal. Fixtures productivos, Auth/JWT, RPC productivos y mutaciones remotas fueron cero.

## Próximo paso

Construir en el cluster temporal las proyecciones y adapters, ejecutar la matriz completa de perfiles/presencia/discovery/bloques/chat histórico y repetir regresiones R2_1–R2_4. Sólo después preparar un candidato ejecutable. No se inicia R3.

**Estados:** `R2_5_SAFE_READ_ARCHITECTURE_APPROVED`; `R2_5_BLOCKED_BY_CALLER_MIGRATION`.

No se emiten `R2_5_SAFE_READ_ISOLATED_QA_PASS`, `R2_5_CONTAINMENT_DESIGN_READY`, `R2_5_APPLIED`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` o `PRODUCTION_READY`.

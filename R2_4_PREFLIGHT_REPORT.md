# Chactivo V2 — R2_4 Direct DML and Consent Preflight

Owner Daniel · Fecha 23-10-2026 · Proyecto `uvggszuvxdrdbaaedqyr` · Modo STRICT_READ_ONLY_REVIEW_PLUS_ISOLATED_PREFLIGHT.

## Resultado

**R2_4_BLOCKED_BY_RPC_RUNTIME_DEBT.** La captura fresh REPEATABLE READ READ ONLY (2026-10-23T14:36:54.678763+00:00) y la QA aislada demuestran bypasses DML y reproducen 42702/23514. Producción no fue modificada.

`private_requests` permite insertar aceptación caller-supplied, reescribir identidad/estado y borrar; `private_messages` permite insertar `author_id` ajeno; conversations/memberships/receipts directos están denegados. Los callers del workspace usan RPC, pero los grants no reflejan ese contrato.

R2_1, public.users P0, R2_2, R2_3 y B01 permanecen preservados. No se emiten R2_4_APPLIED, R2_4_COMPLETE, R2_COMPLETE, PRIVATE_CHAT_READY o PRODUCTION_READY.

## Siguiente paso

Preparar un packet separado para reparar y ensayar los RPC; después evaluar la revocación mínima de DML. No se generó SQL ejecutable ni se invocó RPC productivo.

Entregables: inventario, callers, matriz DML, máquina de estados, revisión RPC, reporte 42702, QA aislada, diseño y este informe. Evidencia privada: `C:\Users\Lenovo\AppData\Local\Temp\chactivo-v2-r2-4-preflight-20261023`.

**Estado: R2_4_BLOCKED_BY_RPC_RUNTIME_DEBT.**

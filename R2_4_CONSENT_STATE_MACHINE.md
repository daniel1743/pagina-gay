# R2_4 — Consentimiento observado

Captura: **2026-10-23T14:36:54.678763+00:00**. `private_requests.status` admite `pending`, `accepted`, `declined`, `cancelled`, `blocked`; `rejected` es inválido por CHECK.

`send_private_request` crea pending y `respond_private_request` pretende aceptar o declinar. La aceptación llama primero a `get_or_create_direct_conversation` y la QA reproduce `42702`; el rechazo intenta `rejected` y devuelve `23514`. La transición segura debe ser pending→accepted/declined/cancelled, con identidad inmutable y conversación/membresía atómicas.

La policy de INSERT sólo ata `from_user_id` a `auth.uid()` y permite caller-supplied `status`/`conversation_id`; la policy UPDATE permite reescrituras de campos. La matriz aislada confirmó fabricación de aceptación, reescritura de sender, cambio de estado y DELETE directo. No hay `expired` en el CHECK.

**Conclusión:** la máquina actual no resiste DML directo y el flujo RPC requiere reparación antes de revocar grants.

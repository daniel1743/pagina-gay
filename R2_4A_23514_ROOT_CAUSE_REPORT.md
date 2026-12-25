# R2_4A — Root cause of SQLSTATE 23514

`respond_private_request(..., false)` escribía `status = 'rejected'`. La constraint fresca `private_requests_status_check` sólo admite `pending`, `accepted`, `declined`, `cancelled` y `blocked`. Por tanto, el estado rechazado es una contradicción de la lógica RPC con el contrato de estados vigente, no una constraint que deba debilitarse.

La reparación cambia únicamente ese literal a `declined`, conserva la constraint y mantiene la transición atómica de la solicitud. La prueba aislada confirmó `declined`, que una segunda respuesta produce `REQUEST_NOT_PENDING` y que no queda una notificación parcial. No se ejecutó ni se preparó ningún cambio de constraint.

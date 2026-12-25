# R2_4 — Revisión de UPDATE/DELETE de private_messages

El escaneo del workspace no encontró llamadas directas `.update()` o `.delete()` sobre `private_messages`. El servicio privado usa `send_private_message` y RPCs de receipts; las consultas directas observadas son SELECT/Realtime. No se halló un flujo de edición, borrado lógico, moderación o retención que dependa de privilegios cliente directos en el alcance revisado.

La decisión de esta preparación conserva UPDATE y DELETE para `anon`/`authenticated`, porque el packet exige preservar la superficie por defecto y no ampliar el candidato sin una decisión explícita. La contención certificada revoca únicamente INSERT de `private_messages`; el análisis de edición/borrado queda separado para un packet posterior.

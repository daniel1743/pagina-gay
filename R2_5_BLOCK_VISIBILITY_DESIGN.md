# R2_5 — Block Visibility Design

`blocks` conserva ownership derivado de `auth.uid()`, self-block denegado, duplicados idempotentes y DELETE sólo del blocker. Un predicado bilateral único debe reutilizarse en perfiles, presencia, discovery y recomendaciones.

Bloquear oculta mutuamente las superficies live, pero preserva conversación, mensajes y autoría histórica. No elimina membresías ni reanima solicitudes tras unblock. R2_4 ya impide nuevas solicitudes y mensajes y se conserva.

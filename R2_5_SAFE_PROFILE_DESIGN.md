# R2_5 — Safe Profile Design

Usar una vista segura o RPC trusted con columnas explícitas, `is_active AND profile_visible` y exclusión bilateral por `blocks`. El perfil propio puede tener una superficie separada autenticada para campos privados necesarios. Nunca proyectar `role`, estados de moderación, timestamps internos o campos privados a otros usuarios.

La tabla raw `profiles` permanece fuente interna. Los callers actuales usan lecturas directas y requieren adapter/payload migration antes de revocar ese acceso. No se generó SQL productivo.

# R2_5 — Discovery Privacy Design

Discovery debe consumir la misma superficie segura de perfiles y el mismo predicado bilateral de block. Debe excluir `profile_visible=false`, pares bloqueados en ambas direcciones y cualquier join raw de presencia. Los usuarios visibles y no bloqueados permanecen incluidos según la allowlist pública.

Los callers actuales de people/profile usan relaciones raw; requieren adaptación antes de retirar acceso. No se inventó una nueva consulta productiva.

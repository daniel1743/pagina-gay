# ACTOR MATRIX — actores sintéticos

```
run: 20261103162900
target: QA lbabocnkvdxjuddbaarn
```

## 1. Identidades

| Actor | Rol | UUID | Email sintético | Elegible |
|---|---|---|---|---|
| `PHOTO_OWNER_A` | dueño de la foto | `a9683bed-0ec7-4620-b564-682022104469` | `bgqa-20261103162900-a@example.invalid` | `true` |
| `PHOTO_VIEWER_B` | viewer que pide/recibe grant | `7bfc177a-b3e6-4fcc-81aa-c52f9c67fab7` | `bgqa-20261103162900-b@example.invalid` | `true` |
| `UNRELATED_C` | control de aislamiento | `f66a8715-75c9-4c80-83f0-9d617b84ba93` | `bgqa-20261103162900-c@example.invalid` | `true` |

Ninguno es un usuario real. Los tres se crearon con
`POST /auth/v1/admin/users`, se les dio perfil (`profiles`) y onboarding
(`onboarding_accept_policy_age` + `onboarding_complete`), y se borraron al
final (auth 404 en los tres).

## 2. Fotos

| Actor | Origen | Versión | Buckets/objetos |
|---|---|---|---|
| A | **pipeline real**: `photo_begin_upload` → PUT privado → `photo_activate` → `processPhotoJob` → `photo_set_derivative` → `ready` | `f3405324-1ed4-4c69-852a-6df8fd3e9ba8` | `profile-original/a9683bed…/0fa209fa…/original.jpg`; `profile-blurred/a9683bed…/0fa209fa…/blurred.webp` |
| B | fila `ready` sembrada por SQL (sin objeto), sólo para cumplir `is_eligible` | fila sintética | ninguna |
| C | fila `ready` sembrada por SQL (sin objeto), sólo para cumplir `is_eligible` | fila sintética | ninguna |

Sólo la foto de A se usa en los casos. B y C no tienen original propio en
Storage: son fixtures de elegibilidad.

Fixture de A: JPEG 960×720, **458 386 B**,
SHA-256 `c272c01b17a2bca1582a3d8b2a7e05a58323c20c189476f6bf7644b0f92c58b6`.
El procesador real generó `blurred.webp` (1 974 B en el run) y
`photo_set_derivative` la dejó `ready`.

## 3. Relaciones

| Relación | Inicio | Durante | Final |
|---|---|---|---|
| A → B (bloqueo) | no | caso 3: bloqueado; caso 5: desbloqueado | no |
| B → A (bloqueo) | no | caso 4: bloqueado; desbloqueado tras el caso | no |
| C ↔ A/B | ninguna | ninguna | ninguna |

Estado de `blocks` al final: **0**.

## 4. Grants sintéticos

| Grant | Caso | Estado final antes de cleanup |
|---|---|---|
| `90c9a220-283a-4b76-9499-aac626c21e34` (A→B) | 2 | `invalidated/blocked` (rev. 3) |
| `3c46fc49-40f7-46dc-b826-c2fe8c105e59` (A→B) | 4 | `invalidated/blocked` (rev. 3) |
| `d025b2fd-f034-45e5-973c-ef656f2ba022` (A→B) | 6 | `granted` (válido) |

Los tres se eliminaron en el cleanup. C nunca tuvo grant.

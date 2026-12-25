# UNBLOCK / RE-GRANT AUDIT — casos 5 y 6

```
run: 20261103162900
```

## 1. Caso 5 — desbloquear no resucita

Secuencia:

1. Caso 2 creó el grant `90c9a220-283a-4b76-9499-aac626c21e34` (rev. 2, `granted`).
2. Caso 3 insertó A→B; el trigger lo pasó a `invalidated/blocked` (rev. 3).
3. Caso 5 ejecutó `safety_unblock(B)` de A.

| Comprobación | Antes del unblock | Después del unblock |
|---|---|---|
| `photo_authorize_original(foto, B)` | 400 `NOT_AUTHORIZED` | **400 `NOT_AUTHORIZED`** |
| `photo_reveal_requests.state` | `invalidated` | **`invalidated`** |
| `invalidated_reason` | `blocked` | **`blocked`** |
| `revision` | 3 | **3** (no cambia) |
| Evento nuevo | — | ninguno |

Motivo estructural:

- `invalidated` es **terminal** en la máquina de estados;
- el trigger de invalidación está en `INSERT` de `blocks`, **no** en `DELETE`;
- `safety_unblock` sólo borra la fila de `blocks`; no toca solicitudes;
- por tanto, quitar el bloqueo no puede devolver un grant que ya fue anulado.

Un segundo desbloqueo (caso 4, B desbloquea A) mostró el mismo resultado sobre
el grant `3c46fc49-40f7-46dc-b826-c2fe8c105e59`: sigue `invalidated/blocked`,
rev. 3, y authorize sigue en 400.

## 2. Caso 6 — grant nuevo y explícito

Tras el desbloqueo, B volvió a pedir y A volvió a conceder:

| Paso | Resultado |
|---|---|
| `photo_request_reveal(A, foto)` | 200 `pending`, **fila nueva** `d025b2fd-f034-45e5-973c-ef656f2ba022` |
| `photo_respond_reveal(grant)` | 200 `granted`, rev. 2 |
| `photo_authorize_original(foto, B)` | 200, 1 fila |
| URL firmada + GET | 200, 458 386 B, hash == fixture |

La fila nueva tiene ID **distinto** de las dos invalidadas
(`90c9a220…`, `3c46fc49…`). No se reutiliza ni se revive la fila vieja: el
producto exige una petición y una concesión nuevas.

Esto también confirma que los índices parciales no bloquean el flujo:
`photo_reveal_one_pending` / `photo_reveal_one_granted` sólo miran filas
`pending`/`granted`; las invalidadas quedan fuera.

## 3. Lectura de seguridad

- Revocar por bloqueo es **definitivo** para los grants existentes.
- Volver a conceder es una acción **explícita** del dueño, no un efecto
  colateral del desbloqueo.
- Un atacante que fuerce block/unblock no recupera acceso; necesita que el
  dueño conceda de nuevo.

## 4. Estados finales antes del cleanup

| Solicitud | Estado | Rev. |
|---|---|---:|
| `90c9a220…` (caso 2) | `invalidated/blocked` | 3 |
| `3c46fc49…` (caso 4) | `invalidated/blocked` | 3 |
| `d025b2fd…` (caso 6) | `granted` | 2 |

Las tres se eliminaron en el cleanup (junto con sus 11 eventos).

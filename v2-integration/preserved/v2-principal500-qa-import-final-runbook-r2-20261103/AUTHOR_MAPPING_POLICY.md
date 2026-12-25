# AUTHOR_MAPPING_POLICY — autoría de Principal500

```text
AUTHOR_MAP_REQUIRED        = NO
UNMAPPED_POLICY            = HISTORICAL_SNAPSHOT_NONCLICKABLE
MAPPED_REGISTERED_ROWS     = 0
LEGACY_UNOWNED_ROWS        = 500
LEGACY_AUTHORS_DISTINCT    = 201
FAKE_ACCOUNTS_CREATED      = 0
FABRICATED_UUIDS           = 0
```

---

## 1 · Hecho de partida

No existe mapa autoritativo `legacy_author_uid / legacy_author_key → auth.users.id`
para el corpus Principal500. Por lo tanto:

- **No** se puede escribir un `author_id` real.
- **No** se debe inventar un UUID ni aproximarlo por nombre, alias o heurística.
- **No** se debe crear una cuenta para "completar" la importación.

El mapa **no es requisito** para desbloquear la importación porque el esquema
de fundación admite `author_id` nullable junto con `historical_author`,
`legacy_source` e `is_historical`.

---

## 2 · Política de importación (obligatoria)

| Situación | `author_id` | `historical_author` | `is_historical` | Perfil clickeable |
|---|---|---|---|---|
| Sin mapa autoritativo | `NULL` | snapshot aprobado | `true` | **NO** |
| Con mapa autoritativo verificado | UUID real de QA | snapshot aprobado | `true` | sí |

En este runbook aplica **siempre la primera fila**: las 500 filas entran como
`LEGACY_UNOWNED` con `author_id = NULL`.

### Snapshot histórico permitido

Sólo los campos ya aprobados y presentes en el output del adaptador:

- `legacy_display_name` (snapshot de visualización)
- `legacy_avatar_variant`
- `legacy_avatar_blurred` (`true`)
- `identity_status` (`LEGACY_UNOWNED`)
- `profile_available` (`false`)

No se escribe email, teléfono, UID en claro en el snapshot ni ningún contacto.
El adaptador no emite `contact_value`; el sanitizador del runner reportó
**0 findings PII**.

---

## 3 · Comportamiento de producto

- El nombre histórico se muestra como **snapshot**, marcado como perfil no
  disponible.
- El avatar es la silueta determinista difuminada (`legacy_avatar_blurred`).
- El perfil **no es clickeable**: no hay enlace a `/profile/...` ni a usuario.
- No se puede abrir chat privado, seguimiento ni notificación hacia ese autor
  desde esos mensajes.
- Ninguna acción de UI debe sugerir que el autor existe como cuenta actual.

---

## 4 · Si más adelante aparece un mapa autoritativo

Debe llegar como gate separado, con:

1. Fuente auditable (tabla/export/consulta) y hash del artefacto.
2. Correspondencia explícita `legacy_author_key → UUID de QA` con evidencia.
3. Cero correspondencias inferidas por nombre.
4. Verificación de que cada UUID existe en QA (`profiles` / `auth.users`).
5. Recálculo del plan y nueva certificación de conteos.

Mientras eso no exista, **no se modifica** esta política ni se "rellena"
`author_id` a mano.

---

## 5 · Garantías verificables post-import

```text
count(messages.author_id is not null)                       = 0
count(messages.historical_author is null)                   = 0
count(historical_author.identity_status != LEGACY_UNOWNED)  = 0
profiles delta                                              = 0
cuentas creadas                                             = 0
UUIDs fabricados                                            = 0
```

El verificador exacto está en `QA_POST_IMPORT_VERIFIER.md`.

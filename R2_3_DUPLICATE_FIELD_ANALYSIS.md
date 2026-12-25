# R2_3 — Análisis de campos duplicados en `public.notifications`

**Owner:** Daniel · **Lane:** NOTIFICATION_IDENTITY · **Modo:** STRICT_READ_ONLY_PARALLEL_REVIEW
**Estado:** `R2_3_REVIEW_COMPLETE` · diseño: `R2_3_DESIGN_READY_FOR_POST_R2_2_REVIEW`
**Captura fresca:** `2026-10-22T23:45:36.410031Z` (`sql_sha256 569a4138…e2ed0b`) + suplemento `2026-10-22T23:48:44.061989Z` (`sql_sha256 4140ef4b…0325c7`).
**Ejecución:** 0 mutaciones, 0 filas de negocio leídas, 0 SQL aplicado.

---

## 1. Veredicto

La tabla tiene **13 columnas** y contiene **tres pares duplicados** (`read`/`is_read`, `message`/`body`, `type`/`notification_type`) más **cinco campos fantasma** que el cliente lee pero que no existen (`icon`, `link`, `priority`, `created_by`, `expires_at`), y un **sexto nombre de contenido** (`content`) que sólo aparece en una migración nunca aplicada.

- **Canónico de lectura:** `is_read`.
- **Canónico de contenido:** `message`.
- **Canónico de categoría:** `type`.
- **Los duplicados no tienen escritor ni lector vivo.** Son deuda estructural, no divergencia de datos.
- La tabla está vacía (0 filas), así que **todo contador de divergencia es trivialmente cero y no certifica salud**.

---

## 2. Evidencia física

| Columna | Tipo | NOT NULL | Default | Escritor | Lector | Estado |
|---|---|---|---|---|---|---|
| `id` | uuid | sí | `gen_random_uuid()` | productores/trigger | todos los SELECT | vivo |
| `user_id` | uuid | **no** | — | 3 productores | filtros `.eq('user_id', …)` | vivo, FK rota (§ identidad) |
| `title` | text | sí | — | 3 productores | mappers | vivo |
| `message` | text | **sí** | — | 3 productores | `mapNotification`, `mapSupabaseNotification` | **canónico** |
| `type` | text | no | `'info'` | 3 productores | `mapNotification` (`row.type`) | **canónico** |
| `read` | boolean | no | `false` | **ninguno** | **ninguno** | **muerto** |
| `created_at` | timestamptz | no | `now()` | defaults | orden y mappers | vivo |
| `actor_id` | uuid | no | — | 3 productores | `mapNotification` (`row.actor_id`) | vivo, sin FK |
| `notification_type` | text | no | `'system'` | **ninguno** | **ninguno** | **muerto** |
| `body` | text | no | `''` | **ninguno** | **ninguno** | **muerto** |
| `resource_type` | text | no | — | 3 productores | `mapNotification` | vivo |
| `resource_id` | uuid | no | — | 3 productores | `mapNotification` | vivo |
| `is_read` | boolean | no | `false` | clientes (UPDATE) | mappers y contadores | **canónico** |

Evidencia: `R2_3_NOTIFICATION_FRESH_INVENTORY.json → notifications.columns`; cuerpos de `send_private_request`, `respond_private_request`, `send_private_message`; `src/services/supabasePrivateChatService.js:316-345`; `src/services/systemNotificationsService.js:36-52`.

Los tres productores escriben exactamente:

```
insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
```

Nunca escriben `read`, `body` ni `notification_type`.

---

## 3. Par 1 — `read` vs `is_read`

| Hecho | Evidencia |
|---|---|
| Ambas `boolean NULL DEFAULT false` | columnas 6 y 13 |
| Ambas indexadas | `idx_notifications_user_read (user_id, read)` y `notifications_user_unread_idx (user_id, is_read, created_at DESC)` |
| Escritura de lectura: sólo `is_read` | `update({ is_read: true })` en `supabasePrivateChatService.js:529` y `systemNotificationsService.js:406,429` |
| Lectura de estado: sólo `is_read` | `read: Boolean(row.is_read)` en ambos mappers |
| `read` sí lo usa Firebase | `functions/index.js` y los servicios Firebase escriben `read` en **Firestore**, otro almacén |
| Divergencia actual | `notifications_read_is_read_diverge = 0` (tabla vacía) |

**Conclusión:** `read` es un residuo del modelo Firebase que quedó en el esquema Postgres. No es canónico y no debe migrarse el cliente hacia él.

**Riesgo alcanzable:** un cliente puede escribir cualquiera de las dos porque tiene `UPDATE` sobre **las 13 columnas**. Un `PATCH` con `read=true` deja `is_read=false` y el badge de no leídos no cambia. Es una inconsistencia silenciosa, no un bypass de identidad, porque el `USING` sigue exigiendo `auth.uid() = user_id`.

---

## 4. Par 2 — `message` vs `body` (y el tercero: `content`)

| Nombre | Definición viva | Escritor | Lector |
|---|---|---|---|
| `message` | `text NOT NULL`, sin default | 3 productores | `row.message` (mappers) |
| `body` | `text NULL DEFAULT ''` | **ninguno** | **ninguno** |
| `content` | **no existe** | sólo la migración nunca aplicada `202608270011` | — |

`body` nació con `DEFAULT ''`, por lo que si alguien insertara sin `message` la fila no se crearía (violación de NOT NULL), no se rellenaría con `body`. Es decir, `body` **no puede actuar como respaldo**.

El cliente envía `notification_content` al RPC inexistente `create_system_notification`, y esa migración inserta en `content`. Si algún día se aplicara tal cual, fallaría en ejecución con `column "content" of relation "notifications" does not exist` (el cuerpo plpgsql no se valida al crear la función). Aplicarla no arregla nada y añade una cuarta ortografía.

**Conclusión:** `message` es canónico. `body` debe declararse deprecado y no rellenarse; `content` no debe introducirse.

---

## 5. Par 3 — `type` vs `notification_type`

| Hecho | Evidencia |
|---|---|
| Productores escriben `type` con valores de dominio (`private_request_accepted`, `private_message`) | cuerpos de los 3 RPC |
| `type` default `'info'` | columna 5 |
| `notification_type` default `'system'` | columna 9 |
| Ningún lector lee `notification_type` | grep en `src/` sólo lo encuentra como **parámetro** de los RPC inexistentes |
| Ningún escritor escribe `notification_type` | productores no lo incluyen |

**Conclusión:** `notification_type` es una columna muerta que coexiste con `type`. No es un alias leído: nadie la consulta. Mantenerla invita a que un futuro productor escriba la taxonomía en la columna equivocada y produzca notificaciones que el mapper no puede clasificar.

---

## 6. Campos fantasma leídos por el cliente

`mapSupabaseNotification` (`src/services/systemNotificationsService.js:36-52`) lee:

```js
icon: row.icon || '📢',
link: row.link || null,
expiresAt: row.expires_at || null,
priority: row.priority || 'normal',
createdBy: row.created_by || null,
```

Ninguna de esas cinco columnas existe en producción. El mapper **no falla**: los `undefined` caen en los valores por defecto. El resultado es que la UI muestra un icono 📢 genérico y trata todo como `priority: 'normal'` sin que nadie lo note. Es una capa de compatibilidad que simula campos inexistentes; debe declararse explícitamente como tal o retirarse cuando exista el modelo de contenido definitivo.

---

## 7. Alcanzabilidad de la divergencia

Hoy la divergencia es **0/0** porque `notifications` tiene 0 filas y ningún productor puede insertar (FK a `public.users`, vacía). En el momento en que la identidad se arregle:

1. Los productores escribirán `message` y `is_read`.
2. `body` quedará `''`, `read` quedará `false`, `notification_type` quedará `'system'`.
3. Cualquier consulta futura que use `body`, `read` o `notification_type` devolverá valores por defecto **sin error**.

Por eso la decisión de campo canónico debe tomarse **antes** de reabrir la escritura, no después.

---

## 8. Plan de compatibilidad (ilustrativo, NO EJECUTABLE)

> Todos los bloques siguientes son pseudocódigo de diseño. `sql.executable_candidate_authorized: false`. No se aplicó nada.

**Fase D1 — declarar canónicos (documental, sin DDL):**
`is_read`, `message`, `type` quedan como contrato. `read`, `body`, `notification_type` quedan `DEPRECATED_NO_WRITER`.

**Fase D2 — impedir nueva divergencia (diseño):**

```text
-- NO EJECUTABLE · propuesta
-- 1) retirar UPDATE de cliente sobre columnas no canónicas
revoke update (read, body, notification_type) on public.notifications from anon, authenticated;
-- 2) opcional: hacer que los duplicados reflejen el canónico mientras existan
--    (trigger BEFORE INSERT/UPDATE) en lugar de borrarlos de golpe
```

**Fase D3 — retirar duplicados:** sólo cuando ningún lector los use y tras una ventana de observación. `read` tiene un índice (`idx_notifications_user_read`) que debe caer con la columna; `notifications_user_unread_idx` ya cubre el caso canónico, así que no se pierde capacidad de consulta.

**Compatibilidad con el cliente actual:** ninguno de los tres duplicados se lee en el cliente Supabase, así que retirarlos no rompe `supabasePrivateChatService`, `systemNotificationsService` ni los paneles. El único consumidor de `read` es Firebase/Firestore y no toca esta tabla.

---

## 9. Secuencia respecto a identidad y R3

1. **Primero identidad** (FK de `notifications.user_id`). Sin eso no hay escritura que observar y cualquier decisión sobre campos es teórica.
2. **Después campos** (D1→D2→D3), porque la limpieza de duplicados es segura sólo cuando el flujo de escritura está vivo y medido.
3. **Nunca en la misma transacción** que el cambio de FK: un fallo de identidad debe poder revertirse sin arrastrar DDL de columnas.

---

## 10. Limitaciones

- Instantánea, no certificación de deriva continua.
- Sin filas reales: la divergencia estructural se prueba por catálogo y cuerpos de función, no por datos.
- No se evaluó el bundle desplegado ni feature flags.
- No se inspeccionó ningún helper de membresía ni política de chat privado (regla de colisión R2_2).

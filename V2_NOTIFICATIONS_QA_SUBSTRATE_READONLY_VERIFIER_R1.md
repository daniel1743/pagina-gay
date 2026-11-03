# V2 · Notificaciones · Verificador READ-ONLY del sustrato en QA

**Gate:** `V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_R1`
**Modo:** `READ_ONLY / NO_MUTATION`
**Fecha:** 2026-10-27
**SQL:** `V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_R1.sql`
**Origen:** `V2_NOTIFICATIONS_END_TO_END_AUDIT_READY` (Agent 3) reportó evidencia
contradictoria sobre el estado real de `public.notifications` en QA.

> **No ejecutado por el agente.** Este documento no afirma nada sobre el estado de
> QA: describe **cómo interpretar** lo que devuelva la ejecución manual.
> Producción (`uvggszuvxdrdbaaedqyr`) no se toca en ningún caso.

---

## 1. Qué hace exactamente el SQL

| | |
|---|---|
| Sentencias | **una sola** (`WITH … SELECT`) |
| Efectos | ninguno: no DDL, no DML, no `GRANT`/`REVOKE`, no `CREATE FUNCTION`, no triggers, no policies |
| Acceso a datos | **ninguno**: no lee filas de `public.notifications`; sólo catálogos y estimaciones de `pg_stat_user_tables` |
| Si la tabla no existe | **no falla**: la resuelve por catálogo y devuelve `ABSENT` |
| Resultado | una grilla de 4 columnas: `ord · section · item · value` |

**Por qué no puede fallar por tabla ausente:** ninguna consulta escribe
`FROM public.notifications`. La tabla se localiza en `pg_class` y todo lo demás
(`pg_attribute`, `pg_constraint`, `pg_policies`, `pg_indexes`, `pg_trigger`,
`pg_depend`, `pg_publication_tables`) se une a esa resolución. Si no hay fila,
las secciones salen vacías y la sección 2 y el veredicto dicen `ABSENT`.

**Por qué no puede tocar Production por accidente sin avisar:** las primeras 12
filas son el contexto (base, usuario, servidor, número de tablas en `public`,
presencia de `profiles` / `auth.users` / `public.users`, refs candidatas de
proyecto). Leer esa cabecera **antes** de mirar el resto es obligatorio.

---

## 2. Cómo se ejecuta

1. Abrir Supabase → **proyecto QA** `lbabocnkvdxjuddbaarn` (no Production).
2. **SQL Editor** → New query.
3. Pegar el contenido completo de `V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_R1.sql`.
4. **Run**.
5. Antes de nada, revisar `1_CONTEXT`:
   - `notifications_present`, `profiles_present`, `auth_users_present`,
     `legacy_public_users_present`;
   - `public_tables_count` (QA con R4 ronda la decena; Production tiene muchas más);
   - `setting:*` — si alguno devuelve el ref, confirma el proyecto.
6. Copiar la grilla completa y pegarla en la conversación.

Si algún `setting:` devuelve un ref distinto de `lbabocnkvdxjuddbaarn`, **detenerse
y no interpretar el resto**: significa que se está en otro proyecto.

---

## 3. Cómo se lee cada sección

| Sección | Qué responde | Qué mirar |
|---|---|---|
| `1_CONTEXT` | ¿dónde estoy? | refs, nº de tablas, presencia de identidades |
| `2_TABLE` | ¿existe?, ¿es tabla o vista?, ¿RLS? | `relkind`, `rls_enabled`, `relacl_is_null` |
| `3_COLUMNS` | ¿qué columnas y tipos? | nombres exactos y `DEFAULT` |
| `4_CONSTRAINTS` | PK, FK, UNIQUE, CHECK | la PK dice si es V1 (`id uuid`) o derivada |
| `5_RLS_POLICIES` | ¿quién puede leer/escribir? | `roles`, `cmd`, `USING`, `CHECK` |
| `6_GRANTS` | permisos **efectivos** por rol | incluye la ACL por defecto del schema, no sólo la explícita |
| `7_INDEXES` | índices | un índice por `(user_id, created_at)` sugiere diseño V2 |
| `8_TRIGGERS` | disparadores | un trigger que crea notificaciones revela el modelo real |
| `9_FUNCTIONS_*` | quién la lee/escribe | `DEPENDENCY` es prueba dura; `TEXTUAL` es indicio |
| `10_REALTIME` | ¿está publicada? | si está en `supabase_realtime`, el frontend puede suscribirse |
| `11_RELATED_TABLES` | preferencias, push, tokens, outbox | descubre por nombre, no por suposición |
| `12_FOREIGN_KEYS` | ¿a qué identidad apunta? | `LEGACY_PUBLIC_USERS` vs `V2_IDENTITY` |
| `13_COLUMN_PROBES` | vocabulario legacy vs V2 | `message`/`is_read` vs `title`/`content`/`read_at` |
| `14_VERDICT` | síntesis | las cuatro categorías de abajo |

### Nota sobre `6_GRANTS` y `relacl_is_null`

`has_table_privilege` responde por el **privilegio efectivo**, que es
`ACL explícita ∪ ACL por defecto del schema`. Por eso `SELECT=true` para `anon`
puede aparecer aunque la tabla no tenga ninguna entrada en su `relacl`: es la ACL
por defecto de Supabase, no una concesión hecha a mano. Distinguir ambas cosas es
justo lo que permite decidir si hay una fuga o una configuración heredada.

---

## 4. Las cuatro categorías de veredicto

### `PRESENT_V2_COMPATIBLE`

La tabla existe con `user_id`, `type`, `title`, `content`, `created_at` y **sin**
`message` ni `is_read`, y no apunta a `public.users`.

- **Significa:** hay sustrato compatible con el modelo V2; el trabajo es completar
  (policies, índice, preferencias), no rediseñar.
- **Siguiente paso:** contrastar con el contrato (`NotificationVM`), decidir si
  falta `read_at`/`entity_type`/`entity_id`, y sólo entonces diseñar la RPC.

### `PRESENT_LEGACY_INCOMPATIBLE`

La tabla existe pero tiene marcas legacy: `is_read`, `message`, o FK a
`public.users`.

- **Significa:** es la tabla V1. Migrarla tal cual arrastra el vocabulario y la
  identidad viejos.
- **Siguiente paso:** tratarla como **fuente histórica**, no como destino:
  mapear `message → content`, `is_read → read_at is not null`, `public.users →
  profiles`. Nada de `ALTER` hasta que el owner decida (O11).

### `PARTIAL`

Existe, pero no cumple todos los criterios y no es declaradamente legacy.

- **Significa:** hubo un intento intermedio. Es el caso más peligroso porque
  **parece** utilizable.
- **Siguiente paso:** leer `13_COLUMN_PROBES` fila por fila y decidir qué falta
  exactamente. No asumir que «casi está».

### `ABSENT`

No existe `public.notifications` en QA.

- **Significa:** el sustrato nunca se aplicó, o se aplicó en otro esquema.
- **Siguiente paso:** comprobar `11_RELATED_TABLES` por si el sustrato vive bajo
  otro nombre, y ver si `4_CONSTRAINTS`/`9_FUNCTIONS` revelan una tabla
  equivalente. Si no aparece nada, el diseño parte de cero.

> `PARTIAL` y `ABSENT` **también cuentan como resultado válido**: responden la
> pregunta. No es un fallo del verificador.

---

## 5. Preguntas del encargo → dónde se responden

| # | Pregunta | Sección |
|---|---|---|
| 1 | ¿existe `public.notifications`? | `1_CONTEXT`, `2_TABLE` |
| 2 | ¿qué columnas tiene? | `3_COLUMNS` |
| 3 | ¿qué PK/FK/constraints? | `4_CONSTRAINTS` |
| 4 | ¿qué RLS? | `2_TABLE` (`rls_enabled`, `rls_forced`) |
| 5 | ¿qué policies? | `5_RLS_POLICIES` |
| 6 | ¿grants efectivos de anon/authenticated/service_role? | `6_GRANTS` |
| 7 | ¿índices? | `7_INDEXES` |
| 8 | ¿triggers? | `8_TRIGGERS` |
| 9 | ¿qué funciones la leen o escriben? | `9_FUNCTIONS_DEPENDENCY` + `9_FUNCTIONS_TEXTUAL` |
| 10 | ¿realtime/publication? | `10_REALTIME` |
| 11 | ¿tabla de preferencias? | `11_RELATED_TABLES` |
| 12 | ¿push subscriptions / outbox? | `11_RELATED_TABLES` |
| 13 | ¿FK a `users` legacy o a `profiles`/`auth.users`? | `12_FOREIGN_KEYS` |
| 14 | ¿columnas legacy (`message`, `is_read`, `expires_at`, `actor_id`, `event`/`type`, `intent`, `category`)? | `13_COLUMN_PROBES` |

---

## 6. Por qué esto importa antes de diseñar notificaciones

Del gate anterior (`CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1`):

- **R7:** las notificaciones son `PRODUCT_CRITICAL`, no un `DEFER` genérico.
- **D-MIG-08:** los tokens push **no se copian** (están atados al proyecto
  Firebase y a su clave VAPID); el historial sí es migrable; un solo emisor por
  tipo durante la coexistencia.
- **R4 no tiene tabla de notificaciones.** Si QA sí la tiene, hay una divergencia
  entre el esquema diseñado y el desplegado que **debe explicarse antes** de
  escribir una línea de diseño.

Sin este verificador, cualquier diseño de notificaciones partiría de una de dos
suposiciones opuestas —«no hay nada» o «hay una tabla V1»— y ambas podrían ser
falsas.

---

## 7. Lo que este gate NO hace

- No ejecuta el SQL. No abre conexión a QA ni a Production.
- No crea, altera ni borra tablas, columnas, índices, policies, triggers,
  funciones o grants.
- No inserta, actualiza ni borra filas. No lee filas de datos.
- No produce SQL para Production.
- No decide qué hacer con el resultado: eso depende de la ejecución de Daniel.

## 8. Veredicto

```
V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_READY
```

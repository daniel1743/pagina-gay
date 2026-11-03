# V2 · Chat P0 · Paquete de capacidades de backend

**Gate:** `V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_R1`
**Modo:** `DESIGN_ONLY / SQL_PREP_ONLY / NO_EXECUTION`
**Fecha:** 2026-10-27 · **Destino SQL:** QA `lbabocnkvdxjuddbaarn` (nunca Production)
**Precedente:** `V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_READY` · prototipo `MAGIC_CHAT_PROTOTYPE_APPROVED_WITH_ADJUSTMENTS`

**Nada se ejecutó. No se abrió conexión a QA ni a Production. No se desplegó. No se tocó `v2-integration/approved`.**

**Entregables:**
`V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_R1.md` (este) ·
`V2_CHAT_P0_CONTRACT_DELTA_R1.md` ·
`V2_CHAT_P0_CAPABILITY_QA_SQL_R1.sql` ·
`V2_CHAT_P0_CAPABILITY_VERIFIER_R1.sql`

---

## 1. Lo que está verificado en el repo (y lo que no)

| Hecho | Evidencia |
|---|---|
| `message_reactions` existe: `(message_id, user_id, reaction)` PK compuesta, sin `id`, `reaction` de 1–40 caracteres **sin allowlist** | `202608270002_chat_private_moderation.sql:34-40` |
| RLS: lectura pública sobre mensajes vivos + escritura sólo del dueño | `202608270004:229-238`, replicado en `202608270040:722-731` |
| Grants: `select` a anon/authenticated, `insert/update/delete` a authenticated | `202608270035:75-77` |
| Realtime: `message_reactions` ya está en `supabase_realtime` | `202608270004:520-521` |
| El cliente V1 escribe y borra **directamente** en la tabla | `src/services/supabaseChatService.js:363-372` |
| Tres vocabularios V1 distintos | `chatService.js:42` (`like,dislike,fire,heart,devil`) · `ChatStatesStrip.jsx:24-30` (`fire,spark,eyes,heart,crown`) · `supabaseChatService` no valida |
| `messages`/`private_messages`: `media_bucket/path/mime/size` + límite 143 360 B + MIME jpeg/png/webp + check de consistencia | `202608270002:18-27` y `:91-101` |
| **`content` es `NOT NULL` y de longitud ≥ 1** ⇒ hoy una imagen sin texto es **imposible** | `202608270002:9` y `:88` |
| `media_objects` existe, con `bucket_id in ('avatars','card-media','chat-public','chat-private')`, `unique(bucket_id, object_path)`, RLS sin ninguna policy y `revoke all` al cliente | `202608270003:6-16` · `202608270004:142,434` · `202608270035:10` |
| Los 4 buckets se declaran en `202608270004:436-444`, **pero no existen en el proyecto** | `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:200-201` (404 ×4) · `CHACTIVO_V2_AF2_FINAL_PHYSICAL_RECONCILIATION_REPORT.md:336` |
| `chat-public` **no tiene policy de lectura para terceros**: `chat_public_owner_write` es `for all` sobre el path del dueño | `202608270004:467-470` |
| `chat-private` sí exige membresía de conversación para leer | `202608270004:471-477` |
| `profiles.profile_role` existe como **texto libre, sin vocabulario**, y no aparece en ningún VM | `202608270001:15` |
| No existe sustrato de disponibilidad temporal. `room_presence.available_for_chat` es **de sala** y de chat | `202608270002:168-169` |
| `profiles.age` (18–120) y `show_age` existen en V1 | `202608270001:14,39` |
| `MessageVM` no tiene reacciones; `AuthorVM.authorAvatarPresentation` sí existe | `models.ts:90-96`, `:49` |
| `ports.ts` no tiene ninguna operación de reacción ni de media | `ports.ts:10-13,53,58` |

**No verificado (y no se asume):** qué hay realmente en QA. Los buckets, `media_objects` y las tablas de chat pueden faltar allí. El verificador lo resuelve sección por sección; la QA SQL **aborta** si falta el sustrato base en vez de inventar el chat.

---

## 2. P0-A · Reacciones — **ADAPT**

No es `REUSE` porque falta la mitad (vocabulario, validación, modelo de lectura, operación). No es `REBUILD` porque la tabla, la PK, la RLS y el realtime ya son correctos y V1 depende de ellos.

### 2.1 Huecos reales

| Requisito | Estado | Resolución |
|---|---|---|
| añadir / quitar reacción | substrato sí, operación V2 no | RPC `chat_react(message, reaction, desired)` |
| idempotencia | **ya la da la PK** — sólo faltaba una superficie que no reviente con `23505` | `on conflict do nothing` / `delete` |
| agrupar por mensaje y contar | no existe | `chat_reactions_for(uuid[])` |
| saber si reaccioné | no existe | `reacted_by_me` derivado de `auth.uid()` |
| no reaccionar a lo que no se lee | **no se comprueba**: el `with check` sólo mira el dueño, no el mensaje | trigger que exige mensaje vivo |
| no escribir reacción ajena | **ya está resuelto** por RLS (`using user_id = auth.uid()`) | sin cambio |
| catálogo cerrado | no existe; `char_length 1..40` acepta cualquier cosa | `chat_reaction_vocabulary` + trigger |

### 2.2 Decisión de vocabulario

Se guardan **claves** (`fire`, `heart`), no glifos. Tres razones:

1. V1 ya escribe claves; guardar glifos obligaría a migrar datos.
2. `ProductRules.reactions: string[]` puede servir claves sin cambiar su tipo.
3. La correspondencia clave→emoji es presentación, y cambia sin migración.

La semilla es la **unión** de los tres conjuntos V1 (`fire, heart, eyes, spark, like, crown, devil, dislike`). Cualquier recorte rompe alguna superficie V1 → **OD-A2**.

### 2.3 Lo que el diseño NO hace

- No revoca `INSERT/DELETE` a `authenticated`: eso rompería el cliente V1 desplegado (`supabaseChatService.js:363-372`). La RLS ya impide tocar filas ajenas. La autoridad V2 se ejerce por RPC, no por retirada de grants.
- **No hay reacciones en privados.** `message_reactions` referencia `messages` (salas); no existe `private_message_reactions`. El prototipo las tiene; el sustrato no. → **BLOCKED** + **OD-A1**.
- No hay notificación por reacción: el contrato no tiene evento `opin_like`/`message_reaction` y P0 no introduce eventos nuevos.

---

## 3. P0-B · Media de chat

### 3.1 La autoridad es `media_objects`, no el navegador

```
navegador ──upload──▶ Storage (chat-public | chat-private)
                          │
                          │  el servidor lee MIME y bytes REALES de storage.objects
                          ▼
        chat_media_register(bucket, path)  ─▶ media_objects.id  = mediaObjectId
                          │
                          ▼
   rooms.send / privateChat.send  { mediaObjectId }
                          │
                          ▼
   trigger chat_message_media_authority: verifica dueño, no usado, bucket correcto,
   COPIA bucket/path/mime/size y marca el objeto como consumido
                          │
                          ▼
                   messages.media_*  (autoridad)
```

La regla que lo hace seguro: **si el cliente manda `media_*` directamente, el insert aborta** (`MEDIA_OBJECT_REQUIRED`). El navegador no puede afirmar ruta, MIME ni tamaño.

### 3.2 Los 14 puntos pedidos

| # | Punto | Resolución |
|---|---|---|
| 1 | selección | cliente: `<input accept="image/jpeg,image/png,image/webp">`; sin HEIC |
| 2 | validación MIME/tamaño | **servidor**, desde `storage.objects.metadata` (no desde el formulario) |
| 3 | upload | directo cliente→Storage con las policies de 004; sin backend de bytes en P0 |
| 4 | bucket | `chat-public` / `chat-private` — **OD-B1**, hoy no existen |
| 5 | ownership | por convención de path (`[1]=uid` público, `[2]=uid` privado), igual que las policies |
| 6 | autorización de lectura | público: mensaje vivo que lo referencia; privado: `is_conversation_member` |
| 7 | `mediaObjectId` | `media_objects.id` |
| 8 | message send | `media_object_id` + trigger de autoridad |
| 9 | render autorizado | `media.read(presentationHandle)` → URL firmada de TTL corto |
| 10 | loading | `Resource` de la operación de lectura; no hay estado por mensaje en el contrato |
| 11 | error | `Failure` de `media.read`; el mensaje sigue visible con hueco honesto |
| 12 | reply con imagen | `replyToMessageId` ya existe; el adjunto es independiente |
| 13 | portrait/landscape/square | P0: caja de aspecto reservado + `object-fit: cover`; sin dimensiones en contrato (**OPTIONAL_LATER**) |
| 14 | eliminación/retención | soft delete del mensaje; el objeto **no** se borra (evidencia de moderación) → **OD-B2** |

### 3.3 Dos bloqueos que no se pueden maquillar

1. **`content` obligatorio.** `messages.content` es `NOT NULL` con longitud ≥ 1. Una imagen sin pie de foto **no se puede insertar hoy**. El script relaja la restricción (`content` nullable + `content or media`). Es compatible con V1, que siempre escribe texto.
2. **Media en privado está bloqueado por `42702`.** `private_messages` no tiene policy de INSERT: sólo se escribe por `send_private_message`, que está roto por columna ambigua. El trigger de autoridad se instala, pero **no hay camino que lo ejercite** hasta que ese RPC se arregle. Es la misma deuda que bloquea las notificaciones privadas. Declarado **BLOCKED**, no PASS.

### 3.4 Por qué no reutilizo `user-media`

`media_objects.bucket_id` tiene `check in ('avatars','card-media','chat-public','chat-private')`. Registrar un objeto de `user-media` **falla** sin alterar esa restricción legacy (deuda D8 ya documentada). Reutilizar `user-media` cuesta más y mezcla retención de foto de perfil con media de chat. Por eso recomiendo crear los dos buckets canónicos, que es exactamente lo que 004 ya declara y lo que la certificación B01 pedía — pero como **decisión del owner**, no por mi cuenta: la QA SQL los deja **desactivados por defecto**.

---

## 4. P0-C · Autoridad de foto en chat

Magic usa `photoShared` local + `filter: blur()` sobre la **URL original**. Eso no es autoridad: el byte original ya viajó al cliente.

**Mapa real:**

| Superficie | Autoridad V2 | Chat |
|---|---|---|
| avatar de autor | `AuthorVM.authorAvatarPresentation` (`PhotoPresentation`) → `BlurredAvatar` → `photo.readBlurred(handle, photoVersion)` | **ya lo tiene**, no necesita nada nuevo |
| foto completa | `photo.readOriginal` sólo con `canOpenOriginal && revealState === 'granted'`, y sólo desde la superficie de perfil | **prohibido en chat** |
| media de mensaje | `MediaPresentation` + `media.read` | nuevo, **no** reutiliza `photo.*` |

**Lo que chat necesita:** exactamente una cosa que aún no funciona — que `photo.readBlurred` exista de verdad. Hoy es `NOT_IMPLEMENTED_YET` (`capabilities.json`), porque el pipeline (buckets `profile-original`/`profile-blurred`, derivado en servidor, Edge) no está certificado. Eso es de Agent 2, no de este gate.

**Reglas duras que el paquete fija:**

- No se añade `photoShared` a ningún modelo. Si aparece en un diff, es un fallo.
- `kind: 'none'` se renderiza como hueco neutro, **nunca** como imagen desenfocada en cliente.
- Expiración/revocación: la identidad del blob incluye `photoVersion` + `presentationHandle`; revocar un reveal cambia el estado y la versión invalida la caché. Chat no gestiona reveals.
- Chat **no** obtiene representación propia: consume la que ya calcula el dominio de foto. Duplicar la lógica de privacidad es el error a evitar.

---

## 5. P0-D · Rol y disponibilidad

### 5.1 Separación estricta (la colisión que hay que evitar)

| Concepto | Naturaleza | Sustrato hoy | Contrato hoy |
|---|---|---|---|
| `PROFILE_ROLE` | atributo **persistente** (Activo/Pasivo/Versátil) | `profiles.profile_role` texto libre, sin vocabulario | **no existe en `ProfileVM`** |
| `TEMPORARY_AVAILABILITY` | estado **efímero con expiración** (Ahora/Más tarde/Fin de semana) | **no existe** | **no existe** |
| `PRESENCE` | hecho **de sala** (leases, TTL) | `room_presence` | `ProfileVM.presence` (otro concepto) |

**Trampa concreta:** `room_presence.available_for_chat` + `available_for_chat_expires_at` (`202608270002:168-169`) parece disponibilidad temporal. **No lo es**: es "estoy disponible para chatear en esta sala", caduca por sesión y no dice nada de rol ni de intención. Adoptarlo como `availability` confundiría presencia online con disponibilidad social — exactamente lo que el encargo prohíbe. Este paquete **no lo toca**, y el verificador lo reporta (`16_PRESENCE`).

### 5.2 Modelo mínimo propuesto para `PROFILE_ROLE` — **no ejecutado**

```sql
alter table public.profiles add column if not exists profile_role_v2 text
  check (profile_role_v2 in ('active','passive','versatile'));
```
Se propone una columna **nueva** en vez de reutilizar `profile_role`: la existente no tiene restricción y puede contener cualquier texto del alta (`202608270001:120` copia `raw_user_meta_data.profile_role`). Añadir un `check` sobre datos existentes puede fallar; una columna nueva permite backfill controlado. **OD-D1**: ¿se migra `profile_role` o se empieza de cero?

### 5.3 Modelo mínimo propuesto para `TEMPORARY_AVAILABILITY` — **no ejecutado**

```sql
alter table public.profiles add column if not exists availability       text
  check (availability in ('now','later','weekend'));
alter table public.profiles add column if not exists availability_expires_at timestamptz;

-- Proyección: lo caducado se lee como «sin disponibilidad», sin cron.
--   case when availability_expires_at > now() then availability else null end
-- Ventanas propuestas: now = 2 h · later = 12 h · weekend = domingo 23:59.
```
Expiración por **proyección en lectura**, no por trabajo programado: un valor vencido nunca se sirve aunque la fila siga ahí. Eso cumple "debe poder expirar" sin añadir un cron que P0 no tiene.

---

## 6. P0-E · Delta contractual

Resumido aquí; detalle completo en `V2_CHAT_P0_CONTRACT_DELTA_R1.md`. **No se toca `src/contracts/`.**

Cuatro cambios `REQUIRED_FOR_MAGIC_INTEGRATION` (reacciones en `MessageVM`, `rooms.setReaction`, `media.register`, `media.read`) y dos más que dependen de decisiones del owner (rol y disponibilidad en `ProfileVM`). Ninguno introduce edad, contacto ni `photoShared`.

---

## 7. P0-F · Compartir contacto — `OWNER_DECISION`, no se implementa

**No existe sustrato.** Lo verificado:

- `public.contacts` (`202608270003:216-222`) es una **agenda** (owner→contacto), no un intercambio de datos de contacto.
- No hay columnas de teléfono, redes ni canal en `profiles` ni en ninguna tabla de mensajes.
- No hay categoría de reporte para un contacto filtrado (`reportCategories` del contrato no la contempla).
- No hay política de retención ni de borrado: un teléfono compartido no se puede retirar.

**Riesgos que hay que resolver antes de diseñarlo:** (a) el dato compartido sale del perímetro de la plataforma y no se puede revocar; (b) sin moderación, es el vector más directo de acoso fuera de la app; (c) el consentimiento tiene que ser por interlocutor y por vez, no una preferencia global.

Dependencias si algún día entra: contrato propio, categoría de reporte, copy de consentimiento, modelo de retención, y decisión sobre qué hacer cuando una de las partes bloquea a la otra.

---

## 8. P0-G · Edad

El chat **no** depende de edad numérica y este paquete no la introduce.

- `profiles.age` (18–120) existe en V1 (`202608270001:14`) con `profile_private_settings.show_age`. Es **legacy** y queda fuera del contrato V2.
- La atestación de mayoría de edad vive en onboarding (`onboarding.acceptPolicyAge` → `ageAttestation: boolean`), no como atributo público.
- `ProfileVM`/`AuthorVM` no tienen `age` y no deben tenerla.
- El ajuste obligatorio del gate anterior sigue vigente: las cuatro superficies de Magic que muestran `Nombre, edad` (`PrivateThread.tsx:41`, `ThreadInfoPanel.tsx:49`, `RequestsList.tsx:99`, `RequestPrivateModal.tsx:150`) se integran **sin** el segmento de edad.

---

## 9. Ejecución

### 9.1 Orden

1. Aplicar el sustrato base de chat en QA (002/004/040) si el verificador lo da por ausente. Este paquete **no** lo crea.
2. `V2_CHAT_P0_CAPABILITY_QA_SQL_R1.sql` — una transacción. Requiere **editar** la línea de la doble cerradura (`'NO'` → `'GO'`). Los buckets están además tras su propia cerradura (`chactivo.chat_p0_buckets`) por OD-B1.
3. `V2_CHAT_P0_CAPABILITY_VERIFIER_R1.sql` — READ_ONLY. Revisar `99_OVERALL`: `FAIL` debe ser 0. Los `ABSENT` y `BLOCKED` se leen, no se "arreglan" a mano.

### 9.2 Rollback exacto

```sql
begin;

drop trigger if exists message_reactions_validate      on public.message_reactions;
drop trigger if exists messages_media_authority        on public.messages;
drop trigger if exists private_messages_media_authority on public.private_messages;

drop function if exists public.chat_react(uuid, text, boolean);
drop function if exists public.chat_reactions_for(uuid[]);
drop function if exists public.chat_media_register(text, text);
drop function if exists public.chat_message_media_authority();
drop function if exists public.message_reactions_validate();

drop policy if exists chat_reaction_vocabulary_read on public.chat_reaction_vocabulary;
drop table  if exists public.chat_reaction_vocabulary;

drop index if exists public.media_objects_owner_claim_idx;
alter table public.messages         drop constraint if exists messages_content_or_media_chk;
alter table public.private_messages drop constraint if exists private_messages_content_or_media_chk;
alter table public.messages         drop column if exists media_object_id;
alter table public.private_messages drop column if exists media_object_id;
alter table public.media_objects    drop column if exists claimed_message_id;
alter table public.media_objects    drop column if exists claimed_at;

-- Restaurar content NOT NULL — sólo si no hay mensajes sin texto.
do $rb$
begin
  if exists (select 1 from public.messages         where content is null)
  or exists (select 1 from public.private_messages where content is null) then
    raise exception 'ROLLBACK_BLOCKED: hay mensajes sin texto; el esquema original no los admite. No se borra nada.';
  end if;
end
$rb$;

alter table public.messages         alter column content set not null;
alter table public.private_messages alter column content set not null;
alter table public.messages         add constraint messages_content_check
  check (char_length(content) between 1 and 2000);
alter table public.private_messages add constraint private_messages_content_check
  check (char_length(content) between 1 and 2000);

drop policy if exists chat_public_read on storage.objects;

-- Los buckets chat-* NO se borran aquí: pueden contener objetos.
commit;
```

**Límite honesto:** los buckets creados no se eliminan automáticamente y las reacciones escritas durante la prueba no se deshacen. El rollback deja el esquema como estaba, no el contenido.

---

## 10. Decisiones abiertas

| ID | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| **OD-A1** | ¿Reacciones en privado? No hay tabla. | **Sí, pero fase 2**: `private_message_reactions` con membresía de conversación | integración del picker en privados |
| **OD-A2** | Catálogo final de reacciones y glifos por clave | Empezar con la unión V1 (8 claves); recortar cuando V1 se retire | `ProductRules.reactions` |
| **OD-A3** | ¿Se retiran `INSERT/DELETE` directos a `authenticated`? | Después de retirar V1, no antes | — |
| **OD-B1** | ¿Crear `chat-public`/`chat-private` o reutilizar `user-media`? | **Crear los dos** (§3.4) | P0-B completo |
| **OD-B2** | Retención: ¿el usuario puede borrar el objeto de Storage? | **No** para chat-*; el mensaje se borra, el objeto queda para moderación | política de borrado |
| **OD-B3** | ¿Se guardan dimensiones/aspecto en el objeto? | **No en P0**; caja reservada + `object-fit` | — |
| **OD-D1** | `profile_role`: ¿migrar el texto libre o empezar de cero? | Columna nueva + backfill revisado | P0-D |
| **OD-D2** | Ventanas de expiración de disponibilidad | 2 h / 12 h / domingo 23:59 | P0-D |
| **OD-D3** | Taxonomía `Activo/Pasivo/Versátil` es cerrada y excluye identidades | Revisar antes de fijarla en contrato | P0-D |

---

## 11. Dependencias duras

1. **`42702` en `send_private_message`** → P0-B en privado es **BLOCKED**. Es la misma deuda que bloquea las notificaciones privadas.
2. **`photo.readBlurred` sin certificar** → los avatares de chat no muestran bytes reales. Depende del pipeline de Agent 2.
3. **Buckets de chat ausentes** (404 ×4 certificado) → sin OD-B1 no hay upload posible.
4. **`app.getRules` no implementado** → `ProductRules.reactions` no se sirve todavía; el vocabulario existe en la tabla pero nadie lo publica.
5. **QA puede no tener el sustrato base de chat** → el script aborta; hay que aplicar 002/004/040 primero.

---

## 12. Lo que este gate NO hace

- No ejecuta SQL, no muta QA, no toca Production, no despliega.
- No modifica `src/contracts/` ni `capabilities.json`.
- No implementa frontend.
- No crea el bucket de forma automática (OD-B1) ni el modelo de disponibilidad (P0-D).
- No arregla `42702`.

## 13. Veredicto

```
V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_READY
```

Detenido para revisión y autorización explícita del owner.

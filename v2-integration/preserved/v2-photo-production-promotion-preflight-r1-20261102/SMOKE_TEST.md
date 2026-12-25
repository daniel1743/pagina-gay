# PHOTO CORE · PRODUCTION SMOKE TEST

**Gate:** `V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1`
**Ejecución:** **NO ejecutado**. Requiere autorización explícita de mutación en
Producción (`uvggszuvxdrdbaaedqyr`) y ventana de promoción.
**Actor:** desechable, creado y destruido dentro del test.

---

## 0 · Prerrequisitos

| # | Requisito | Cómo se comprueba |
|---|---|---|
| 1 | `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` aplicado | `VERIFIER_READ_ONLY.sql` → V01..V08 PASS |
| 2 | Worker parcheado y arrancado | journal: `worker.ready` con `target=production` y `worker.idle` cada ~2 s |
| 3 | Servidor de aplicación con `/api/photo/*` y clave de servicio **sólo en servidor** | `GET /api/photo/blur` sin bearer → 401 |
| 4 | Autorización escrita para crear/borrar un usuario y subir bytes en Producción | referencia del gate/ventana |
| 5 | Claves disponibles **sólo** en el entorno del operador | nunca en el historial de shell |

Si el servidor de aplicación aún no está desplegado, los pasos 5–9 se marcan
`NOT_RUN` y el smoke queda **parcial**; no se declara PASS.

---

## 1 · Crear actor desechable

Con service role (servidor, no navegador):

```bash
TS=$(date +%s)
EMAIL="prod-smoke-$TS@example.invalid"
PASSWORD="$(openssl rand -base64 24)"
```

```http
POST /auth/v1/admin/users
{ "email": "$EMAIL", "password": "$PASSWORD", "email_confirm": true }
```

Guardar `UID` de la respuesta. Insertar el perfil con la forma REAL de
Producción (columnas obligatorias; no existe `email` en `profiles`):

```http
POST /rest/v1/profiles
Prefer: return=representation
{
  "id": "$UID",
  "username": "prodsmoke$TS",
  "display_name": "Prod smoke",
  "is_guest": false,
  "role": "user",
  "verified": false,
  "verified_state": "none",
  "profile_visible": true,
  "is_active": true,
  "is_premium": false,
  "interests": []
}
```

Iniciar sesión con la clave **anon** para obtener `USER_TOKEN`:

```http
POST /auth/v1/token?grant_type=password
{ "email": "$EMAIL", "password": "$PASSWORD" }
```

---

## 2 · Imagen sintética

Dentro de `approved/tools/photo-worker` (donde `sharp` está instalado):

```bash
bun -e "import sharp from 'sharp'; await sharp({create:{width:720,height:720,channels:3,background:'#336699'}}).jpeg({quality:80}).toFile('/tmp/prod-smoke-a.jpg')"
```

Tamaño esperado: > 320×320, < 10 MB, JPEG.

---

## 3 · Subida y activación

1. `POST /rest/v1/rpc/photo_begin_upload` con `{p_byte_size, p_mime:"image/jpeg"}`
   → `operationId`, `uploadPath`, `uploadBucket` (`profile-original`).
2. `POST /storage/v1/object/profile-original/<uploadPath>` con bearer del usuario,
   `content-type: image/jpeg`, **sin `x-upsert`** → 200.
3. `POST /rest/v1/rpc/photo_activate` con
   `{p_operation_id, p_expected_photo_version: null, p_client_mutation_id:"prod-smoke-<ts>"}`
   → `state:"processing"`.
4. `POST /rest/v1/rpc/photo_get_operation` en bucle hasta `ready` (máx. 120 s).

**PASS:** se observa `processing` antes de `ready`; `ready` sólo aparece después
de que el worker registre `worker.drain` con `activated >= 1`.

---

## 4 · Verificación de dominio (service role, lectura)

```sql
select id, profile_id, state, original_bytes, blurred_bytes,
       blurred_path is not null as has_derivative, ready_at
  from public.profile_photo_versions
 where profile_id = '<UID>';
```

**PASS:**
- exactamente una fila, `state='ready'`;
- `blurred_path` no nulo y distinto de `original_path`;
- `blurred_bytes < original_bytes`;
- `ready_at` posterior a `created_at`.

Privacidad de Storage (lectura directa, sin endpoint):

| Actor | `GET /storage/v1/object/profile-original/<path>` | Esperado |
|---|---|---|
| dueño (bearer) | sin política SELECT | 400/403 |
| anónimo (sólo anon key) | sin política SELECT | 400/403 |
| tercero (bearer ajeno) | sin política SELECT | 400/403 |
| service role | firma/lectura permitida | 200 |

**PASS:** ningún actor de cliente lee el bucket directamente.

---

## 5 · Endpoints (servidor de aplicación)

`h=pv:<versionId>&v=<versionId>`.

| Prueba | Petición | Esperado con P1 (sin P2) |
|---|---|---|
| Original propio | `GET /api/photo/original?h=…&v=…` + bearer del dueño | **200**, bytes == original |
| Original propio sin bearer | misma, sin `authorization` | **401** |
| Original ajeno | misma, bearer de otro actor | **403** |
| Blur propio | `GET /api/photo/blur?h=…&v=…` + bearer | **403 `ONBOARDING_REQUIRED`** — `is_eligible` no existe todavía; fail-closed |
| Blur anónimo | misma, sin bearer | **401** |

El 403 del blur **no es un fallo del paquete**: es el bloqueo B1/B2 declarado.
Se registra como `EXPECTED_BLOCKED`; el smoke completo de blur exige el sustrato
auth/onboarding (P2) y se repetirá en su gate.

Además, `photo_reveal_events` debe tener una fila `action='read_original'` por
cada 200 del original propio, con `actor_profile_id=<UID>`.

---

## 6 · Reemplazo (opcional bajo P1)

Repetir §3 con una segunda imagen:

- nueva versión `ready`;
- versión anterior `retired`, `retired_at` no nulo;
- `select count(*) from profile_photo_versions where profile_id='<UID>' and state='ready'` = 1.

La invalidación de grants (`photo_reveal_requests`) **no es comprobable** sin los
RPC de reveal (P2): no se fabrica un PASS.

---

## 7 · Limpieza obligatoria

1. Detener el worker o confirmar que no hay trabajo pendiente.
2. Borrar objetos de ambos buckets bajo el prefijo `<UID>/` (service role).
3. Borrar filas: `photo_reveal_events`, `profile_photo_versions` del `<UID>`.
4. Borrar el perfil (`DELETE /rest/v1/profiles?id=eq.<UID>`).
5. Borrar el usuario auth con `DELETE /auth/v1/admin/users/<UID>?should_soft_delete=false`.
6. Confirmar `GET /auth/v1/admin/users/<UID>` → 404.
7. Confirmar 0 objetos bajo `<UID>/` en ambos buckets.

**PASS de limpieza:** usuario 404, perfil 0, versiones 0, eventos 0, objetos 0.

---

## 8 · No regresión

Antes y después del smoke (mismos valores; el actor desechable no debe alterar
tablas ajenas):

| Tabla | Baseline Producción |
|---|---|
| `profiles` | 4 antes / 4 después de limpiar |
| `rooms` | 10 |
| `blocks` | 0 |
| `auth_identity_links` | 2 |
| `messages`, `conversations`, `opin_*` | 0 |

Además: `user-media` intacto (mismo `public`, límites y número de objetos antes
y después). Chat/OPIN no se leen para mutar ni se modifican.

---

## 9 · Criterio de veredicto del smoke

```text
SMOKE_PASS  ⇔ §3 PASS ∧ §4 PASS ∧ §5 (original propio 200; anon 401; ajeno 403;
              blur 403 EXPECTED_BLOCKED) ∧ §7 PASS ∧ §8 PASS
SMOKE_PARTIAL ⇔ §5 no ejecutado (sin servidor de aplicación)
SMOKE_FAIL   ⇔ cualquier otro resultado
```

Un `ready` sin worker, un original legible directamente por el cliente, o una
limpieza incompleta ⇒ **SMOKE_FAIL** y rollback operativo (§7 de
`WORKER_DEPLOYMENT.md`).

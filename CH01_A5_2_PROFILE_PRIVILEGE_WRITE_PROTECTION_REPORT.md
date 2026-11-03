# CH-01 · A5.2 — PROTECCIÓN DE ESCRITURA DE PRIVILEGIOS DE PERFIL

```
id:      CHACTIVO_CH01_A5_2_PROFILE_PRIVILEGE_WRITE_PROTECTION
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.2-RECONCILIATION-PREP (mismo fase, revisión estrecha de seguridad)
mode:    NARROW_SECURITY_CONTRACT_REVIEW_AND_FIX
fecha:   2026-10-19 (local -03:00)

branch:  integrar-cambios            (verificado)
HEAD:    4634076a                    (sin cambios)
ref:     uvggszuvxdrdbaaedqyr        (verificado en las sondas)
```

> **Resultado en una frase:** la migración añadía `profiles.role`, `verified` e
> `is_premium` **sin** la guarda que ya existía en el contrato local; se añadió
> **Stage B3** (trigger `BEFORE INSERT OR UPDATE`) y se demostró en un
> **PostgreSQL 17.11 descartable** que un actor de navegador **no** puede
> auto-asignarse admin/moderador, ni premium, ni verificación, mientras sí
> puede editar su perfil y `profile_visible`. **15/15 casos reales + 90/90
> regresión.** Cero mutaciones remotas.

---

## 1. Current profiles RLS and grants

**Contrato local (migraciones 001/004/035)** — el que se aplicaría al remoto:

| Elemento | Definición |
|---|---|
| RLS | `alter table public.profiles enable row level security` |
| `profiles_select_visible` | SELECT a `anon, authenticated` · `profile_visible = true or id = auth.uid()` |
| `profiles_insert_self` | INSERT a `authenticated` · `id = auth.uid() and is_guest = false` |
| `profiles_update_self` | UPDATE a `authenticated` · `using (id = auth.uid()) with check (id = auth.uid())` — **sin restricción de columnas** |
| `profiles_delete_self` | DELETE a `authenticated` · `id = auth.uid()` |
| Grants (035) | `revoke all … from anon, authenticated`; `grant select` a ambos; `grant insert, update, delete` a `authenticated` (nivel **tabla**) |
| Trigger local previo | `profiles_protect_system_fields` (004 y 027) — **no incluido en la migración de reconciliación** |

**Remoto real (sondas read-only)**

| Hecho | Evidencia |
|---|---|
| `profiles` existe, 4 filas | `count=exact` |
| No existen `role`, `verified`, `is_premium`, `profile_visible` | `400 · 42703` en las 4 columnas |
| Existen `verified_state` y `profile_role` | OpenAPI |
| RLS / policies / grants / triggers remotos | **NO OBSERVABLES** por PostgREST (sin SQL/Management API) → `UNVERIFIED` |

**Respuestas exactas al gate (estado previo a la reparación):**

| Pregunta | Respuesta |
|---|---|
| ¿Puede un usuario `authenticated` hacer UPDATE de su fila? | **Sí** (policy owner-update del contrato local; remoto no observable) |
| ¿Ese UPDATE podía incluir `role`? | **Sí** — no había restricción de columnas ni trigger en el delta → **escalada posible** |
| ¿Podía incluir `verified`? | **Sí** (mismo motivo) |
| ¿Podía incluir `is_premium`? | **Sí** (mismo motivo) |
| ¿Podía `anon` actualizar? | No por grants locales (sin UPDATE); remoto `UNVERIFIED`, por eso la guarda también cubre `anon` |

> Nota: `revoke update (role)` a nivel columna **no** sirve aquí porque hay
> `grant update` a nivel tabla (PostgreSQL: el privilegio de tabla cubre todas
> las columnas; revocar columna no lo anula). El mecanismo correcto es un
> trigger o privilegios exclusivamente por columna.

---

## 2. Sensitive profile fields

| Campo | Clasificación | Default | Quién debe poder escribirlo |
|---|---|---|---|
| `role` | **AUTHORIZATION_CRITICAL** | `'user'` + check `user/moderator/admin` | sólo servidor autorizado (owner/`service_role`/RPC definer con autorización) |
| `verified` | **TRUST_CRITICAL** | `false` | flujo de verificación o admin, server-side |
| `is_premium` | **ENTITLEMENT_CRITICAL** | `false` | entitlement/pago/reward autoritativo, server-side |
| `profile_visible` | USER_PREFERENCE | `true` | el dueño (contrato de privacidad existente) |

Los tres primeros se añaden en Stage B; la guarda se instala en **Stage B3**
(después de crearlas y antes del backfill).

---

## 3. Client/service write matrix

| Caller | Campo(s) | Actor | Permiso esperado | Enforcement servidor |
|---|---|---|---|---|
| `supabaseProfileService.updateSupabaseProfile` | allowlist: `username, avatar_url, display_name, bio, age, profile_role, comuna, is_guest, profile_visible, community_policy_*` | dueño (JWT) | permitido | **trigger B3** (no toca columnas protegidas) |
| `supabaseProfileService.ensureSupabaseProfile` (INSERT) | `id, username, email, display_name, profile_role, comuna, age, avatar_url, is_guest, community_policy_*` | dueño (JWT) | permitido | **trigger B3** (INSERT: rol/verified/premium deben ser default) |
| `verificationService` | `rpc('set_my_verification')` | usuario | server-side | **RPC no existe** en remoto ni en el delta → hoy no hay ruta |
| `rewardsService` | `verified/is_premium` (Firestore) | sistema | server-side | fuera de Supabase profiles |
| `adminService` | `role` (Firestore) | admin | server-side | fuera de Supabase profiles |
| `userService` / `topParticipants` / `supabasePrivateChatService` | lectura (`verified`, `role`, `is_premium`) | cualquiera | permitido | SELECT policies |
| PATCH arbitrario del cliente (`supabase-js`) | `role`, `verified`, `is_premium` | dueño | **denegado** | **trigger B3** |

> Regla dura aplicada: la omisión en el cliente **no** es seguridad; la

---

## 4. Privilege escalation analysis

Amenaza evaluada: **usuario autenticado ordinario** con la clave `anon` del
navegador y su propio JWT.

| Vector | Antes de B3 | Después de B3 |
|---|---|---|
| `PATCH /rest/v1/profiles?id=eq.<self>` body `{"role":"admin"}` | **posible** (policy owner + grant UPDATE + sin guarda) | `PROFILE_PRIVILEGED_FIELD_READONLY` |
| `… {"role":"moderator"}` | posible | denegado |
| `… {"is_premium":true}` | posible | denegado |
| `… {"verified":true}` | posible | denegado |
| `… {"display_name":"x","role":"admin"}` | posible | **toda la sentencia** denegada (fail-closed) |
| `POST /profiles` con `role:'admin'` (si no existiera fila) | **posible** (policy insert_self) | denegado (guard INSERT) |
| `anon` PATCH | sin grant local; remoto `UNVERIFIED` | denegado también por guarda (`anon`/`authenticator`) |
| UPDATE de la fila de otro usuario | bloqueado por RLS (`0 rows`) | igual + guarda |

**Conclusión:** los tres campos quedan **inmutables para actores de navegador**,
independientemente de la policy de owner-update que exista en el remoto.

---

## 5. Server-side protection

**Stage B3** de `202608270040_ch01_legacy_schema_reconciliation.sql`:

```sql
create or replace function public.protect_profile_system_fields()
returns trigger language plpgsql security invoker set search_path = public
as $$
declare actor_role text := current_user;
begin
  if actor_role not in ('anon', 'authenticated', 'authenticator') then
    return new;                       -- service_role / owner: ruta servidor
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'user'
       or coalesce(new.verified, false)
       or coalesce(new.is_premium, false) then
      raise exception 'PROFILE_PRIVILEGED_FIELD_READONLY';
    end if;
    return new;
  end if;

  if new.role is distinct from old.role
     or new.verified is distinct from old.verified
     or new.is_premium is distinct from old.is_premium then
    raise exception 'PROFILE_PRIVILEGED_FIELD_READONLY';
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_system_fields on public.profiles;
create trigger profiles_protect_system_fields
before insert or update on public.profiles
for each row execute function public.protect_profile_system_fields();
```

Propiedades:

- **Frontera de confianza = rol efectivo**, no un flag del cliente:
  `current_user` es `anon`/`authenticated` en PostgREST y `service_role` u
  owner en rutas de servidor/RPC `SECURITY DEFINER`. El cliente no puede
  elegir `current_user` ni falsificar claims.
- **Defensa en profundidad:** opera aunque la RLS remota sea permisiva o
  desconocida; no sustituye a RLS ni la desactiva.
- **Fail-closed:** ante cambio de campo protegido lanza excepción (aborta la
  sentencia completa), no ignora silenciosamente.
- **INSERT:** exige defaults (`role='user'`, `verified=false`,
  `is_premium=false`) sin romper el alta normal.
- **`profile_visible` no se inspecciona** → el dueño sigue editándolo.
- `is_guest` **no** se incluye (fuera de la lista protegida; ver residuales).

---

## 6. Negative authorization tests

**`tests/ch01-a52-profile-privilege.test.js`** levanta un clúster
**descartable** con PostgreSQL 17.11 local (`initdb --no-sync` + `pg_ctl` en
`%TEMP%`, puerto efímero), emula Supabase (`auth.uid()`, roles
`anon/authenticated/service_role` con `BYPASSRLS`, grants de tabla y una policy
`profiles_update_self` **permisiva**) y ejecuta el SQL **extraído de la
migración** (no una copia). El clúster se destruye al final.

| # | Caso | Actor | Resultado real |
|---|---|---|---|
| 1 | `role: user → admin` | authenticated (dueño) | **DENIED** `PROFILE_PRIVILEGED_FIELD_READONLY` |
| 2 | `role: user → moderator` | authenticated | **DENIED** |
| 3 | `is_premium: false → true` | authenticated | **DENIED** |
| 4 | `verified: false → true` | authenticated | **DENIED** |
| 5 | `display_name` + `role` en la misma sentencia | authenticated | **DENIED** (toda la sentencia) |
| 6 | `display_name` | authenticated | **ALLOWED** (valor persistido) |
| 7 | `profile_visible: true → false` | authenticated (dueño) | **ALLOWED** (persistido) |
| 8 | UPDATE de la fila de otro usuario | authenticated | **0 filas**; dato intacto |
| 9 | UPDATE de perfil | anon | **DENIED** (`permission denied`) |
| 10 | INSERT con `role='admin'` | authenticated | **DENIED** |
| 11 | INSERT normal | authenticated | **ALLOWED** (`role='user'`) |
| 12 | `role='admin'` | service_role | **ALLOWED** (ruta servidor) |
| 13 | `verified=true` | owner (`postgres`) | **ALLOWED** (ruta servidor) |
| 14 | Estado tras 1–5 | — | `alice.role=user`, `verified=false`, `premium=false`; `dave` no existe |
| 15 | Guarda extraída == SQL de la migración | — | **PASS** (asserts estáticos) |

Resultado: **15/15 PASS**. No hay bypass de test: el mismo trigger es el que se
aplicará en Step 2; el test no desactiva RLS ni usa `service_role` para los
casos de ataque.


---

## 7. Legitimate privileged paths

| Campo | Ruta legítima hoy | Estado |
|---|---|---|
| `role` | admin por **Firebase** (`adminService`), no por Supabase profiles | no requiere escritura Supabase en CH-01 |
| `verified` | `verificationService` llama `rpc('set_my_verification')` | **la RPC no existe** en el remoto ni en el delta → hoy no hay ruta; cuando se implemente debe ser `SECURITY DEFINER` con su propia autorización (corre como owner → la guarda la permite) |
| `is_premium` | entitlement/pago/reward | **no implementado** en Supabase (default `false`); futuro server-side |

No se creó ninguna ruta admin/pago ficticia (instrucción explícita). Mientras
no exista una ruta autorizada, los campos quedan **inmutables para el
navegador**, que es el comportamiento seguro.

---

## 8. Rollback impact

La nueva guarda **amplía el delta** y se modela delta-aware:

| Elemento | Cambio |
|---|---|
| `scripts/ch01-a52-reconciliation-delta.mjs` | nueva sección `triggers` + `protect_profile_system_fields()` en `functions` |
| `supabase/preflight/ch01_a52_pre_state_manifest.sql` | `delta_triggers` + `cap_triggers` (`pg_trigger`/`pg_get_triggerdef`) y sección `triggers` |
| `scripts/ch01-a52-rollback-plan.mjs` | payload `triggers[definition]`, guarda de drift y `drop trigger` **antes** del `drop function`; restaura la definición previa si existía |
| Rollback efectivo | trigger ausente antes → se elimina; trigger preexistente con otra definición → se restaura la exacta |

Tests de rollback: **20/20** (18 previos + 2 nuevos: orden trigger→función y
restauración de trigger preexistente).

---

## 9. Regression

| Suite | Resultado |
|---|---|
| `ch01-a52-profile-privilege` (PostgreSQL real) | **15/15** |
| `ch01-a52-reconciliation-migration` | **14/14** |
| `ch01-a52-remote-compat` | **6/6** |
| `ch01-a52-rollback-delta-safety` | **20/20** |
| `ch01-a52-transactional-truth` | **6/6** |
| `supabase-schema-contract` | **5/5** |
| `supabase-migration-contract` | **17/17** |
| `private-chat-supabase-contract` | **4/4** |
| `public-chat-realtime-receive-contract` | **5/5** |
| `public-chat-send-contract` | **3/3** |
| `realtime-notification-registry` | **10/10** |
| **Total** | **105/105** |

---

## 10. Final readiness

| Requisito del gate | Estado |
|---|---|
| `ordinary_user_can_self_assign_admin` | **false** (probado en PG) |
| `ordinary_user_can_self_assign_moderator` | **false** (probado) |
| `ordinary_user_can_self_assign_premium` | **false** (probado) |
| `ordinary_user_can_self_verify` | **false** (probado) |
| `profile_visible_owner_update_contract` | **explícito**: permitido al dueño |
| `protected_write_paths_server_enforced` | **true** (trigger BEFORE INSERT/UPDATE) |
| `rollback_updated_if_needed` | **true** (`triggers` en el delta, 20/20) |
| `regression` | **PASS** (105/105) |

### Integridad

```
remote_schema_changes = 0 · remote_data_writes = 0 · migrations_applied = 0
remote_RLS_changes = 0 · remote_RPC_changes = 0
commits = 0 · pushes = 0 · deploys = 0
```

- Sólo `GET` read-only al remoto (probes `limit=0` + OpenAPI); **sin PII**.
- Clúster PostgreSQL **local y descartable**; eliminado al terminar (0 residuos).
- HEAD `4634076a` · branch `integrar-cambios` · ref `uvggszuvxdrdbaaedqyr`.
- `public/version.json` restaurado tras la suite; `_a52_priv_test.log` eliminado.

### Residuales (documentados)

- `is_guest` sigue siendo editable por el dueño vía `updateSupabaseProfile`
  (allowlist). Es **preexistente**, está fuera de la lista protegida de esta
  auditoría y la guarda local 027 lo cubre en el contrato completo; cerrarlo en
  el remoto requiere fase propia (podría afectar la conversión
  invitado→registrado).
- RLS/policies/grants/triggers **exactos** del remoto siguen `UNVERIFIED`
  (catálogo SQL no observable read-only); se capturan en el preflight de Step 2.
- `set_my_verification` y el entitlement premium no existen en el remoto: rutas
  futuras server-side, no bloquean el delta.

```
READY_FOR_AUTHORIZED_STEP_2_PREFLIGHT
```

**STOP** — revisión y reparación de seguridad completadas. Sin mutaciones
remotas, sin aplicar la migración, sin commit/push/deploy.

> protección vive en la base de datos y no depende de la allowlist del servicio.

# CH-01 A5.2 — B4: WRITE-FREEZE REAL (DETERMINACIÓN)

> **ACTUALIZADO (2026-10-20):** el diseño read-preserving descrito abajo **no cumple G3**
> (default ACL + RPC SECDEF nuevas). El diseño vigente es **full-freeze** (revoca también
> `USAGE ON SCHEMA public`); ver `CH01_A5_2_B4_FINAL_HARDENING_REPORT.md`.

```
estado:        NO ACTIVADO (solo snapshot read-only)
apply:         BLOQUEADO hasta freeze activo (gate en el ejecutor)
mutaciones:    0 (snapshot = solo lectura)
proyecto:      uvggszuvxdrdbaaedqyr
```

---

## 1. Veredicto de mecanismo

**El freeze real mínimo y seguro con la infraestructura existente es un freeze de ACL en
PostgreSQL**, no un mantenimiento desplegado.

- `pg_stat_activity` **observa** escritores; no los detiene. No sustituye un freeze.
- Un mantenimiento a nivel app exigiría **build + deploy** (Firebase Hosting `dist` o Vercel
  `pagina-gay.`), no existe flag/route de mantenimiento en el código, y tumbaría también las
  **lecturas** — no es mínimo ni reversible en segundos.
- El freeze por ACL se aplica **inmediatamente a todas las sesiones** (incluidas las del pool
  de PostgREST), **preserva lecturas** y se restaura de forma **exacta** desde un snapshot.

---

## 2. Evidencia de infraestructura (read-only)

| Elemento | Hallazgo |
|---|---|
| Firebase Hosting | `firebase.json` → `public: dist`; sin rewrite de mantenimiento |
| Vercel | `vercel.json` + `.vercel/project.json` (`pagina-gay.`) |
| Auth de deploy | stores CLI presentes (`firebase-tools.json`, `com.vercel.cli`) — **no usados** |
| Flag runtime de mantenimiento | **no existe** (`VITE_ENABLE_SUPABASE` es build-time) |
| Management API (pausar proyecto) | token ausente; además pausar bloquea lecturas |
| Tablas en `public` | **29**, todas propiedad de `postgres` |
| Grants de escritura actuales | `anon/authenticated/service_role` con `INSERT,UPDATE,DELETE,TRUNCATE` |
| `authenticator` | **sin** privilegios de tabla (solo `SET ROLE`) |
| Funciones en `public` | **8** (1 lectura usada por RLS, 2 RPC mutantes, 5 triggers) |

---

## 3. Alcance exacto del freeze

```sql
-- a52_freeze.sql (4 sentencias)
begin;
revoke insert, update, delete, truncate on all tables in schema public
  from anon, authenticated, service_role;                 -- 29 tablas × 3 roles × 4 = 348 privilegios
revoke execute on function public.record_opin_profile_click(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.record_opin_view(uuid)          from public, anon, authenticated, service_role;
commit;
```

- **No** se revoca `SELECT`, `REFERENCES`, `TRIGGER` ni `MAINTAIN` → **lecturas siguen disponibles**.
- **No** se revoca `is_conversation_member(uuid)` (las policies de SELECT la invocan).
- Los 2 RPC mutantes son `SECURITY DEFINER` y **bypassed** el ACL de tablas: sin revocar su
  `EXECUTE` (incluido `PUBLIC`, que por defecto lo tenía) el freeze tendría un agujero.

### Exclusiones documentadas

| Superficie | Efecto durante el freeze | Riesgo |
|---|---|---|
| Signups (`auth.users` → `handle_new_user_profile` SECDEF) | puede crear `profiles` | Nulo para Step 2: sólo añade columnas con DEFAULT; sin backfill |
| `auth` / `storage` admin | siguen operando | Fuera del esquema delta |
| Escrituras del owner `postgres` (operador) | permitidas | Es la sesión que aplica la migración |

---

## 4. Snapshot y restauración exacta

| Artefacto | Contenido |
|---|---|
| `a52_freeze_snapshot.json` | 29 tablas · **912** filas ACL · 8 funciones · **40** filas ACL · 8 `PUBLIC:EXECUTE` |
| `a52_freeze.sql` | 4 sentencias (revokes) |
| `a52_restore.sql` | **117** `GRANT` exactos por objeto/grantee/privilegio/`grantable`, incluido `PUBLIC` |

La restauración se verifica comparando el ACL vivo con el snapshot:
`aclIdentical=true` obligatorio (si no, exit 7 y no se declara restaurado).

---

## 5. Prueba de enforcement (la que ejecuta `--activate`)

1. Aplica `a52_freeze.sql`.
2. `has_table_privilege` para `anon/authenticated/service_role` en `messages`:
   `INSERT/UPDATE/DELETE = false`; `SELECT = true`.
3. `has_function_privilege('authenticated','record_opin_view(uuid)','EXECUTE') = false`.
4. **Prueba real**: `begin; set local role authenticated; insert into public.messages ...; rollback;`
   → debe devolver `permission denied` y **no persiste nada** (rollback).

---

## 6. Secuencia de ventana (15 min) — con freeze real

| T | Acción | Comando | Criterio |
|---|---|---|---|
| T-0 | Snapshot ACL | `node scripts/ch01-a52-prod-freeze.mjs --snapshot` | ya hecho (read-only) |
| T+0 | **Activar freeze** | `node scripts/ch01-a52-prod-freeze.mjs --activate` | exit 0 + `a52_freeze_state.json` con `enforced=true` |
| T+1 | Verificar freeze | `node scripts/ch01-a52-prod-freeze.mjs --verify` | `writes_denied=true`, `reads_allowed=true`, `rpc_denied=true` |
| T+2 | **Apply** | `node scripts/ch01-a52-prod-apply.mjs` | aborta si el freeze no está activo (`ABORT_FREEZE_NOT_ACTIVE`) |
| T+3 | Post-verify | (incluido en el apply) | 0 diffs + `post-verify exit 0` |
| T+4 | **Restaurar ACL** | `node scripts/ch01-a52-prod-freeze.mjs --restore` | `aclIdentical=true` |
| T+5 | Smoke de escritura | app / `psql` con usuario real | 1 mensaje, 1 reacción, 1 privado, leído, perfil |
| T+6 | Cerrar ventana | — | errores 42501 = 0 |

Duración estimada del bloque freeze→restore: **< 3 min** (migración < 10 s, tablas vacías).

---

## 7. Por qué NO se usa mantenimiento de hosting

| Criterio | Mantenimiento app (Firebase/Vercel) | Freeze ACL |
|---|---|---|
| Cambio de código/config | Sí (build + deploy o rewrite) | **No** |
| Lecturas disponibles | No (sitio en mantenimiento) | **Sí** |
| Tiempo de activación | Minutos (build+propagación CDN) | **Segundos** |
| Reversión | Otro deploy | `--restore` exacto verificado |
| Riesgo de publicar un build no revisado | Alto | Nulo |
| Autorización de deploy | No concedida en esta fase | N/A |

Por eso el freeze ACL es la realización **mínima y segura** del requisito “write-freeze real”.

---

## 8. Estado y decisión pendiente

- **NO se ha activado el freeze.** Activarlo ahora bloquearía todas las escrituras de producto
  hasta que se aplique Step 2; no debe quedar activo entre mensajes.
- **Step 2 sigue sin aplicarse** (0 mutaciones remotas en esta fase; el snapshot es read-only).
- El ejecutor del apply **ya exige** freeze activo: sin `--verify` OK, aborta con
  `ABORT_FREEZE_NOT_ACTIVE` antes de tocar el esquema.

Para continuar hay dos formas:

1. **Ventana contigua (recomendada):** autorizas “abrir ventana” y ejecuto
   `--activate` → `--verify` → apply → post-verify → `--restore` → smoke, en una sola corrida.
2. **Freeze pre-activado:** ejecuto solo `--activate` y espero tu orden de apply. Implica
   escrituras bloqueadas mientras esperamos (máx. recomendado: 15 min).

---

## 9. Garantías de esta fase

| Acción | Conteo |
|---|---|
| Escrituras/DDL/DML en producción | **0** |
| Freeze activado | **0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Snapshots ACL creados | 1 (solo lectura, local) |


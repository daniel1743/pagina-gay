# CHACTIVO V2 — Preflight de ejecución de la contención P0 de `public.users`

Lane `CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT_PREFLIGHT` · SECURITY_P0 · **2026-10-22**

> **Estado:** `READY_FOR_EXPLICIT_PUBLIC_USERS_APPLY_AUTHORIZATION`
> **No autorizado.** Este documento no concede permiso; describe lo que se ejecutaría y cómo se verificaría una vez Daniel lo autorice de forma explícita y separada.
> Producción sigue intacta: en este packet solo se hicieron lecturas read-only.

## 1. Artefacto exacto

| | Archivo | SHA-256 | Tamaño |
| --- | --- | --- | --- |
| Aplicar | `PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql` | `a8f215190e2a851bf97557e109b3c572ee75f7e70a49257bd59361482629fc83` | 9 758 B |
| Revertir | `PUBLIC_USERS_P0_CONTAINMENT_ROLLBACK.sql` | `5cb83fea87d4744278e59ac3fa7b3a4fc2073160ff34eab318927b25b5c77450` | 3 995 B |

El candidato que se probó en el arnés aislado **es byte-idéntico** al archivo entregado: se re-ejecutó desde la ruta final y produjo el mismo resultado que la matriz `after` original (`R2_PUBLIC_USERS_EVIDENCE/40_artifact_apply.out.log`, `41_after_reconfirm.out.log`).

Antes de ejecutar, verificar el hash en la máquina de ejecución:

```powershell
Get-FileHash "PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql" -Algorithm SHA256
```

Si el hash no coincide, **no ejecutar**.

## 2. Condiciones previas (el archivo las re-verifica en línea)

| Condición | Estado medido 2026-10-22 |
| --- | --- |
| Destino es el proyecto `uvggszuvxdrdbaaedqyr` | sí (`30`/`31`/`39`) |
| Base `postgres`, rol `postgres`, versión 17.6 | sí |
| `public.users` existe, tabla ordinaria, propietario `postgres` | sí (oid 17485) |
| `profiles`, `messages`, `notifications` existen; `profiles → auth.users` | sí |
| `public.users` = 0 filas | sí |
| `messages` = 0 filas, `notifications` = 0 filas | sí |
| Exactamente 3 políticas, con nombres/`polcmd`/predicados capturados | sí (oids 17551/17549/17550) |
| 2 FKs entrantes | sí (oids 17524, 17540) |
| RLS activa | sí |
| `anon` y `authenticated` todavía con `SELECT`+`INSERT` | sí |

Si cualquiera cambió, el archivo aborta con `ABORT_DESTINATION` o `ABORT_PRESTATE` **antes** de escribir nada. Un abort es el comportamiento correcto: significa que hay que reauditar.

## 3. Ejecución (solo con autorización explícita y separada)

```powershell
# Ventana de ejecución. NO usar R2_EVIDENCE/run_readonly.sh: ese runner fuerza
# default_transaction_read_only=on y haría fallar el REVOKE.
$url = Get-Content "$env:LOCALAPPDATA\Temp\a52_prod_db_url.txt" -Raw
if ($url -notmatch 'uvggszuvxdrdbaaedqyr') { throw "ABORT_PROJECT_IDENTITY" }

& "C:\Program Files\PostgreSQL\17\bin\psql.exe" $url.Trim() -X -v ON_ERROR_STOP=1 `
  -f "PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql" `
  2>&1 | Tee-Object "R2_PUBLIC_USERS_EVIDENCE\50_apply_execution.out.log"
```

Salida esperada — exactamente estas dos líneas, y `exit 0`:

```
NOTICE:  PRESTATE OK: users=0 messages=0 notifications=0 policies=3 inbound_fks=2 rls=on
NOTICE:  POSTSTATE OK: client privileges revoked, policies removed, structure and FKs intact.
```

Cualquier `ERROR` implica que la transacción **no** se confirmó y que el estado quedó intacto. No reintentar en caliente: leer el error y volver a auditar.

### Reglas de la ventana

- Un solo ejecutor. Ninguna otra sesión/agente escribiendo en el backend durante la ventana (`agent_2 POWERSHELL` está PAUSED en el contrato de Push; no abrirle trabajo mientras se aplica).
- No re-ejecutar R2_1 (`DO_NOT_REEXECUTE` / `DO_NOT_ROLLBACK`).
- No lanzar R2_2–R2_5, R3, ni despliegues de Vercel en la misma ventana.
- No editar el SQL después de calcular el hash.

## 4. Verificación posterior (read-only)

Ejecutar con el runner read-only (`R2_EVIDENCE/run_readonly.sh`), que exige `begin read only;`:

```sql
begin read only;
select
  (select count(*) from pg_policy where polrelid = 'public.users'::regclass)                     as policies,
  has_table_privilege('anon','public.users','SELECT')                                           as anon_select,
  has_table_privilege('anon','public.users','INSERT')                                           as anon_insert,
  has_table_privilege('authenticated','public.users','SELECT')                                  as auth_select,
  has_table_privilege('authenticated','public.users','INSERT')                                  as auth_insert,
  has_table_privilege('authenticated','public.users','UPDATE')                                  as auth_update,
  has_table_privilege('authenticated','public.users','DELETE')                                  as auth_delete,
  has_table_privilege('service_role','public.users','SELECT')                                   as svc_select,
  has_table_privilege('service_role','public.users','INSERT')                                   as svc_insert,
  (select count(*) from pg_constraint where contype='f' and confrelid='public.users'::regclass) as inbound_fks,
  (select relrowsecurity from pg_class where oid='public.users'::regclass)                      as rls,
  (select count(*) from public.users)                                                           as rows,
  (select count(*) from information_schema.columns
     where table_schema='public' and table_name='users')                                        as columns;
commit;
```

| Campo | Esperado |
| --- | --- |
| `policies` | `0` |
| `anon_select`, `anon_insert` | `false`, `false` |
| `auth_select`, `auth_insert`, `auth_update`, `auth_delete` | `false` × 4 |
| `svc_select`, `svc_insert` | `true`, `true` |
| `inbound_fks` | `2` |
| `rls` | `true` |
| `rows` | `0` |
| `columns` | `9` |

Complemento empírico (no destructivo, con la clave anónima pública): un `GET` a `/rest/v1/users?select=*` debe devolver `42501` / `permission denied for table users`, no una lista vacía con `200`. **No** usar `service_role` para esta prueba.

## 5. Decisión de rollback

Ejecutar `PUBLIC_USERS_P0_CONTAINMENT_ROLLBACK.sql` solo si la verificación muestra una regresión no prevista (p. ej. un consumidor legítimo fallando con `42501`). El rollback:

- se niega a correr si `public.users` tiene filas (no restaura acceso permisivo sobre datos);
- restaura `ALL` a `anon`/`authenticated` y las 3 políticas originales;
- fue probado semánticamente: tras revertir, el vector vuelve a funcionar, es decir, recupera exactamente el prestate auditado.

Revertir **no** es «volver a un estado seguro»: es volver al estado vulnerable. Solo tiene sentido como paso previo a un cambio distinto autorizado.

## 6. Riesgos de la ventana

| Riesgo | Mitigación |
| --- | --- |
| Lock inesperado sobre `public.users` | `lock_timeout=5s`: aborta en vez de encolar |
| Transacción larga | `statement_timeout=30s` |
| Cambio concurrente entre auditoría y aplicación | guards de destino y prestate |
| Ejecución contra el proyecto equivocado | el guard exige nombre de base y landmarks de chactivo; el comando exige el ref en la URL |
| Consumidor oculto | 0 llamadas en código + 0 filas + 0 funciones que mencionen la tabla; el fallo sería visible como `42501` |

## 7. Fuera de alcance (no confundir con hecho)

- R2_2 (realtime/presence) no se inicia aquí.
- Las credenciales de IA y el adaptador servidor siguen `FROZEN_NOT_AUTHORIZED`.
- `notifications` (R2_1) y `messages` (R2_4) no se tocan.
- Firestore no se toca.
- No se emite `R2_COMPLETE` ni `PRODUCTION_READY` por aplicar esto.

## 8. Estados

Emitidos por este packet:
`PUBLIC_USERS_P0_REVIEW_COMPLETE`, `PUBLIC_USERS_P0_CONTAINMENT_CANDIDATE_READY`, `READY_FOR_EXPLICIT_PUBLIC_USERS_APPLY_AUTHORIZATION`.

No emitidos (requieren ejecución autorizada y verificación posterior):
`PUBLIC_USERS_P0_APPLIED`, `R2_2_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY`, `PRODUCTION_READY`.

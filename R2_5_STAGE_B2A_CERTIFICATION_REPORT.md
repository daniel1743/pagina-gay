# R2_5 Stage B2A — Certification report (V2, inactive-profile hardening)

- Agent: `SPECCY_CLEANER` · Owner: Daniel
- Stage: `STAGE_B2A_BACKEND_SAFE_SURFACES`
- Mode: `AUTHORIZED_LOCAL_ONLY_CORRECTION_AND_RECERTIFICATION` → `EXPLICIT_BOUNDED_PRODUCTION_APPLY` (owner-executed)
- Decision applied: `B2A_D1_INACTIVE_PROFILE_EXCLUSION`
- Production state: **aplicado** (2 funciones), postestado verificado, sin deploy
- Project ref: `uvggszuvxdrdbaaedqyr`
- Date: 2026-10-24

## Resultado

**La asimetría de perfiles inactivos está corregida, B2A está recertificado por
completo en el entorno aislado y el candidato V2 está aplicado en Producción,
con postestado verificado por el owner. Producción sin deploy ni Stage C.**

La única diferencia funcional autorizada respecto del candidato V1 es una línea
en `r25_safe_top_participants`:

```sql
WHERE viewer_id IS NOT NULL
  AND viewer_id = auth.uid()
  AND p.is_active = true        -- añadido en V2
  AND p.profile_visible = true
  AND p.is_guest = false
```

`profile_list` ya filtraba `is_active`, igual que las superficies de presencia
seguras, así que la corrección solo afecta al ranking. Un perfil desactivado con
`room_presence` fresco (el caso más extremo: `juliet`, 2 s de presencia y 4
mensajes recientes, que bajo V1 habría sido la primera fila) ya no aparece.

## Candidato congelado V2 (SHA-256 completos)

| Artefacto | Bytes | SHA-256 |
| --- | --- | --- |
| `R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql` | 17 267 | `4300051bb365d9a5815251f508416527a73b1842cce2949bb4322f5e3a8c6a5f` |
| `R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_ROLLBACK_V2.sql` | 4 503 | `bcc14fcbaf708b813427642f131c980ec77bfc8a2f615a225cffc26459608f70` |
| `R2_5_STAGE_B2A_BACKEND_GUARD_MANIFEST_V2.json` | 8 463 | `5cd4a31780832435fba7fa5eff4c065762697a87d71aadd7848da34b0fe60c8a` |
| `R2_5_STAGE_B2A_FREEZE_V2.json` | 3 447 | `83f33a152b7032c59dc4435292c4deb296a7d7f590e515914bf4e0de930e18de` |
| **Agregado del freeze V2** (14 archivos, ordenado por ruta) | — | `ec7acb003be0be7d007115df71254e378d3092472210a0642d89ae4ffc626df5` |

El agregado se reproduce de forma independiente con
`sha256(concat(path ‖ "\0" ‖ sha256 ‖ "\n"))` sobre la lista ordenada
bytewise por ruta; se verificó dos veces (emisor y recálculo externo).

**V1 queda superado y no debe aplicarse**: ejecutable
`bff924b40df897dcc05b18b7b19324837fbb3af6f9a3325967334362cdf003b7`, rollback
`3a804953deff1d87fd72f1fb0a1f142e2a438118d6394e2fdae68964162a3a21`, fingerprint
`top_participants` `27ac4e419903023e2956c520f035e72ba06f71d3b190c5ffec398fca295803e7`,
agregado `e285dc26e3270bd3a07a78c572ddf2111ac6a73d7e15b47f9d573f840640e000`.

Los guards del manifiesto son idénticos a V1 y siguen siendo fail-closed: 19 de
precondición, 11 de postcondición, 2 bloques de rollback (pre y post ausencia)
más el bloqueo consultivo y el `LOCK TABLE`; solo cambia la constante de
fingerprint esperada del rollback. El ejecutable crea **solo**
`r25_safe_profile_list` y `r25_safe_top_participants`, con `SECURITY DEFINER`,
`search_path` fijado a `public, pg_temp`, owner `postgres`, `REVOKE ALL` de
`PUBLIC/anon/authenticated/service_role` y `GRANT EXECUTE` únicamente a
`authenticated` y `service_role`.

## Fingerprints tras aplicar V2

Método V3 idéntico a `R2_4_COMBINED_RPC_DML_EXECUTABLE_V3.sql`.

| Función | Postestado V2 | Versus V1 |
| --- | --- | --- |
| `r25_safe_profile_list(uuid,text,text,text,uuid,integer)` | `8cb493f6d2df65c7e4ae20b621cac4ffde11a146b304113fc2d47bb316c74bff` | sin cambio |
| `r25_safe_top_participants(uuid,text,integer)` | `e3174af11521515e97607fda1b839c51f6d5fe3ab5b396cd4ddebcadf362ec96` | **nuevo** (V1: `27ac4e41…03e7`) |

Las siete funciones certificadas previas conservan exactamente sus valores
(`7194f9d7…`, `780fa3f7…`, `39e22f9d…`, `87ac9fde…`, `955e1e71…`, `fd41e5f1…`,
`c94eabeb…`), comprobadas en el mismo clúster antes del apply.

`sha256(prosrc)` normalizado: `profile_list`
`b5b0dea1a35d50ad9c222687c364bf42cfef2af3f37c9c1b61bd414764319487` (sin cambio);
`top_participants`
`a44da3d707bee82eabdc05b88be39ff5b08c4a9d25fddc8a52c3740c3071f290`.

## Ensayo aislado y determinismo

PostgreSQL 17.11, base `r25b2a`, puerto 55432, clúster **reconstruido desde
`initdb`** para esta autorización (`-A trust -E UTF8 --no-locale`). El binding
local sustituye solo seis constantes de entorno (base, `server_version_num`,
cuatro OIDs: 16408/16419/16428/16433); el diff de líneas del ejecutable es de 2
líneas y el del rollback de 1. Un bind con OIDs obsoletos fue rechazado por el
guard `R2_5_STAGE_B2A_RELATION_IDENTITY_DRIFT`, lo que confirma que el guard
está vivo.

Ciclo: aplicar → `COMMIT`; rollback → `COMMIT` con ambas superficies ausentes,
Stage A y política raw intactas; reaplicar → **los mismos fingerprints** que el
primer apply. Sin tocar producción.

## QA (36/36) y prueba diferencial (6/6)

`R2_5_STAGE_B2A_QA_RESULTS_V2.json` — 36/36 en verde. Cubre los requisitos del
packet: inactivo con presencia fresca excluido; gemelo activo incluido
(`charlie`); `profile_visible=false` excluido; bloqueo bilateral excluido;
semántica de invitados sin cambios; 119 s dentro / 121 s fuera; ventana de 30
minutos y mensajes borrados; orden `messages_count DESC, lower(username), id`;
límites 0, NULL, 6, 20 y 999 con el clamp certificado; aislamiento por sala;
`anon` denegado; `authenticated` con el claim correcto; claim ajeno con 0 filas.

`R2_5_STAGE_B2A_DIFFERENTIAL_V2.json` — el cuerpo B4 congelado se instaló sin
cambios bajo el nombre `public.b4_probe_top_participants` (solo renombrado,
sha `6c7da76b…7292`) y se comparó contra V2 sobre fixtures idénticos:

1. sin perfiles inactivos, ambos cuerpos son **idénticos fila a fila**,
   incluida la ordinalidad y las siete columnas;
2. con inactivos, V2 = probe − exactamente `{golf, juliet}`;
3. el orden relativo de las filas restantes es idéntico;
4. las filas eliminadas son exactamente las inactivas;
5. con `limit 0` V2 devuelve la primera fila activa (el probe llegaba a una
   inactiva, que es el delta esperado);
6. sala vacía: ambos 0.

## Fronteras exactas (8/8)

`R2_5_STAGE_B2A_BOUNDARY_PROOF_V2.json` — la QA prueba 119 s dentro y 121 s
fuera; esta sonda fija los operadores exactos `>=` en una transacción con
`now()` constante y hace `ROLLBACK`, sin dejar fixtures:

- mensaje a exactamente 30 minutos → cuenta; un microsegundo más allá → no;
- mensaje borrado dentro de la ventana → no cuenta (también en el borde);
- presencia a exactamente 120 s → aparece; un microsegundo más allá → no;
- `juliet` reactivada → aparece; desactivada → desaparece de inmediato, sin
  ningún otro cambio.

## Controles negativos

`anon` → `permission denied` en ambas superficies. `authenticated` con el claim
correcto → `profile_list` 6 filas, `top_participants` 4 filas
(`Alpha, bravo, charlie, mike`), con `golf` y `juliet` ausentes pese a presencia
fresca. Claim ajeno → 0 y 0. `viewer_id NULL` → 0 y 0. Comillas y comodines en
`search_text` inertes o acotados; cursor parcial y clamps acotados; sala
alternativa aislada.

## Compatibilidad — delta semántico documentado (no identidad byte a byte)

**No se afirma identidad byte a byte** del cuerpo nuevo de `top_participants`
con el candidato B4 congelado: difiere exactamente en el predicado autorizado
`AND p.is_active = true`. `profile_list` sí es byte idéntico. Todo lo demás en
ambos cuerpos permanece sin cambios y se verificó: `viewer_id = auth.uid()`,
bloqueo bilateral, `profile_visible`, semántica `is_guest`, 120 s, 30 min,
borrados, orden y ambos desempates, alcance por sala, límites 6 y 1..20, sin
`last_seen_at` ni `is_online` crudos, `SECURITY DEFINER`, `search_path`,
privilegios.

El candidato de llamadores congelado sigue intacto: agregado `bead985f…`
reproducido, 25/25 archivos, 0 discrepancias. Harness de paridad B4: 8/8
`PARITY_PASS`. Suites de llamadores: 8/8 (`node --test`), 12/12 (`vitest`),
5/5 (registro de polling).

## Observaciones para el owner

1. ~~`top_participants` no reevalúa `is_active`.~~ **Resuelto por B2A_D1**; esta
   observación queda como historial.
2. **`city_filter` es igualdad exacta insensible a mayúsculas**, no prefijo
   (`'madrid'` sí, `'mad'` no), porque el candidato usa `ILIKE` sin comodines.
3. **Cursor parcial:** con `after_username` y sin `after_id`, la comparación de
   filas avanza por el primer elemento y devuelve las filas siguientes; sigue
   acotado por `page_size`. Documentado, no es un fallo de seguridad.
4. **`hashMethod` del freeze B** dice "sorted" pero la lista guardada está
   agrupada por tipo de artefacto: solo el orden almacenado reproduce
   `bead985f…`. El freeze B2A V2 documenta su método y sí ordena por ruta.

## Huecos de evidencia declarados

- La captura B2A omite `language`, `proisstrict`, `proleakproof` y `proretset`
  por función; se derivan de `pg_get_functiondef` y quedan probados porque
  reproducen todos los fingerprints certificados.
- Los cuerpos de `protect_profile_system_fields()` y `set_updated_at()` no se
  capturan; PROFILES_F1 se afirma a nivel de trigger y se revalida en el apply.
- `public.users` (PUBLIC_USERS_P0) y el helper R2_2 de un solo uuid están fuera
  del alcance de la captura fresca; sus hashes de definición certificados de la
  referencia post-Stage-A se afirman como guards fail-closed que se evalúan en
  producción en el momento del apply.
- El CA PEM del cliente está eximido por el packet; `pg_stat_ssl` del backend
  ejecutor sí está presente y coincide con `header.backend_pid`.

## Aplicación en Producción (2026-10-24)

Ejecutada por el owner en el SQL Editor de `uvggszuvxdrdbaaedqyr`, con el
ejecutable congelado exacto (17 267 B, `4300051b…8c6a5f`); el agente no se
conectó a Producción. Postestado leído con
`R2_5_STAGE_B2A_POSTSTATE_VERIFICATION.sql` en una transacción
`REPEATABLE READ / READ ONLY` (`transaction_read_only = on`, `postgres`,
`170006`).

| Comprobación | Resultado |
| --- | --- |
| `r25_safe_profile_list` = `8cb493f6…74bff` | ✅ |
| `r25_safe_top_participants` = `e3174af1…62ec96` | ✅ |
| owner `postgres` · `SECURITY DEFINER` · `search_path` exacto | ✅ |
| `PUBLIC`/`anon` sin EXECUTE · `authenticated` y `service_role` con EXECUTE | ✅ |
| exclusión `is_active` presente en `top_participants` | ✅ |
| 7 fingerprints previos (Stage A, R2_4, B01, R2_2) idénticos | ✅ |
| RLS en las 4 tablas · trigger F1 · 3 políticas raw intactas | ✅ |

**36/36 comprobaciones, 0 fallos**
(`R2_5_STAGE_B2A_PRODUCTION_POSTSTATE_VALIDATION_V2.json`,
`73a7d7d3…c65fe`). Recibo congelado:
`R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json`, 36/36,
`751c1de105041d5141033bc0780d08e152a836aa8f396926bda9a30fe1c2a3b6`.

Efectos: 2 funciones creadas, 0 alteradas, 0 eliminadas, 0 objetos de
tabla/política/trigger modificados, 0 filas de negocio escritas. Sin deploy,
sin Stage C, sin retiro de lecturas raw, sin rollback.

## Autorizaciones respetadas

Durante la preparación y recertificación: sin mutación de producción. Bajo la
autorización explícita de apply: solo se crearon las dos funciones certificadas
(por el owner), y solo se leyó catálogo después. Sin deploy, sin Stage C, sin
retiro de lecturas raw, sin rollback de producción, sin R3, sin R7, sin commit
y sin push.

**Siguiente gate (no iniciado):**
`EXPLICIT_R2_5_STAGE_B_CALLER_MIGRATION_DEPLOY_AUTHORIZATION` — desplegar el
candidato de llamadores congelado (`bead985f…`) para que los callers soportados
consuman las dos RPC seguras y certificar runtime.

**Estados:**
`R2_5_STAGE_B2A_INACTIVE_PROFILE_HARDENING_PASS` ·
`R2_5_STAGE_B2A_EXECUTABLE_CANDIDATE_RECERTIFIED` ·
`R2_5_STAGE_B2A_ROLLBACK_RECERTIFIED` ·
`R2_5_STAGE_B2A_GUARD_MANIFEST_RECERTIFIED` ·
`R2_5_STAGE_B2A_APPLIED` ·
`R2_5_STAGE_B2A_POSTSTATE_PASS`.

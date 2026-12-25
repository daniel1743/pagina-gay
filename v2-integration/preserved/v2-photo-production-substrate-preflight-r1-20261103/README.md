# V2_PHOTO_PRODUCTION_SUBSTRATE_PREFLIGHT_R1

```
gate:              V2_PHOTO_PRODUCTION_SUBSTRATE_PREFLIGHT_R1
rol:               SCOTTX / AGENTE 3
fecha:             2026-11-03
QA autoridad:      lbabocnkvdxjuddbaarn
Production:        uvggszuvxdrdbaaedqyr
modo:              READ_ONLY (QA y Production)
medición:          2026-11-03T13:40:28Z
veredicto:         PARTIAL / NAMED_PHOTO_PRODUCTION_DEPENDENCIES
```

## Alcance

Comparar **sólo el sustrato Photo** certificado en QA contra Production, para
preparar una promoción futura. Este gate **no ejecuta** SQL, no escribe en
Storage, no despliega el worker y no toca objetos ajenos a Photo.

Queda explícitamente fuera de este gate (ownership MORADO / AGENTE 2):
`rooms`, `messages`, schema de Principal, `profiles.email`,
`profiles.access_restricted`, `product_rules`, SQL de elegibilidad, migraciones
canónicas de Production, `pg_policies` y grants generales.

## Resultado en una línea

Production **no tiene sustrato Photo**: no existen los buckets
`profile-original` / `profile-blurred`, no existen las 9 tablas del pipeline y
no existe ninguna de las 19 RPC de Photo. Lo único reutilizable es `blocks`,
`profiles` base y la API de Storage. El blocker de host sigue abierto
(`NOT_ASSIGNED`).

## Cifras medidas

| Métrica | QA | Production |
|---|---:|---:|
| Tablas en OpenAPI | 27 | 31 |
| RPC totales | 53 | 25 |
| RPC de Photo presentes | **19 / 19** | **0 / 19** |
| Buckets | 5 (2 de Photo) | 1 (`user-media`) |
| `profile_photo_versions` | 67 filas | tabla ausente |
| `photo_reveal_requests` | 28 filas | tabla ausente |
| `photo_reveal_events` | 125 filas | tabla ausente |
| `platform_settings` | 3 filas | tabla ausente |
| `product_rules` | 1 fila | tabla ausente |
| `profile_privacy` | 2 filas | tabla ausente |
| `presence_leases` | 2 filas | tabla ausente |
| `onboarding_policy_receipts` | 32 filas | tabla ausente |
| `onboarding_completions` | 31 filas | tabla ausente |
| `profiles` | 38 filas | 4 filas |
| `blocks` | 0 filas | 0 filas |

## Buckets

QA:

| Bucket | Público | Límite | MIME |
|---|---|---:|---|
| `profile-original` | no | 10 485 760 B | `image/jpeg`, `image/png`, `image/webp` |
| `profile-blurred` | no | 4 194 304 B | `image/webp`, `image/jpeg` |

Production:

| Bucket | Público | Límite | MIME |
|---|---|---:|---|
| `user-media` | no | sin límite | sin restricción |

`GET /storage/v1/bucket/profile-original` y `.../profile-blurred` devuelven
HTTP 400 con cuerpo `404 Bucket not found` en Production.

## Frontera de secretos

| Chequeo | Resultado |
|---|---|
| `service_role` en bundle cliente | Sólo texto descriptivo; **0 JWT** en el bundle (114 archivos JS escaneados) |
| `SUPABASE_SERVICE_ROLE_KEY` en bundle cliente | 0 ocurrencias |
| Nombres ENV requeridos en `.env` de Production | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Ref del `.env` de Production | `uvggszuvxdrdbaaedqyr` |
| `QA_ALLOWED_REF` en env de Production | ausente |
| `RUNTIME_TARGET` en env local de Production | ausente (correcto) |
| Separación QA / Production | URLs y claves distintas; `.env` prod vs `.env.qa-temp.local` |
| Worker `worker.ts` | SHA `94b62c64…4992`; **guard QA todavía presente; patch NO aplicado** |

Los valores de las claves **no se leyeron en claro, no se imprimieron y no se
copiaron**. El escaneo previo `approved/evidence/photo-upload-processing-r1/secret-scan.json`
registra `REAL_SECRET_VALUE_LEAK = 0` y `EXPLOITABLE_SERVICE_ROLE_MATERIAL = 0`.
El bundle actual contiene la ref QA únicamente dentro de textos de evidencia:
1 archivo de 114 (`runtime-BmDpMwhX.js`) con 12 ocurrencias de la ref QA y 1 de
la palabra `service_role`. No es material explotable, pero un build de
Production debería regenerarse sin esos textos.

## Clasificación

- `ALREADY_PRESENT`: `blocks` (`blocker_id`, `blocked_id`, `reason`), `profiles`
  base (`id`, `username`, `display_name`, `profile_visible`), API de Storage.
  (`user-media` existe pero es ajeno: va en `DO_NOT_TOUCH`.)
- `NEEDS_PROMOTION`: núcleo P1 de Photo (buckets, tablas, ciclo de vida,
  policy de INSERT del dueño, `platform_settings.photo_rules`). Ya existe como
  candidato en `preserved/v2-photo-production-promotion-preflight-r1-20261102/`;
  **no se aplicó**.
- `NEEDS_STORAGE_CONFIGURATION`: `profile-original` (privado, 10 MB,
  jpeg/png/webp) y `profile-blurred` (privado, 4 MB, webp/jpeg).
- `NEEDS_CANONICAL_MIGRATION`: superficie de lectura/reveal (P2):
  `is_eligible`, `person_card`, `product_rules`, `profile_privacy`,
  `presence_leases`, onboarding receipts/completions, columnas
  `profiles.email`, `access_restricted`, `age`, `community_policy_*` y RPC de
  reveal. **Owner: MORADO.** Sin P2 la foto se sube y se procesa, pero no se
  puede mostrar a terceros.
- `BLOCKED_BY_HOST`: worker persistente `NOT_ASSIGNED`.
- `BLOCKED_BY_OWNER`: ventana de Production; Normas sigue
  `BLOCKED_OWNER_DECISION`.
- `DO_NOT_TOUCH`: `rooms`, `messages`, `advisor_sessions`, `tarot_cards`,
  `media_objects`, `user-media`, `card-media`, `chat-public`, `chat-private`,
  `qa_r1_*`, `import_ledger` y cualquier objeto ajeno a Photo.

## Límites de la medición

- Production no ofrece canal SQL en este entorno: `pg_policies`, grants reales
  y policies de `storage.objects` **no se pudieron leer**. Se declaran
  `UNREADABLE`, no aprobados.
- No se enumeraron objetos de usuario ni se descargaron fotos.
- No se creó ni autenticó ningún actor.
- No se ejecutó el worker.

## Paquete

```
README.md
QA_PRODUCTION_PHOTO_DIFF.md
BUCKET_RECON.md
PHOTO_SCHEMA_RECON.md
PHOTO_RPC_RECON.md
PHOTO_RLS_GRANTS_RECON.md
WORKER_DEPENDENCY_MATRIX.md
PROMOTION_SEQUENCE_CANDIDATE.md
PHOTO_PRODUCTION_VERIFIER_PLAN.md
STATUS.json
recon.json
SHA256SUMS.txt
```

## Checkpoint

```text
GATE = V2_PHOTO_PRODUCTION_SUBSTRATE_PREFLIGHT_R1
QA_PHOTO_CERTIFIED = YES
PRODUCTION_READ_ONLY = YES
PRODUCTION_CHANGED = NO
QA_CHANGED = NO
STORAGE_CHANGED = NO
SQL_EXECUTED = NO
DEPLOY = NO
PUSH = NO
FINAL_VERDICT = PARTIAL / NAMED_PHOTO_PRODUCTION_DEPENDENCIES
```

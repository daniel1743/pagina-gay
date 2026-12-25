# HARD STOP MATRIX

```
principio: ante ambigüedad, PARAR. No "compensar", no "reintentar a ciegas",
           no "arreglarlo con service_role", no borrar evidencia.
```

Cada hard stop tiene: **detector** (cómo se ve), **momento** (paso de
`PRODUCTION_SEQUENCE.md`) y **acción**. Los 11 mínimos exigidos están marcados
con `★`.

## 1. Abortos de identidad y autorización

| # | Condición | Detector | Momento | Acción |
|---:|---|---|---|---|
| ★1 | **Production authorization absent** | `OWNER_APPROVED != YES` o `WINDOW_OPEN != YES` | 0 | No empezar. Ningún paso read-only "preparatorio" sin autorización. |
| ★2 | **Wrong Supabase project** | URL o JWT `ref != uvggszuvxdrdbaaedqyr`; `GET /storage/v1/bucket` devuelve buckets de QA; `RUNTIME_TARGET=qa` | 0–3, 10–11 | Abortar de inmediato. No continuar "porque el catálogo coincide". |
| ★3 | **QA credential on Production host** | `QA_ALLOWED_REF` presente en `/etc/chactivo/photo-worker.env`; JWT de servicio con `ref=lbabocnkvdxjuddbaarn`; log `worker.ready` con ref QA | 10–11 | Stop + disable; rotar la credencial; investigar cómo llegó. |
| 4 | **service_role exposed to client** | token `eyJ…` con `role=service_role` en bundle `dist/`; `SUPABASE_SERVICE_ROLE_KEY` en código cliente o en `VITE_*` del bundle | pre-window (build) | No publicar el build. Regenerar desde árbol limpio. |
| 5 | **Unknown `RUNTIME_TARGET`** | valor distinto de ausente/`production`; `qa` sin `QA_ALLOWED_REF` | 10–11 | El preflight debe abortar (`PREFLIGHT_FAIL`); no arrancar. |

## 2. Abortos de esquema y Storage

| # | Condición | Detector | Momento | Acción |
|---:|---|---|---|---|
| ★6 | **Unexpected existing photo schema** | cualquier tabla `profile_photo_versions`, `photo_reveal_requests`, `photo_reveal_events`, `platform_settings` presente antes de P1A; o RPC `photo_*` presente | 1–2 | Abortar. P1A asume 0 tablas/0 RPC. Investigar autoría antes de aplicar. |
| ★7 | **Unexpected table/column drift** | `profiles` sin las columnas documentadas o con columnas nuevas; `blocks` sin `blocker_id, blocked_id, created_at, reason`; extensión/trigger inesperado | 2 | Abortar y re-capturar catálogo. No adaptar el SQL "sobre la marcha". |
| ★8 | **Bucket `public = true`** | `GET /storage/v1/bucket/profile-original` o `.../profile-blurred` con `public: true`; o un bucket de foto preexistente | 3, 5 | **Abortar**. No promover con buckets públicos. Un bucket público invalida la privacidad certificada. |
| ★9 | **Unexpected Storage policy** | verifier de policies: existe SELECT, UPDATE o DELETE de cliente en `profile-original`; existe CUALQUIER policy de cliente en `profile-blurred`; dos policies INSERT; policy para `anon` | 5–6 | Abortar. **No crear una policy nueva para "arreglarlo"**; reconciliar contra el bloque canónico `d1ce2d6b…`. |
| 10 | **`user-media` touched** | cualquier cambio de `public`, límite, MIME, policy u objeto en `user-media` | 3, 5 | Abortar. Es ajeno a Photo (`DO_NOT_TOUCH`). |
| ★11 | **Missing canonical RPC after apply** | verifier P1C: cualquiera de los 9 RPC P1 ausente, firma distinta o grant incorrecto | 6 | FAIL ⇒ rollback P1A completo. `INCOMPLETE` ⇒ no aprobar. |
| 12 | **Verifier unreadable** | `UNREADABLE` en policies/grants por falta de canal SQL | 6 | No declarar PASS. El dueño aporta canal SQL de lectura antes de seguir. |
| 13 | **Rollback would drop rows/objects** | `PHOTO_P1_ROLLBACK.sql` detecta filas u objetos | post-4 | **Abortar el rollback y decidir con el dueño.** Nunca borrar fotos para poder revertir. |

## 3. Abortos del worker

| # | Condición | Detector | Momento | Acción |
|---:|---|---|---|---|
| ★14 | **Worker patch missing** | `grep -q "payload.ref !== QA_ALLOWED_REF" worker.ts` **encuentra** coincidencia (debe fallar); o `grep "payload.ref !== resolution.projectRef"` no encuentra | 7–10 | No arrancar. El release sin P1D rechaza Production. Aplicar P1D o volver a release anterior operativo. |
| ★15 | **Host not assigned** | `HOST_ASSIGNED != YES`; no hay host Linux verificado | 9 | No provisionar, no instalar, no arrancar. |
| 16 | **Preflight FAIL** | env file 0644 o dueño incorrecto; falta `sharp`; falta `worker.ts` o módulos; arch/OS no soportado | 10 | `PREFLIGHT_FAIL`; el servicio no debe arrancar. Corregir y repetir. |
| 17 | **`worker.ready` con ref/target incorrecto** | log sin `projectRef=uvggszuvxdrdbaaedqyr` o sin `target=production` | 11 | Stop + disable. No "esperar a que se arregle". |
| 18 | **Crash loop / `worker.fatal`** | `NRestarts` crece; `Start request repeated too quickly`; `worker.fatal` | 11 | Stop + disable; `ROLLBACK_RUNBOOK.md`. No revertir P1D (dejaría el worker inoperante). |
| 19 | **Secret in logs** | `eyJ…` o `SUPABASE_SERVICE_ROLE_KEY=` en journal | 11 | Stop + disable; rotar clave; incidente. |

## 4. Abortos funcionales de la verificación

| # | Condición | Detector | Momento | Acción |
|---:|---|---|---|---|
| 20 | **Anon can upload** | upload sin bearer → 200 | 17 | Abortar; la policy está mal o hay otro camino. |
| 21 | **Foreign user can upload / overwrite** | B escribe en `<A>/…` → 200; o upsert sobre objeto ajeno → 200 | 17 | Abortar. No añadir UPDATE "para que funcione upsert". |
| 22 | **Original readable directly** | `GET /storage/v1/object/authenticated/profile-original/<uid>/…` o bucket público → 200 con bytes | 15, 17 | Abortar. Privacidad rota. |
| 23 | **Blur readable directly** | lectura directa de `profile-blurred` con token de cliente → 200 | 15, 17 | Abortar. `profile-blurred` sólo lo escribe el worker. |
| 24 | **Two `ready` versions** | índice único violado, o dos filas `ready` para el mismo perfil | 14, 16 | Abortar. Invariante `profile_photo_one_ready` roto. |
| 25 | **Retired version authorized** | `photo_authorize_original` sobre versión `retired` → 200; blur de versión retirada → 200 | 16 | Abortar. |
| 26 | **Grant inherited by new version** | request `granted` de V1 válido para V2; authorize V2 sin request propio → 200 | 16 | Abortar. |
| 27 | **Unrelated data changed** | hash de tablas/listados no sintéticos distinto al baseline | 17 | Abortar y documentar. No "recuperar" sobrescribiendo. |
| 28 | **Blur presentation without P2** | `403 ONBOARDING_REQUIRED` cuando no se esperaba | 15 | **No es un fallo de Photo P1**: registrar `P2_PRESENTATION_DEPENDENCY` y no declarar presentación completa. |

## 5. Regla de escalado

- Un hard stop **no** se resuelve en el mismo paso ni por intuición.
- Se conserva evidencia (journal, respuestas, hashes de catálogo) **sin claves**.
- Se detiene la ventana y decide el dueño.
- Un rollback de esquema con datos u objetos **no** se fuerza: aborta y exige
  decisión.

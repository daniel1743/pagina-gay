# SECRET BOUNDARY · RECHECK

```
gate:       V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
fecha:      2026-11-03
objetivo:   approved/.output/public/assets (build cliente)
método:     escaneo local de sólo lectura; sólo recuentos, nunca valores
```

## 1. Resultado

| Chequeo | Resultado | Clasificación |
|---|---|---|
| Archivos JS escaneados | 114 | — |
| Valor literal de `SUPABASE_SERVICE_ROLE_KEY` en el bundle | **0** | `NONE` |
| Tokens con forma de JWT en el bundle | **0** | `NONE` |
| JWT con `role=service_role` | **0** | `NONE` |
| Texto `service_role` | **1** ocurrencia, 1 archivo | `NONSECRET_BUILD_TEXT_FINDING` |
| Nombre `SUPABASE_SERVICE_ROLE_KEY` | **0** | `NONE` |
| Ref QA `lbabocnkvdxjuddbaarn` | **12** ocurrencias, 1 archivo | `NONSECRET_BUILD_TEXT_FINDING` |

Archivo afectado: `runtime-BmDpMwhX.js` (único).

```
REAL_SECRET_VALUE_LEAK = 0
EXPLOITABLE_SERVICE_ROLE_MATERIAL = 0
```

Esto coincide con el escaneo previo
`approved/evidence/photo-upload-processing-r1/secret-scan.json`
(`REAL_SECRET_VALUE_LEAK: 0`, `EXPLOITABLE_SERVICE_ROLE_MATERIAL: 0`).

## 2. Por qué no es una fuga

- El valor de la clave de servicio **no aparece**: ni literal ni como JWT.
- Lo que aparece es la **palabra** `service_role` y la **ref pública** de QA.
  La ref viaja en cualquier URL de Supabase y no es un secreto.
- El bundle no contiene ningún token JWT: ni siquiera la clave anon se embebe
  en este build. Las credenciales se resuelven en runtime.

Clasificación correcta: `NONSECRET_BUILD_TEXT_FINDING`. Llamarlo "leak" sería
impreciso y ocultaría el hecho real: el build arrastra **texto de evidencia de
QA** que no debería viajar en una release de Production.

## 3. Recomendación

```
REGENERATE_PRODUCTION_BUILD_FROM_CLEAN_RELEASE_TREE
```

Pasos:

1. Construir Production desde un árbol de release **sin** los textos de
   evidencia de QA (capability/evidence manifests incluidos).
2. No copiar `.output/` entre entornos: regenerar.
3. Volver a ejecutar este escaneo sobre el bundle nuevo y exigir:
   - valor de la clave de servicio: 0;
   - JWT con `role=service_role`: 0;
   - ref QA: 0 en un build de Production.
4. Guardar el resultado como evidencia del build, no como evidencia de Photo.

Mientras el bundle actual no se publique como release de Production, el hallazgo
es informativo. Si se publicara tal cual, el problema sería de higiene de build,
no de secreto explotable.

## 4. Entornos

| Entorno | Ref | `QA_ALLOWED_REF` | `RUNTIME_TARGET` |
|---|---|---|---|
| `.env` + `.env.local` | `uvggszuvxdrdbaaedqyr` | ausente | ausente |
| `.env.qa-temp.local` | `lbabocnkvdxjuddbaarn` | ausente (no se usa en worker) | ausente |

Los valores de claves no se leyeron en claro, no se imprimieron y no se
copiaron a este paquete.

## 5. Estado

```
SERVICE_ROLE_VALUE_IN_CLIENT_BUNDLE = 0
REAL_SECRET_LEAK                    = 0
NONSECRET_BUILD_TEXT_FINDING        = YES (runtime-BmDpMwhX.js)
BUILD_RELEASE_TREE_CLEAN            = NO
RECOMMENDATION                      = REGENERATE_PRODUCTION_BUILD_FROM_CLEAN_RELEASE_TREE
```

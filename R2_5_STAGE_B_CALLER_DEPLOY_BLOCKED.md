# R2_5 Stage B — Caller migration deploy: bloqueo por delta no acotable

```
autorización:        RECIBIDA (EXPLICIT_BOUNDED_PRODUCTION_CALLER_DEPLOY_AUTHORIZATION)
candidato:           CONGELADO E INTACTO — 25/25 archivos, agregado bead985f…66ddc2
backend B2A:         aplicado y postestado verificado (2026-10-24)
target de producción: IDENTIFICADO — Vercel «pagina-gay.» · chactivo.com
deployment:          NO INICIADO
mutaciones:          0 (ni base de datos, ni build, ni despliegue)
commit · push · Stage C · retiro de lecturas raw: 0
```

**Veredicto:** `CALLER_DEPLOY_BLOCKED_UNBOUNDED_DELTA`

---

## 1. Lo que sí pasó el guard

| Comprobación | Esperado | Observado | Resultado |
|---|---|---|---|
| Archivos del candidato | 25 | 25 | ✅ |
| Agregado congelado | `bead985ff1f040c29cf36c37e21063862242224ce90e14d68d074a366e66ddc2` | idéntico (recalculado en vivo) | ✅ |
| Hashes por archivo | manifiesto congelado | 25/25 coinciden, 0 discrepancias | ✅ |
| RPC B2A presentes | `r25_safe_profile_list`, `r25_safe_top_participants` | confirmadas por el postestado del owner (2026-10-24) | ✅ |
| Fingerprints B2A | `8cb493f6…74bff`, `e3174af1…62ec96` | idénticos en el postestado | ✅ |
| Superficies Stage A | `7194f9d7…`, `780fa3f7…` | presentes | ✅ |
| Target de producción | aplicación Chactivo real | Vercel `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`, alias `chactivo.com` y `www.chactivo.com` | ✅ |

El candidato de llamadores sigue exactamente como se certificó: no se tocó ni un
byte, ni se añadió ni se retiró ningún archivo.

## 2. Lo que hizo fallar el guard — y por qué es bloqueante

### `no_unrelated_files_in_the_deployment_delta` → **FAIL**

Vercel no despliega 25 archivos: despliega **una build completa de la
aplicación**. El árbol de trabajo que contiene el candidato está en la rama
`integrar-cambios`, HEAD `4634076a` (2026-09-27), con **737 rutas fuera del
candidato**: 156 modificadas y 581 sin seguimiento. Un `vercel deploy` desde
aquí publicaría dos meses de trabajo no relacionado y no certificado.

### `production_matches_certified_baseline` → **FAIL**

La build viva es **anterior a toda la migración a Supabase**:

| Evidencia | Valor |
|---|---|
| Deployment en producción | `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` |
| Creado | 2026-08-27 — **58 días** |
| Deployments totales del proyecto | 3, el más nuevo de 58 días |
| Server | `Vercel` · `Last-Modified: Fri, 16 Oct 2026` |
| Bundle de entrada | `/assets/index-bc764c90.js` (1 668 196 B) |
| Marcas en el bundle | `firebase` 62 · `supabase` **0** · `room_presence` **0** · `r25_safe` **0** |

Producción ejecuta la aplicación **Firebase heredada**. No hay cliente Supabase,
no hay suscripción a `room_presence` y no hay ninguna llamada a las RPC seguras.
El candidato congelado asume un runtime Supabase que en producción no existe:
superponer 25 archivos ahí no funcionaría ni sería verificable.

### Por qué no hay rodeo dentro de la autorización

- **Deploy por CLI** → sube el árbol completo → 737 rutas ajenas.
- **Deploy desde Git** → exige commit y push → explícitamente prohibidos.
- **Deploy de un subconjunto** → Vercel no ofrece esa unidad.
- **Reconstruir un baseline limpio cuyo único delta sean los 25 archivos** →
  requiere reescribir el árbol de trabajo y commitear → fuera de alcance.

## 3. Lo que NO se hizo

- Sin `vercel deploy` de ningún tipo (ni preview ni producción).
- Sin `npm run build` (el guard ya había fallado antes de llegar ahí).
- Sin commit, sin push, sin cambio de rama, sin `stash`.
- Sin DDL/DML, sin crear ni modificar RPC, sin `psql` contra producción.
- Sin retirar políticas ni superficies raw.
- Sin Stage C, sin R3, sin R7, sin rollback.
- Sin manipular datos de usuarios reales para probar nada.
- Sin modificar el candidato congelado.

## 4. Opciones para desbloquear (decisión del owner)

### Opción A — Release de aplicación completa, con su propia certificación

Reconocer que Producción y el árbol de trabajo son dos aplicaciones distintas y
autorizar un release completo con su propio alcance, sus propias pruebas y su
propio plan de reversión. Es la única que pone en producción las RPC seguras.
Implica aceptar explícitamente el delta de 737 rutas.

### Opción B — Baseline limpio acotado (requiere commit y push)

Autorizar commit y push de un estado en el que el único delta respecto de
Producción sean los 25 archivos del candidato. Exige antes decidir qué se hace
con las otras 737 rutas y con el cambio Firebase → Supabase, que también es un
delta ajeno al candidato.

### Opción C — Identificar otro target de producción

Si el destino previsto para los llamadores Supabase no es `chactivo.com` —por
ejemplo un entorno de staging o un dominio distinto—, indicarlo. El gate se
recomputaría contra ese target.

## 5. Estado

```
R2_5_STAGE_B_CALLER_MIGRATION:  NO DESPLEGADO
R2_5_STAGE_B_RUNTIME:           NO CERTIFICADO
siguiente gate:                 decisión del owner entre A, B o C
```

**Estados no emitidos:** `R2_5_STAGE_B_CALLER_MIGRATION_DEPLOYED`,
`R2_5_STAGE_B_RUNTIME_PASS`, `READY_FOR_R2_5_STAGE_C_PREPARATION`,
`R2_5_STAGE_C_STARTED`, `R2_5_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY`,
`PRODUCTION_READY`.

Los únicos estados que siguen vigentes son
`R2_5_STAGE_B2A_APPLIED` y `R2_5_STAGE_B2A_POSTSTATE_PASS`, del gate anterior.

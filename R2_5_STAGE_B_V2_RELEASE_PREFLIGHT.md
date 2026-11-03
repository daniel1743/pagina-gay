# R2.5 Stage B — Preflight del release Chactivo V2

- Tarea: `R2_5_STAGE_B_CLEAN_RELEASE_BASELINE_PREPARATION`
- Modo: `LOCAL_RELEASE_BASELINE_PREPARATION_ONLY`
- Owner: Daniel
- Rama: `integrar-cambios` · HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` · 1 commit por delante de `origin/main` (`c6cbad65`)
- Fecha de este preflight: 2026-10-24
- **Veredicto: `RELEASE_BASELINE_DEFINED_PENDING_OWNER_AUTHORIZATION`**

Nada se ha confirmado, empujado ni desplegado. Los quince permisos del paquete están en `false`
(`authorizations_honoured` en el manifiesto). Este documento es el expediente; la decisión sigue
siendo del owner.

---

## 1. Qué se construyó

| Artefacto | Contenido | Tamaño |
| --- | --- | --- |
| `R2_5_STAGE_B_V2_RELEASE_DELTA_CLASSIFICATION.json` | 911 rutas del delta con categoría, motivo, sha256 y bytes | 312 894 B |
| `R2_5_STAGE_B_V2_RELEASE_BASELINE_MANIFEST.json` | conjunto de release, hashes agregados, pruebas, plan de commit/deploy/rollback | 47 749 B |
| `R2_5_STAGE_B_V2_RELEASE_DEPENDENCY_GRAPH.md` | grafo de módulos, interruptor de backend, código muerto | este mismo directorio |
| `R2_5_STAGE_B_V2_RELEASE_PREFLIGHT.md` | este expediente | — |

## 2. El delta, clasificado

`git status --porcelain -uall` devuelve **911 rutas** (156 modificadas + 755 sin seguimiento). El
paquete hablaba de 737 porque `git status` sin `-uall` colapsa directorios enteros en una sola línea;
911 es el mismo árbol contado por archivo. La diferencia está anotada dentro del artefacto.

| Categoría | Rutas |
| --- | ---: |
| `REQUIRED_FOR_V2_RELEASE` | 166 |
| `REQUIRED_DEPENDENCY_OF_STAGE_B` | 14 |
| `LEGACY_FIREBASE_ONLY` | 22 |
| `UNRELATED_WORK` | 27 |
| `UNFINISHED_OR_UNCERTIFIED` | 45 |
| `GENERATED_OR_LOCAL_ONLY` | 168 |
| `SAFE_TO_EXCLUDE_FROM_RELEASE` | 469 |
| **Total** | **911** |

**Conjunto de release = 180 rutas** (166 + 14).

## 3. El release, congelado

| Conjunto | Archivos | SHA-256 agregado |
| --- | ---: | --- |
| Delta del release (lo que iría al commit) | **180** | `ff15f1577813ef79b3b9414803507120518e5148e3e912c2caa64a2e666257f4` |
| Árbol del release (`src/**`, `public/**`, `plugins/**`, config raíz) | 430 | `fada105ee0fb68b9fb595d7cebf37cd9a50f2c731ea097e01d4f9a8c80a7c831` |
| Salida construida (`dist/`) | 133 | `88bcb2fccb82a6c386039f705738394eb6d47f0f568e062f3a233f0ce47ab0d5` |

Método: sha256 sobre registros `path\0sha256\n` ordenados byte a byte por ruta. Del conjunto de 180,
la lista completa de rutas con su hash individual vive en `release_set.files` del manifiesto.

## 4. Validación local ejecutada

| Gate | Comando | Resultado |
| --- | --- | --- |
| Build completo | `npm run build` | **exit 0**, 1m37s, guard de secretos PASS, 12 rutas SEO generadas |
| Gate de `package.json` | `npx vitest run` | 7 archivos, **70/70** |
| Contrato Stage B | `node --test tests/r25-stage-b4-contract.test.js` | **3/3** |
| Adaptadores seguros + polling | `node --test` × 3 | **10/10** |
| Migración de llamadores + E2E local | `vitest` × 2 | **12/12** |
| Contratos de módulos enviados | `vitest` × 5 | **37/37** |
| **Total verde** | | **132 pruebas** |
| Candidato congelado | recálculo sha256 | `bead985f…` coincide, **0 discrepancias de 25** |

**Dos pruebas rojas, ambas obsoletas y ambas sin seguimiento en git:**

- `tests/realtime-notification-registry.test.js` (C3) espera `fromUsername: 'A5 Otro'` del join crudo
  que Stage B retiró; el llamador migrado devuelve el marcador documentado.
- `tests/supabase-schema-contract.test.js` exige `author:profiles(...)` dentro de
  `supabaseChatService`, exactamente el join que Stage B eliminó.

Ninguna está en `package.json`, así que no bloquean ningún gate real. Están clasificadas
`UNFINISHED_OR_UNCERTIFIED`: hay que reescribirlas contra el contrato seguro antes de admitirlas como
puerta.

## 5. Entorno requerido

Presentes en Vercel Producción: `VITE_ENABLE_SUPABASE`, `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY` y las diez `VITE_FIREBASE_*`.

Ausentes: `VITE_AUTH_PROVIDER` (el selector de identidad — **no hace falta para este release**;
sí para el cutover), `VITE_FIREBASE_VAPID_KEY` (push, opcional) y
`VITE_FIRESTORE_FORCE_LONG_POLLING` (opcional). Ningún valor fue leído por el agente.

`VITE_AUTH_PROVIDER` ausente ⇒ `isSupabaseAuthEnabled()` es `false` ⇒ se conserva la identidad
Firebase y las ramas migradas quedan inertes. **El release no cambia la identidad de nadie.**

## 6. Las siete condiciones de parada

| # | Condición | Estado | Evidencia |
| --- | --- | --- | --- |
| 1 | La frontera del release no se puede determinar | **No se cumple** | 911 rutas clasificadas, 0 sin regla |
| 2 | Una dependencia requerida tiene comportamiento sin certificar | **No se cumple** | grafo con 0 imports sin resolver; las 3 piezas inertes de Stage B están certificadas |
| 3 | El build local falla | **No se cumple** | exit 0, guard PASS |
| 4 | El entorno de Producción es desconocido | **No se cumple** | variables inventariadas; el release no necesita ninguna nueva |
| 5 | El release exige acciones destructivas sobre Firebase | **No se cumple** | ningún script del conjunto escribe ni borra |
| 6 | El release exige Stage C o el retiro del raw-read | **No se cumple** | 0 `DROP POLICY`, 0 `REVOKE`; las políticas crudas intactas |
| 7 | El alcance se sale de Chactivo V2 | **No se cumple** | `v2-integration/` (38 395 archivos), CHAT2 (27) y 469 artefactos de auditoría quedan fuera |

Ninguna se disparó. El preflight llega hasta aquí y se detiene.

## 7. Pruebas de seguridad exigidas

| Afirmación | Resultado |
| --- | --- |
| No se empaqueta migración de datos de usuarios | ✅ ningún script del release escribe en Firestore ni en Postgres |
| No se empaqueta limpieza destructiva de Firebase | ✅ `LIMPIAR-BANS`, `DESBLOQUEAR-TODOS`, `cleanupSpamMessages` no son alcanzables desde `src/main.jsx` |
| No se empaqueta trabajo de Stage C | ✅ ninguna política cruda se retira |
| No se empaqueta el retiro del raw-read | ✅ solo cambió código de llamadores, que es Stage B |
| No se empaquetan archivos de otros proyectos | ✅ `v2-integration/`, CHAT2 y auditoría fuera |

## 8. Plan de commit — **NO EJECUTADO**

1. Crear rama de release desde `4634076a`. Sin merge, sin rebase.
2. `git add <ruta>` para cada una de las 180 rutas. **Nunca** `git add -A` ni `git add .`.
3. Verificar que el conjunto preparado reproduce `ff15f157…` antes de confirmar.
4. Confirmar con el mensaje congelado. Sin `--amend`, sin firma, sin push.
5. Re-ejecutar los cinco gates verdes y el build desde un checkout limpio para reproducir el
   agregado de `dist`.

Quedan fuera del commit: 168 generados/locales, 469 seguros de excluir, 27 no relacionados,
45 sin certificar y 22 `LEGACY_FIREBASE_ONLY`.

## 9. Plan de despliegue — **NO EJECUTADO**

Requiere `EXPLICIT_CHACTIVO_V2_CLEAN_COMMIT_AND_DEPLOY_AUTHORIZATION`.

1. Construir desde el árbol confirmado, no desde el árbol sucio.
2. Comprobar que el agregado de `dist` es `88bcb2fc…`.
3. Desplegar a Vercel Producción con `VITE_AUTH_PROVIDER` **ausente**.
4. Humo: carga, lectura y escritura por las rutas Firebase, sin errores nuevos en consola.
5. Solo después, y con autorización separada, poner `VITE_AUTH_PROVIDER=supabase`.

## 10. Rollback

Promover el despliegue anterior: `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z`. No hay cambio de esquema ni de
datos, así que no hace falta rollback de base de datos. Requiere autorización del owner: revertir es
una acción de cara al exterior.

## 11. Riesgos abiertos

1. El contenido vivo **precede** al cableado de Supabase que está en el repositorio desde el
   `2026-01-06`: el bundle en Producción tiene 0 literales `supabase`. La fecha de despliegue
   (`2026-08-27`) no refleja una revisión de contenido de 2026-08.
2. Desplegar este árbol **es un release de producto completo** —sistema visual nuevo, controles de
   OPIN, componentes de marca—, no una migración acotada de llamadores. El owner debe dimensionarlo
   así.
3. Dos pruebas obsoletas fallarán si alguien las conecta a un gate sin reescribirlas.
4. El estado de despliegue de la Edge Function `ai-moderate` es desconocido; si falta, la moderación
   de banda ambigua degrada.
5. `VITE_FIREBASE_VAPID_KEY` falta en Vercel: el push sigue degradado, igual que hoy.

## 12. Estados

Emitido por este gate:

```
READY_FOR_EXPLICIT_CHactivo_V2_CLEAN_COMMIT_AND_DEPLOY_AUTHORIZATION
```

Deliberadamente **no** emitidos: `R2_5_STAGE_B_CALLER_MIGRATION_DEPLOYED`, `R2_5_STAGE_B_RUNTIME_PASS`,
`READY_FOR_R2_5_STAGE_C_PREPARATION`, `R2_5_COMPLETE`, `PRODUCTION_READY`.

Parada aquí: sin commit, sin push, sin despliegue, sin mutación de base de datos.

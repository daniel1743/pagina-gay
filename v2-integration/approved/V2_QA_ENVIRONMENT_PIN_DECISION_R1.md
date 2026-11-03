# V2 · QA environment pin — decision package R1

Gate 6 · L2 · **READ_ONLY / DESIGN_ONLY** · 2026-10-27 · workspace `v2-integration/approved`

No se modificó ningún archivo de `src/contracts/**`, ni backend, ni Agent 2/3, ni Supabase, ni Production. Este documento no aplica cambios: decide entre opciones.

---

## 1. Estado actual auditado (no se asumió el reporte viejo)

| Pieza | Archivo | Qué hace hoy |
|---|---|---|
| URL de proyecto esperada | `src/contracts/runtime.ts:107` | `EXPECTED_SUPABASE_URL = 'https://uvggszuvxdrdbaaedqyr.supabase.co'` — **ref de Production**, constante del contrato. |
| Validador público | `src/contracts/runtime.ts:109-121` | `validatePublicEnvironment(url, anonKey)` exige exactamente esa URL y un JWT `anon` cuyo `ref` sea `uvggszuvxdrdbaaedqyr`. Cualquier otro proyecto → `INVALID_INPUT`. |
| Manifest de entorno | `src/contracts/environment-manifest.json` | `projectRef: uvggszuvxdrdbaaedqyr`; `VITE_SUPABASE_URL.expected` = producción; `VITE_SUPABASE_ANON_KEY.provided: false`; `runtimeAdapter: "unavailable"`; `autoConnect: false`; `privilegedKeysAllowedInClient: false`; `callbackAllowlistConfigured: false`. |
| Composición del runtime | `src/v2/runtime.tsx:18-30` | `productionPorts = gatePorts(createUnavailablePorts())`. **No hay ninguna entrada de entorno**: el cliente no tiene adaptador de red que apuntar. |
| Gate global de disponibilidad | `src/v2/availability.ts` | Todo opera sólo si `capabilities.json` marca `CERTIFIED_AVAILABLE` con evidencia. Hoy: `remoteCertification: false`, `catalogGate: CLOSED…`, todas las operaciones `NOT_IMPLEMENTED_YET`. |
| LOCAL VISUAL QA | `src/qa/session.ts`, `src/qa/overlay.ts` | Doble cerradura `import.meta.env.DEV === true && VITE_LOCAL_VISUAL_QA === 'true'`; sólo lecturas ficticias; mutaciones y `subscribe` delegan en el adaptador real (fail-closed). |
| Harness de revisión | `src/review/{ReviewApp.tsx,importmap.ts}` | Remapea `contracts/runtime`, `capabilities.json` y los ports de propuestas a shims **dentro de su propio entry** servido por un plugin `apply: serve`. |
| Validador en pipeline | — | **No existe**. Ningún script de build/arranque llama `validatePublicEnvironment`; sólo `src/test/contracts.test.ts:18` lo ejercita (caso de clave `REPLACE_ME`). Nadie lee `environment-manifest.json` desde código. |
| Target de despliegue | `.output/nitro.json` | `preset: "cloudflare-module"`, `nitro 3.0.260603-beta`, `serverEntry: server/index.mjs`; se genera `wrangler.json`. **No hay `vercel.json`.** Vercel sería hoy un destino hipotético, no el pipeline real. |

Comprobaciones empíricas de esta auditoría (build de producción de Gate 5, `.output`):

- `attachLocalVisualQaPorts`, `qaRead` y cualquier fixture (`Camila`): **0 apariciones** en cliente y servidor → la capa QA está tree-shaken.
- Sólo sobrevive `public/assets/session-*.js` (1,17 kB) con la etiqueta `QA VISUAL LOCAL` y la clave `VITE_LOCAL_VISUAL_QA`, porque `currentEnv()` lee `import.meta.env` por acceso dinámico (cast) y eso impide el reemplazo estático.
- Prueba adicional: build con `--mode development` **y** `VITE_LOCAL_VISUAL_QA=true` → la capa QA tampoco aparece. El config de TanStack/Lovable fuerza el modo de producción en `build`, así que la cerradura no depende sólo del `--mode`.

**Conclusión del estado actual:** L2 sigue abierto y es más profundo que "falta una variable". Hay tres hechos simultáneos: (a) el único validador del contrato **sólo acepta Production**; (b) el runtime **no tiene** adónde apuntar (no hay adaptador de red); (c) no existe canal de configuración por entorno fuera del contrato. Por eso "apuntar V2 real a QA" hoy exigiría editar `src/contracts/**` — prohibido en esta cola — o saltarse el validador.

## 2. Restricciones aplicables

- `src/contracts/**` es de engineering: no se modifica desde Agent 1.
- Production no puede dejar de ser fail-closed; ningún build puede quedar apuntando a un proyecto equivocado por omisión.
- Sin Supabase, sin SQL, sin deploy en esta cola.
- Nada de secretos en cliente (`privilegedKeysAllowedInClient: false`).

## 3. Opciones

### A · Environment override certificado

Una variable explícita (`VITE_ENVIRONMENT=qa`) selecciona entorno; una capa nueva **fuera** de `src/contracts` valida `{url, anonKey}` contra una allowlist cerrada (`production`, `qa`) y comprueba que el JWT `anon` corresponda al ref elegido. `validatePublicEnvironment` del contrato se deja intacto y se usa sólo para Production.

- **Seguridad:** alta si la allowlist es cerrada y el valor desconocido **deniega** (nunca cae a Production). El riesgo residual es un override libre mal escrito; se elimina exigiendo enumeración, no URL libre.
- **Production accidental:** el vector real es "QA deploy sin la variable" → si el default fuese Production, ese deploy hablaría con Production. Mitigación obligatoria: sin variable, **fail-closed** (no Production por defecto), más un chequeo en build que falle si `VITE_ENVIRONMENT` falta o no está en la allowlist.
- **Impacto contractual:** ninguno sobre archivos, pero **duplica la validación**: el contrato seguirá rechazando QA, así que QA se validaría por una capa paralela. Divergencia futura probable (el contrato no "bendice" QA).
- **Tests:** unitarios de allowlist (ref correcto, ref cruzado, clave de otro proyecto, valor desconocido, ausencia de variable), más un test estático de que `src/contracts/**` no cambió.
- **Rollback:** quitar la variable y la capa → comportamiento actual.
- **Vercel:** variables por entorno (Production/Preview/Development). En Vercel, un Preview hereda variables si no se separan: hay que crear una matriz explícita y marcar Preview como no-Production. Con el pipeline actual (Cloudflare worker) esto ni siquiera existe todavía.
- **Certificación futura:** deja el camino abierto, pero la certificación de QA quedará fuera del contrato hasta una revisión de engineering.

### B · Environment manifest por entorno

Extender el patrón de `environment-manifest.json` a una carpeta propia **fuera del contrato**: `src/v2/environments/production.json`, `qa.json`, con la misma forma (projectRef, variables esperadas, adapter, autoConnect, callbacks) y un selector explícito. Production se valida además **contra** el manifest del contrato (debe coincidir en ref y URL), QA contra su propia entrada.

- **Seguridad:** igual o mejor que A: los datos son estáticos y revisables en PR; no hay URL libre ni clave en el repo (`provided: false`).
- **Production accidental:** el selector ausente → fail-closed; y un test estructural exige que el manifest `production` sea idéntico al del contrato, así que un deploy mal configurado no puede "parecerse" a QA sin que un test lo diga.
- **Impacto contractual:** cero archivos tocados; se añade una capa de datos. El contrato sigue siendo autoridad de Production; los manifests nuevos son su reflejo verificado.
- **Tests:** equivalencia `production.json` ↔ `environment-manifest.json` del contrato; `qa.projectRef ≠ production.projectRef`; ausencia de claves privilegiadas; selector desconocido → denegado.
- **Rollback:** borrar carpeta y selector.
- **Vercel:** una sola variable (`VITE_ENVIRONMENT`) selecciona el manifest; misma matriz de entornos que A. Al ser estático, permite revisar en el PR exactamente qué se desplegará.
- **Certificación futura:** es el hogar natural: cuando engineering certifique QA, el contrato puede apuntar a esta estructura en lugar de duplicarla.

### C · Adaptador / harness QA separado

Consolidar el patrón que ya existe (`src/review` + import map) en un entry QA propio con su propia composición de ports; el bundle real queda Production-only y no existe ninguna rama de entorno en el código de la app.

- **Seguridad:** la más alta. Ninguna variable puede convertir el bundle real en QA; el código QA no entra en el artefacto (verificado hoy: 0 apariciones de la capa en `.output`).
- **Production accidental:** nula por construcción (el harness no puede hablar con Production: no tiene adaptador real).
- **Impacto contractual:** cero.
- **Tests:** los del harness, más un guard que falle si aparece composición QA en `.output` (hoy sería trivialmente verde y protege el futuro).
- **Rollback:** eliminar el entry.
- **Vercel:** el harness es `apply: serve` (dev-only), así que no se despliega; **tampoco puede servir como "QA real"** desplegado.
- **Certificación futura:** no puede certificar nada: es presentación con fixtures, no un entorno.

## 4. Comparación

| Criterio | A · override certificado | B · manifest por entorno | C · harness separado |
|---|---|---|---|
| Seguridad | Alta (allowlist cerrada) | Alta (datos revisables) | **Máxima** |
| Production accidental | Riesgo si hay default; se elimina con fail-closed + chequeo de build | Bajo; test de equivalencia con el contrato | **Nulo** |
| Impacto contractual | 0 archivos, pero **duplica validación** | 0 archivos; contrato sigue autoridad de Production | 0 archivos |
| Tests | Allowlist + guard de contrato | Equivalencia, no-fuga, selector | Harness + guard de tree-shake |
| Rollback | Quitar variable | Borrar carpeta | Eliminar entry |
| Vercel | Matriz de env vars; Preview es el riesgo | Matriz de env vars; más auditable | No aplica (dev-only) |
| Certificación futura | Posible, fuera del contrato | **Camino natural** | No aplica |

## 5. Recomendación

1. **Ahora: C.** Es la única opción que puede ejecutarse sin contrato, sin backend y sin riesgo de Production, y ya está a medio construir (`src/review` + import map + LOCAL VISUAL QA). Cierra L2 en lo que hoy es posible: revisión visual fiel de las pantallas reales.
2. **Cuando exista un adaptador de backend certificado para QA: B**, con el test de equivalencia `production.json` ↔ `environment-manifest.json` como cerradura. B hereda la revisabilidad de un manifest y no duplica la validación (el manifest de Production *es* el del contrato, verificado).
3. **A no como default.** Un override plano es exactamente el mecanismo que produce el accidente "Preview apuntando a Production", y obliga a mantener dos validadores. Sólo tendría sentido como atajo temporal con allowlist cerrada, fail-closed por ausencia y chequeo de build obligatorio.

**Estado de la decisión: `OWNER_DECISION_REQUIRED`.** Este gate no aplica ninguna de las tres.

## 6. Precondiciones para cerrar L2 de verdad (checklist de engineering)

- [ ] Revisión contractual que admita un segundo `projectRef` (hoy `EXPECTED_SUPABASE_URL` es única y QA se rechaza por diseño). Sin esto, "QA real" es imposible aunque exista B.
- [ ] Adaptador de backend certificado: hoy el cliente no tiene red (`createUnavailablePorts`) y el gate global deniega todo.
- [ ] Manifest de QA con `autoConnect: false` y `provided: false` hasta que exista certificación.
- [ ] Matriz de entornos del target real (hoy `cloudflare-module`; Vercel exigiría otro preset y su propia matriz).
- [ ] Guard de build: entorno ausente o desconocido → **falla**, nunca cae a Production.
- [ ] Guard de artefacto: ninguna composición QA en `.output` (hoy verde: 0 apariciones).

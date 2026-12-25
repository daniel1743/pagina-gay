# CHACTIVO V2 — Canonical Frontend Import Report

Owner: Daniel. Encargo `CHACTIVO_V2_CANONICAL_FRONTEND_IMPORT`, fase `POST_R0_CANONICAL_INTEGRATION`. Fecha: **22-10-2026, America/Santiago**. Estrategia: LOVABLE_FRONTEND_FINAL_CODEX_INTEGRATION.

## 1. Resultado

**Checkpoint frontend canónico establecido en `v2-integration/approved/`.** Se importaron los **349 archivos exactos** de la fuente derivada certificada en R0. Instalación congelada, typecheck, 18/18 archivos y 165/165 pruebas, build e integridad posterior: **PASS**. No hubo cambios de código, dependencias, contratos o visual respecto a esa fuente.

Se emiten **V2_CANONICAL_FRONTEND_IMPORTED**, **V2_FRONTEND_REPRODUCTION_VERIFIED** y **READY_FOR_R1_B01_REVIEW**, limitados al checkpoint local y su reproducción. No se emiten V2_BACKEND_CONTRACTS_READY, LOVABLE_FUNCTIONAL_WIRING_READY o PRODUCTION_READY.

El packet documental siguiente quedó preparado por separado después de superar estas guardas: [R1 B01 — revisión de preflight y ejecución](CHACTIVO_V2_R1_B01_PREFLIGHT_AND_EXECUTION_REVIEW_PACKET.md). No se ejecutó B01 ni SQL. Ese packet identifica condiciones pendientes para revisar una ejecución futura; no autoriza apply.

## 2. Fuente, autorización y destino

| Control | Resultado |
| --- | --- |
| Fuente exclusiva | `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r0-tls-20261022/CHACTIVO_V2_R0_BOUNDED_FIXES_SOURCE.zip` |
| SHA-256 calculado/esperado | **`0cec88953c77d7f19c450c809b51f9e6f142ba20dd361805487247f49e456aaa`**, coincidencia exacta |
| Archivos / bytes fuente | **349 / 39.697.559** |
| Destino canónico | `C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat/v2-integration/approved/` |
| Estado anterior del destino | Sólo `.gitkeep`, sin WIP o colisiones de archivos |
| Autoridad de ubicación | Handoff, sección 3: approved reservada para fuente aprobada; aplicación autocontenida con su propio package/lock |
| Autoridad de importación | Pedido explícito actual de Daniel, identificado por tarea y hash de la fuente derivada |
| Equivalencia previa a instalar | 349/349 archivos con hash idéntico al ZIP y al manifiesto final R0 |

La instrucción actual autoriza esta importación concreta y sustituye el estado histórico «SIG pendiente» para este candidato. No se volvió a solicitar aprobación visual/SIG. Se preservaron los README/documentos históricos del receptor y del artefacto, aunque describan fases anteriores. Este informe registra el estado vigente; recibir otro ZIP no autoriza sustituir este checkpoint.

Se comprobaron rutas ZIP sin traversal, absolutas, drive paths, enlaces simbólicos o duplicados, y ausencia de node_modules, builds o repositorio .git en la fuente. Se leyó y conservó AGENTS.md del candidato. No se importó desde el árbol temporal con dependencias instaladas; se extrajo únicamente el ZIP derivado autorizado.

El directorio approved es la aplicación V2 independiente; `v2-integration/package.json` continúa siendo el paquete receptor de contratos. V1 conserva su package, lock, configuración, rutas y grafo. No se mezclaron manifests, instalaron dependencias en la raíz o añadieron wrappers/SDK de V1. incoming, referencia Magic y receptor previo permanecen intactos.

## 3. Verificación ejecutada en el destino canónico

Todos los comandos se ejecutaron secuencialmente desde `v2-integration/approved/` con el Bun portable **1.3.3 (274e01c7)** ya fijado en R0. SHA-256 del binario: `2897da86db2cff7bb4174e2e3ec53545126e9da622af7d23ae226846694c8bca`.

| Comando | Resultado observado |
| --- | --- |
| `bun install --frozen-lockfile` | **Exit 0**, 520 paquetes, 70,23 s; cero errores TLS |
| `bun run typecheck` | **Exit 0**, `tsgo --noEmit` |
| `bun run test` | **Exit 0**, **18/18 archivos y 165/165 pruebas**, 33,27 s |
| `bun run build` | **Exit 0**, cliente/servidor de producción en `.output` |

Se mantuvieron `NODE_USE_SYSTEM_CA=1`, `npm_config_strict_ssl=true` y el prefijo PATH de Bun sólo en esos procesos, según la resolución TLS de R0. No se deshabilitó validación, importó una CA, modificó registry o variable persistente. No se usó npm/pnpm/yarn para instalar. Se conservaron bunfig y su guard de antigüedad de paquetes.

La suite actual descubrió y ejecutó los 18 archivos, sin modificar tests, config o filtros de consola. setup.ts sólo configura matchMedia/scrollTo; el wrapper console.error existente reenvía diagnósticos al original. No se encontraron selecciones `.only`, omisiones `.skip` o filtros globales de warnings en los puntos revisados. El log íntegro actual no muestra advertencias React act o errores no manejados. Los resultados de R0 se mantienen separados de esta ejecución posterior a importar.

Los avisos de Vite sobre vite-tsconfig-paths y de inlineDynamicImports/codeSplitting permanecen visibles en build.log; no se refactorizó configuración para quitarlos. La generación de wrangler/config es salida del toolchain, sin deploy. `.output/package-lock.json` lo genera Nitro como artefacto; no es un lock fuente regenerado ni una instalación npm.

## 4. Equivalencia y contratos

**Diferencias fuente certificada→frontend canónico: cero en los 349 archivos.** La única entrada adicional del árbol de fuente es `.gitkeep`, metadata de repositorio preexistente y sin cambios. Wrappers de integración: **0**. node_modules, `.output` y `.wrangler` se generaron después al verificar, no se importaron como fuente.

El build existente vuelve a generar `public/sitemap.xml` añadiendo un LF final, igual que en R0. Se guardaron hashes de esa salida 108→109 bytes y se restauraron los bytes exactos del ZIP para preservar el checkpoint fuente. No se modificó código o generador y `.output` conserva su salida de build. Esta restauración está enumerada en `generated-asset-restoration.json`; no queda una cuarta corrección ni un cambio silencioso del asset.

package.json, bun.lock y bunfig.toml permanecen idénticos al origen. Lock SHA-256: `350a6fe74a71ceed5f65e3e085f89e0cdb78c7b8628e805b3f008ce641dec5ca`. No se actualizaron versiones ni resolvieron dependencias fuera del lock.

Los cinco contratos tienen **el mismo hash en fuente ZIP, receptor previo, importación y verificación post-build**:

| Contrato bajo `src/contracts/` | SHA-256 |
| --- | --- |
| models.ts | `e3c4fcca3da2e778966a6d0911dd76aab2124bd1bdbcf10d7d255465bf115e26` |
| ports.ts | `68289deb23b93fe3cd3de7eac97090360584376a9df6f7cd018357773e179f65` |
| runtime.ts | `d5d27b3efe45f1e87868d2923c21941b91ccbecef32b807b33252f365a76b788` |
| capabilities.json | `02a8d46c0f0e8a7f94cc0b2b998d9eb8d43b0e7a23c388792731c7f78527f4cf` |
| environment-manifest.json | `b3bcc55560c1aae92123648982778e9cc17b17ffa32641b3f20b3da633710eb1` |

Versión canónica de diseño `2.0.0-design.1`, sin renombrarla estable. Sus **96 capacidades siguen disponibles=false y evidence=null**. La composición productiva sigue siendo `gatePorts(createUnavailablePorts())`; no se habilitó Auth, datos o mutaciones remotas.

## 5. Seguridad y producto preservado

Se escanearon **220 archivos de texto de la fuente** y **184 de salida de build** para JWT, claves privadas, secret/PAT Supabase, claves de proveedores conocidas, URI PostgreSQL con contraseña e imports Firebase: **cero candidatos** en los patrones comprobados. No se añadieron credenciales, service_role cliente, SDK Admin o un segundo backend. Los hosts encontrados en los bundles coinciden con la salida R0 certificada, sin endpoints adicionales. El harness `/__review` no aparece en el build productivo.

El primer barrido amplio de términos señaló `firebaseRuntime` en un bundle cliente y uno SSR. La revisión registró ambos como la misma **entrada literal del manifiesto que excluye Firebase**, `NOT_NEEDED_V2`, available=false y UNSUPPORTED. Se conservó el resultado inicial y la clasificación posterior en evidencia; no se borró la entrada ni se ocultó un SDK. Imports Firebase, dependencias directas Firebase y candidatos de runtime Firebase: **0**.

Este análisis estático no garantiza ausencia matemática de cualquier secreto ni certifica permisos runtime. Las referencias de documentación, namespaces y ejemplos de dependencias no son evidencia de solicitudes remotas realizadas. No se contactó el proyecto Supabase.

Landing/Assistant, Ahora, OPIN, Esencias, Chat, Personas, Perfil, navegación, paleta, tipografía, responsive y microinteracciones permanecen byte idénticos a la fuente certificada. Las tres correcciones R0 ya están incluidas; no se volvieron a editar. No se hizo una nueva auditoría visual de navegador ni se atribuye una certificación visual a typecheck o tests.

Se preservan Esencias como MVP, tipos Esencia/Tema Esencia, texto inicial y propuestas de replies/likes/repost/private_save/share/report, sin expiración aprobada; Álbum/Album Pass MVP con autoridad backend pendiente; push P0 obligatorio pendiente; Assistant aprobado con IA exclusivamente servidor pendiente. Sus propuestas no se eliminaron ni se conectaron a backend o mutaciones canónicas.

## 6. Evidencia, preservación y próximo packet

Evidencia privada: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-canonical-import-20261022/`.

Contiene los once artefactos exigidos: source-artifact-sha256.txt, pre-import-workspace-manifest.json, imported-source-manifest.json, source-vs-import-diff.json, install.log, typecheck.log, tests.log, build.log, canonical-contract-hashes.json, security-scan.json y post-import-workspace-manifest.json. El manifiesto importado enumera cada uno de los **349 paths y hashes exactos**; el diff enumera metadata permitida y cero diferencias de fuente. También se retienen exit codes, snapshots git, restauración del asset generado y hashes de evidencia. El registro de checkpoint es `canonical-checkpoint.json`.

Se inventariaron **1.378 archivos preexistentes**, incluidos ocultos/ignorados y configuración, excluyendo .git, dependencias y directorios de build declarados. Todos conservan su hash y ubicación. Esto acredita preservación de V1, receptor y WIP anterior dentro de ese inventario; no se interpreta una diferencia de alcance de conteo frente a informes previos como archivos nuevos o drift. No hubo reset, stash, limpieza destructiva, commit o push.

Adiciones de esta fase: 349 archivos fuente bajo approved y dos documentos nuevos en la raíz, este informe y el packet B01 de revisión; además de dependencias/salidas locales generadas al verificar. Archivos preexistentes modificados o eliminados: **0**. El árbol aprobado es el checkpoint autocontenido, sin cambio al entry de V1 o al despliegue actual.

El siguiente packet está **PREPARADO PARA REVISIÓN, NO PARA APPLY AUTOMÁTICO**. Señala hashes congelados y delta de un único helper; requiere destino/estado frescos y completar guardas de cuerpo/owner/ACL, que el wrapper histórico no acredita por sí solo. Los antiguos conteos CH-01 no sustituyen el inventario AF2 completo. No se recapturó catálogo remoto ni se ejecutó un ensayo SQL en esta fase.

Contadores: importación canónica frontend=1; nuevas correcciones/refactors=0; SQL/DDL/DML/RPC negocio=0; B01 apply=0; cambios Auth/Storage/Realtime/Firebase=0; schema Esencias/álbum/push/IA=0; importación histórica real=0; deploy/DNS/cutover=0; commit/push/envío Lovable=0. G-CATALOG permanece cerrado para el corte AF2; los gates funcionales/backend y de lanzamiento siguen pendientes.

**Cierre: V2_CANONICAL_FRONTEND_IMPORTED; V2_FRONTEND_REPRODUCTION_VERIFIED; READY_FOR_R1_B01_REVIEW.**

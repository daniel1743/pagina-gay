# V2_LAST_8_GATES_INDEPENDENT_FORENSIC_AUDIT_R1

Auditoría independiente de evidencia de los ocho gates declarados para Chactivo V2.

## Alcance y límites

- Repositorio canónico inspeccionado: `v2-integration/approved`.
- Modo: solo lectura sobre source, tests, SQL, Git y artefactos preservados.
- No se modificó source, tests, SQL, QA, Production, deploy, Git add, commit ni push.
- Este paquete es el único entregable nuevo; no es una corrección del producto.
- Los claims remotos se clasifican como no verificados cuando no existe evidencia reproducible local o catálogo SQL.

## Método

Cada conclusión siguió `CLAIM -> EVIDENCE -> REPRODUCTION -> VERDICT`.

Se recalcularon SHA-256 de los seis paquetes relevantes. Todos sus manifests declararon exactamente los archivos presentes y coincidieron: sin missing, extra ni mismatch.

Reproducciones ejecutadas:

- Runner offline Principal-only: `500` source/importable, `0` quarantined, `0` duplicates, `33` replies, `OPIN=0`.
- Runner offline corpus completo: `1183` source, `1182` importable, `1` quarantined, `256` posts, `427` comments, `0` orphan/duplicate.
- Adapter suite: `26/26 PASS`.
- `tsgo --noEmit`: PASS.
- Tree G0 con el algoritmo declarado: `873` entradas, hash `2f05a3beae536cdf4d0fbdc14bdcaadfbb684da70e3d7a8d57560e513ff95cb0`.

Las pruebas Vitest de UI no pudieron completar en este sandbox: Vitest abortó antes de ejecutar casos por `EPERM` al renombrar su cache temporal. Esto no se convirtió en fallo de producto, pero sí reduce la confianza independiente.

## Resultado resumido

Los gates de importación y adapter tienen evidencia técnica sólida pero no certifican ejecución remota. Los gates frontend 2 y 3 están contradichos por superficies y rutas todavía visibles. G0 tiene un instrumento de hash correcto, pero su veredicto `READY` sobredeclara un precheck que marca seis blockers reales y no es autoritativo.

Ver `00_EXECUTIVE_SCORECARD.md` para el dictamen por gate y los archivos individuales para la cadena de evidencia.

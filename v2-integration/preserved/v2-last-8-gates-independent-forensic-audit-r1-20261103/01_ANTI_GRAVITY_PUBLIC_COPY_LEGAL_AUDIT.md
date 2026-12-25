# Gate 1 — Anti Gravity public copy/legal

## Dictamen

`DECLARED_VERDICT = PUBLIC_COPY_LEGAL_RECON_READY`

`ACTUAL_VERDICT = PARTIAL_EVIDENCE`

El agente hizo un inventario útil y produjo un candidate diff coherente, pero la reconciliación no está aplicada al árbol canónico. El source inspeccionado aún contiene los claims reportados. `SOURCE_CHANGED=NO` es cierto; no prueba que el lanzamiento esté reconciliado.

## Claims reforzados

| Claim | SOURCE_FILE | VISIBLE_TO_USER | CURRENT_COPY | CAPABILITY_STATUS | AGENT_CLASSIFICATION | CODEX_VERDICT |
|---|---|---|---|---|---|---|
| Salas + chat privado | `src/routes/index.tsx:84` | Sí, landing | `Salas en vivo, chat privado y personas reales.` | Principal disponible; privateChat false; plural de salas no certificado | Rewrite/V2.1 | Confirmado; permanece sin aplicar |
| Foto revelable | `src/routes/index.tsx:26` | Sí, landing | `Tú decides a quién mostrarla.` | reveal false; original privado | Rewrite/V2.1 | Confirmado; candidate seguro |
| Salas plurales | `src/routes/index.tsx:19` | Sí, shortcut | `Salas en vivo` | Principal-only | Rewrite | Confirmado |
| Meta-description privada | `src/v2/public-routes.json:8` | Sí, SEO/snippet | `salas en vivo, chat privado...` | privateChat false | Rewrite | Confirmado |
| Login privado/plural | `src/routes/entrar.tsx:6` | Sí, head/SEO | `acceder a las salas, al chat privado...` | privateChat false | Rewrite | Confirmado |
| OPIN en paso regional | `src/v2/preserved-content.ts:41` | Sí, landing SEO | `revisar OPIN para leer publicaciones...` | opin false/post-launch | V2.1 | Confirmado |
| Privacidad privada/global | `src/v2/preserved-content.ts:76` | Sí, SEO | `publicaciones y continuidad privada` | opin/privateChat false | V2.1 | Confirmado |
| Link OPIN | `src/v2/preserved-content.ts:85` | Sí, navegación SEO | enlace `/opin` | opin false | Remove | Confirmado; el diff lo elimina |
| Paso a privado | `src/v2/preserved-content.ts:129` | Sí, Santiago | `decide ... si pasas a privado` | privateChat false | V2.1 | Confirmado |
| Usa el privado | `src/v2/preserved-content.ts:170` | Sí, Santiago | `usa el privado` | privateChat false | V2.1 | Confirmado |
| OPIN como fallback | `src/v2/preserved-content.ts:175,189` | Sí, Santiago | `revisar OPIN` | opin false | V2.1 | Confirmado |
| OPIN en +30/FAQ | `src/v2/preserved-content.ts:240,267` | Sí, SEO | `Chat, OPIN...` / `continuar hacia OPIN` | opin false | V2.1 | Confirmado |
| OPIN internacional | `src/v2/preserved-content.ts:293,301,413,448` | Sí, regional | menciones OPIN | opin false | V2.1 | Confirmado |
| Premium | `src/v2/preserved-content.ts:480` | Sí, FAQ | `funciones Premium, si están habilitadas` | premium false | Remove/V2.1 | Confirmado |
| Salas públicas plural | `src/v2/preserved-content.ts:488` | Sí, FAQ | `salas públicas` | Principal-only | Rewrite | Confirmado |

## Evidencia positiva

- `/legal/terminos`, `/legal/privacidad`, `/legal/normas` y `/legal/seguridad` no inventan versiones vigentes.
- Copy de foto en onboarding dice que el original es privado y no se muestra a terceros en esta versión.
- No se encontraron claims absolutos de invulnerabilidad/captura imposible.
- `PUBLIC_COPY_CANDIDATE.diff` sólo toca copy y elimina el link OPIN; no contiene SQL ni cambios de backend.

## Problemas restantes

1. El candidate diff no cambia el source; todos los 15 claims siguen siendo visibles o indexables.
2. La KB del asistente conserva respuestas históricas sobre OPIN, solicitudes y reveal. Aunque el backend del asistente falle cerrado, la fuente sigue siendo una superficie de gobernanza pendiente.
3. El gate no prueba render browser/SEO después de aplicar el candidate diff.

## Recomendación

Owner/Anti Gravity debe cerrar un gate posterior que aplique o rechace explícitamente el diff, vuelva a escanear todos los targets y pruebe la salida SEO. No publicar este paquete como `READY` de copy aplicado.

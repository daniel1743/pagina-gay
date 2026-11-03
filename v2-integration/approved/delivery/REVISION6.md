# Revisión 6 — landing Magic Patterns + Visual Review Harness

Baseline: `chactivo-v2-presentation-5-20261022.zip` (SHA-256 b677869894fcd31007af885e36669ef1cbe27031f4f9c9ef29c42bd9536227d4). SIG: **NO otorgado**.

## Archivos modificados (motivo)
- `src/routes/index.tsx` — landing recompuesto según la captura Magic (cabecera con tema/Iniciar sesión/Crear cuenta rosa, titular, accesos con candado, asistente blanco dominante, aviso +18, "Crear cuenta es gratis", footer discreto) y modo conversación limpio tras la primera pregunta.
- `src/components/v2/Assistant.tsx` — mismo componente y misma lógica (borrador, Enter/botón, carga, error/no disponible, reintento, borrador preservado, temas, adapter de propuesta). Añade identidad BrandFire (sin Sparkles), indicador de tres puntos con reduced-motion, transcript con burbujas, límite suave configurable (4) con CTAs Crear cuenta / Iniciar sesión.
- `src/test/revision4.test.tsx` — texto del CTA del landing actualizado a "Crear cuenta es gratis".
- `vite.config.ts` — registra el plugin dev-only del harness.
- `README.md`, `AGENTS.md`, `roadmap.md` — instrucciones y regla del harness.

## Archivos añadidos
- `scripts/review-harness-plugin.ts`, `src/review/{index.html,main.tsx,ReviewApp.tsx,screens.ts,fixtures.ts,importmap.ts}`, `src/review/shims/{contracts-runtime,capabilities,assistant,album,essences}.ts`
- `src/test/revision6.test.tsx`; `delivery/REVISION6.md`, `delivery/SOURCE_DIFF_REV6.json`, `delivery/FROZEN_FILES_REV6.sha256`, `delivery/evidence/rev6/*`, `delivery/evidence/{tests,typecheck,build}-rev6.txt`.

## Resultados
- Pruebas: 18 archivos, 165 aprobadas, sin advertencias (`tests-rev6.txt`).
- Typecheck: sin errores (`typecheck-rev6.txt`). Build: OK; la salida no contiene el harness.
- Contratos: 5/5 byte-idénticos (`CONTRACTS.sha256`).

## Notas de fidelidad
- El acceso "Intenciones" de la captura no existe en el producto; se usa "Esencias" (ventana real). Daniel puede indicar si prefiere otra.
- "Cookies" / "Preferencias de cookies" de la captura no tienen página legal en el proyecto; no se añadieron enlaces muertos.
- En producción el asistente sigue fallando cerrado ("estará disponible muy pronto"); las respuestas de la evidencia vienen del modo revisión.

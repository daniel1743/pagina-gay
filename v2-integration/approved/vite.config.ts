// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";
import { reviewHarnessBridgePlugin, reviewHarnessPlugin } from "./scripts/review-harness-plugin";
import { environmentBuildDecision, RUNTIME_ENVIRONMENT_MANIFEST_VERSION } from "./src/shared/runtime-environment";

const ALLOWED_TARGET_MESSAGE =
  "sólo admite 'production'/'PRODUCTION' o 'qa'; la ausencia equivale a production.";

/**
 * Capa de build del manifiesto de entorno (`runtime-environment-v1`): un build
 * de modo `production` no puede nacer con `RUNTIME_TARGET=qa` — falla en vez de
 * emitir un artefacto que apunta al proyecto equivocado — y un valor
 * desconocido no cae a Production en silencio. Sin la variable, Production.
 *
 * Se vigilan las DOS mitades: la del servidor (`RUNTIME_TARGET`) y la que se
 * incrusta en el cliente (`VITE_RUNTIME_TARGET`, que es la que lee el adaptador
 * de sesión). Un build con el servidor en QA y el cliente en Production sería
 * el peor artefacto posible: el navegador autenticaría contra un proyecto y el
 * servidor firmaría contra otro. Por eso, si ambas están definidas y no
 * coinciden, el build falla.
 */
function runtimeEnvironmentGuard(): Plugin {
  return {
    name: "chactivo:runtime-environment-guard",
    apply: "build",
    configResolved(config) {
      const sources = [
        { name: "RUNTIME_TARGET", value: process.env.RUNTIME_TARGET },
        { name: "VITE_RUNTIME_TARGET", value: process.env.VITE_RUNTIME_TARGET },
      ] as const;
      let target: string | null = null;
      for (const source of sources) {
        const decision = environmentBuildDecision({ mode: config.mode, target: source.value });
        if (!decision.ok) {
          throw new Error(
            `${RUNTIME_ENVIRONMENT_MANIFEST_VERSION}: ${decision.reason}. ` +
              (decision.reason === "qa_in_production_build"
                ? `Un build de producción no puede apuntar al QA (${source.name}).`
                : `${source.name} ${ALLOWED_TARGET_MESSAGE}`),
          );
        }
        if (target !== null && target !== decision.target) {
          throw new Error(
            `${RUNTIME_ENVIRONMENT_MANIFEST_VERSION}: entorno incoherente. ` +
              `RUNTIME_TARGET=${String(process.env.RUNTIME_TARGET)} y VITE_RUNTIME_TARGET=${String(process.env.VITE_RUNTIME_TARGET)} ` +
              "tienen que resolver al mismo entorno: el servidor y el navegador no pueden hablar con proyectos distintos.",
          );
        }
        target = decision.target;
      }
      console.log(
        `[runtime] ${RUNTIME_ENVIRONMENT_MANIFEST_VERSION} build env=${target ?? "production"} ` +
          `client=${process.env.VITE_RUNTIME_TARGET ?? "production"} mode=${config.mode}`,
      );
    },
  };
}

export default defineConfig({
  nitro: { preset: "vercel" },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  // Dev-only Visual Review Harness at /__review (apply: 'serve'): never in the production build.
  // The bridge resolves to review components in serve and to null stubs in build.
  vite: { plugins: [reviewHarnessPlugin(), reviewHarnessBridgePlugin(), runtimeEnvironmentGuard()] },
});

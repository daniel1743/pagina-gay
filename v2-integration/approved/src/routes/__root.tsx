import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { MotionConfig } from 'framer-motion';
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppProvider } from "../v2/runtime";
import { BrandFire } from "../components/v2/brand/BrandFire";
import { LocalVisualQaBadge } from "../components/v2/LocalVisualQaBadge";

function NotFoundComponent() {
  // A11Y-04: la página de «no encontrada» es una vista completa, así que necesita
  // el landmark principal como cualquier otra, y no debe indexarse: un 404 no es
  // contenido. React 19 iza el `meta` a `<head>`; no se rediseña nada.
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <meta name="robots" content="noindex, nofollow" />
      <div className="max-w-md text-center">
        <BrandFire size={44} className="mx-auto" />
        <h1 className="mt-4 text-5xl font-extrabold tracking-tight text-fg">404</h1>
        <h2 className="mt-2 text-xl font-bold text-fg">Página no encontrada</h2>
        <p className="mt-2 text-sm text-fg-muted">La página que buscas no existe o cambió de lugar.</p>
        <div className="mt-6">
          <Link to="/" className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-strong">
            Ir al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-bold tracking-tight text-fg">Esta página no cargó</h1>
        <p className="mt-2 text-sm text-fg-muted">Algo salió mal. Puedes reintentar o volver al inicio.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-strong"
          >
            Reintentar
          </button>
          <a href="/" className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-fg hover:bg-surface-muted">
            Ir al inicio
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Chactivo" },
      { name: "description", content: "Chactivo: conecta, conversa y comparte con personas reales." },
      { property: "og:site_name", content: "Chactivo" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#1560EF" },
    ],
    links: [
      // Inter se sirve desde `public/fonts/` con `@font-face` en `styles.css`; aquí
      // no queda ninguna hoja ni `preconnect` externo.
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon-chactivo.svg" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <MotionConfig reducedMotion="user">
        <Outlet />
        <Toaster position="top-center" richColors />
        {/* Dev-only: renders nothing unless LOCAL VISUAL QA is on. */}
        <LocalVisualQaBadge />
        </MotionConfig>
      </AppProvider>
    </QueryClientProvider>
  );
}

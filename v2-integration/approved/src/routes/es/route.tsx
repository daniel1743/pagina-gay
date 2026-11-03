import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de la entrada regional /es: las rutas hijas declaran su propio head. */
export const Route = createFileRoute('/es')({ component: Outlet });

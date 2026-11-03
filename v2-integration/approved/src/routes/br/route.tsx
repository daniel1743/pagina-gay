import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de la entrada regional /br: las rutas hijas declaran su propio head. */
export const Route = createFileRoute('/br')({ component: Outlet });

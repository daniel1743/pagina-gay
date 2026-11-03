import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de la entrada regional /mx: las rutas hijas declaran su propio head. */
export const Route = createFileRoute('/mx')({ component: Outlet });

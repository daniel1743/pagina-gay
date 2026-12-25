import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de la entrada regional /ar: las rutas hijas declaran su propio head. */
export const Route = createFileRoute('/ar')({ component: Outlet });

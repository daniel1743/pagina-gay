import { createFileRoute, Outlet, useMatches } from '@tanstack/react-router';
import { AppShell } from '@/components/v2/layout/AppShell';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { InformationalSupportLayout } from '@/components/v2/layout/InformationalSupportLayout';
import { useApp } from '@/v2/runtime';
import type { AuthSession } from '@/contracts/models';

/**
 * D-SUP-01 — el soporte informacional tiene que ser accesible aunque la persona
 * todavía no haya completado onboarding/elegibilidad. Hasta hoy `_app` envolvía
 * TODO en `EligibilityGate`, así que quien quedaba atrapado en la incorporación
 * no podía ni abrir la única pantalla de ayuda existente.
 *
 * El bypass es lo más estrecho que resuelve el requisito:
 *
 *   1. **Una sola ruta.** `/soporte` (el índice informativo). No es un prefijo:
 *      `/soporte/nuevo` y `/soporte/$ticketId` siguen cerrados, porque las rutas
 *      de ticket no deben abrirse a medias ni siquiera visualmente.
 *   2. **Una sola sesión.** `bootstrap`: hay cuenta, falta la incorporación. Sin
 *      sesión (`signed_out`, `anonymous_denied`) no hay bypass: el canal para
 *      quien no puede iniciar sesión es S-01, que sigue pendiente de decisión del
 *      owner y no se resuelve en esta pantalla.
 *   3. **Un solo marco.** Se renderiza `InformationalSupportLayout`, no
 *      `AppShell`: la persona ve la ayuda y puede volver a su incorporación, pero
 *      no aparece la nav de Ahora/Chat/Personas/Perfil ni el menú de cuenta, así
 *      que `/soporte` no puede convertirse en puerta al árbol protegido.
 *
 * Nada de esto autoriza una operación: el gate sigue siendo presentación y cada
 * adaptador certificado debe autorizar por su cuenta.
 */
export const INFORMATIONAL_SUPPORT_ROUTE_ID = '/_app/soporte/';

export function allowsInformationalSupport(
  status: AuthSession['status'] | undefined,
  routeId: string | undefined,
): boolean {
  return status === 'bootstrap' && routeId === INFORMATIONAL_SUPPORT_ROUTE_ID;
}

function AppLayout() {
  const { session } = useApp();
  const matches = useMatches();
  const leafRouteId = matches[matches.length - 1]?.routeId;

  if (allowsInformationalSupport(session.data?.status, leafRouteId)) {
    return (
      <InformationalSupportLayout>
        <Outlet />
      </InformationalSupportLayout>
    );
  }

  return (
    <EligibilityGate>
      <AppShell />
    </EligibilityGate>
  );
}

export const Route = createFileRoute('/_app')({ component: AppLayout });

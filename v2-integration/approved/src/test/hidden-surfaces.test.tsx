import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import type { AssistantPorts } from '@/proposals/assistant';
import { failure } from '@/contracts/runtime';
import { AppProvider } from '@/v2/runtime';
import { Assistant } from '@/components/v2/Assistant';
import { Route as OpinFeed } from '@/routes/_app/opin/index';
import { Route as OpinNew } from '@/routes/_app/opin/new';
import { Route as OpinDetail } from '@/routes/_app/opin/$opinId';
import { Route as EssencesFeed } from '@/routes/_app/esencias/index';
import { Route as EssenceDetail } from '@/routes/_app/esencias/$essenceId';
import { Route as SupportHome } from '@/routes/_app/soporte/index';
import { Route as SupportNew } from '@/routes/_app/soporte/nuevo';
import { Route as SupportThread } from '@/routes/_app/soporte/$ticketId';
import { Route as PrivateChatInbox } from '@/routes/_app/chat/privados/index';
import { Route as PrivateChatThread } from '@/routes/_app/chat/privados/$threadId';
import { Route as RequestsInbox } from '@/routes/_app/chat/solicitudes';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => options,
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

const ROOT = join(__dirname, '..', '..');
afterEach(async () => { cleanup(); });

type RouteOptions = { component: React.ComponentType };
const componentOf = (route: unknown) => (route as RouteOptions).component;

const HIDDEN = [
  { name: 'opin', route: OpinFeed, title: 'OPIN todavía no está abierto.', exits: ['/chat/salas', '/'] },
  { name: 'opin/new', route: OpinNew, title: 'OPIN todavía no está abierto.', exits: ['/chat/salas', '/'] },
  { name: 'opin/$opinId', route: OpinDetail, title: 'OPIN todavía no está abierto.', exits: ['/chat/salas', '/'] },
  { name: 'esencias', route: EssencesFeed, title: 'Esencias todavía no está abierta.', exits: ['/personas', '/'] },
  { name: 'esencias/$essenceId', route: EssenceDetail, title: 'Esencias todavía no está abierta.', exits: ['/personas', '/'] },
  { name: 'soporte', route: SupportHome, title: 'El envío de mensajes de soporte todavía no está habilitado.', exits: ['/legal/normas', '/faq'] },
  { name: 'soporte/nuevo', route: SupportNew, title: 'El envío de mensajes de soporte todavía no está habilitado.', exits: ['/legal/normas', '/faq'] },
  { name: 'soporte/$ticketId', route: SupportThread, title: 'El envío de mensajes de soporte todavía no está habilitado.', exits: ['/legal/normas', '/faq'] },
  { name: 'chat/privados', route: PrivateChatInbox, title: 'El chat privado todavía no está disponible.', exits: ['/chat/salas', '/'] },
  { name: 'chat/privados/$threadId', route: PrivateChatThread, title: 'El chat privado todavía no está disponible.', exits: ['/chat/salas', '/'] },
  { name: 'chat/solicitudes', route: RequestsInbox, title: 'Las solicitudes de chat todavía no están disponibles.', exits: ['/chat/salas', '/'] },
] as const;

describe('T-A-12 — superficies ocultas honestas', () => {
  it.each(HIDDEN)('$name explica su estado y no deja nada enviable', async ({ route, title, exits }) => {
    const Page = componentOf(route);
    const view = await renderSettled(<AppProvider><Page /></AppProvider>);

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(title);
    // Nada que enviar: ni formulario, ni campos, ni botón de envío.
    expect(view.container.querySelector('form')).toBeNull();
    expect(view.container.querySelector('textarea')).toBeNull();
    expect(view.container.querySelector('input')).toBeNull();
    // Las dos salidas son navegación real, no handlers vacíos.
    const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const href of exits) expect(hrefs).toContain(href);
  });

  /**
   * Una salida honesta no puede fingir que lleva a un texto publicado. Las
   * preguntas frecuentes publican contenido real; `/legal/normas` es la
   * autoridad única de las normas y dice que la versión definitiva está en
   * preparación. `/legal/seguridad` sigue sin texto y `/normas-comunidad` ya no
   * es una superficie: hace 301 a la canónica.
   */
  it('las salidas de soporte apuntan a rutas canónicas y no a la legada', async () => {
    const { preservedLandings } = await import('@/v2/preserved-content');
    expect(preservedLandings['/faq']?.faqs?.items.length ?? 0).toBeGreaterThan(0);
    expect((preservedLandings as Record<string, unknown>)['/normas-comunidad']).toBeUndefined();

    const Page = componentOf(SupportHome);
    const view = await renderSettled(<AppProvider><Page /></AppProvider>);
    const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).not.toContain('/legal/seguridad');
    expect(hrefs).not.toContain('/normas-comunidad');
    expect(hrefs).toContain('/legal/normas');
  });

  it('la nav conserva la posición de OPIN y mantiene Esencias fuera de la navegación', () => {
    const shell = readFileSync(join(ROOT, 'src/components/v2/layout/AppShell.tsx'), 'utf8');
    // OPIN tiene posición canónica en la barra (deshabilitada en producción,
    // habilitada en revisión). Esencias no es una entrada de navegación.
    expect(shell).toMatch(/to: '\/opin'/);
    expect(shell).not.toMatch(/['"]\/esencias['"]/);
    for (const label of ['Ahora', 'OPIN', 'Chat', 'Personas', 'Perfil']) expect(shell).toContain(label);
  });

  it('el landing no anuncia OPIN ni Esencias ni «intereses afines»', async () => {
    const { LandingShell } = await import('@/routes/index');
    const view = await renderSettled(<AppProvider><LandingShell conversation={false}><p>tarjeta</p></LandingShell></AppProvider>);
    expect(view.container.textContent).not.toMatch(/OPIN|Esencias|intereses afines/);
    expect(view.container.textContent).toMatch(/Sólo para mayores de 18 años\./);
    expect(view.container.textContent).toMatch(/Chactivo es nuevo\./);
  });

  it('el asistente no ofrece temas de superficies ocultas', async () => {
    const adapter: AssistantPorts = { ask: async () => failure('BACKEND_NOT_READY') };
    await renderSettled(<AppProvider><Assistant adapter={adapter} /></AppProvider>);
    expect(screen.getByRole('button', { name: '¿Qué es Personas?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '¿Qué es OPIN?' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '¿Qué es Esencias?' })).not.toBeInTheDocument();
  });
});

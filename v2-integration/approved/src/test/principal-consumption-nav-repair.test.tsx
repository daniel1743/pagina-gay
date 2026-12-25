import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { ChatTabs } from '@/components/v2/ChatParts';
import { ChatShell } from '@/components/v2/ChatShell';
import { Route as PrivateChatInboxRoute } from '@/routes/_app/chat/privados/index';
import { Route as PrivateChatThreadRoute } from '@/routes/_app/chat/privados/$threadId';
import { Route as RequestsRoute } from '@/routes/_app/chat/solicitudes';
import type { OnboardingState, OwnProfileVM, ProductRules, Result } from '@/contracts/models';

// Import CIAN's verifier checks
// @ts-expect-error - CIAN verifier is an ESM mjs tool in preserved directory
import { runAllChecks, checkReactionsFailSoft, checkPaginationAvailable, checkReplyWriteContract, checkReplyReadContract } from '../../../preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs';

const state = vi.hoisted(() => ({
  pathname: '/chat/salas',
}));

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => Object.assign(options || {}, {
    useParams: () => ({ threadId: 'principal' }),
  }),
  Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
    <a href={to || href || '#'} {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: state.pathname }),
}));

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
});

type RouteOptions = { component: React.ComponentType };
const componentOf = (route: unknown) => (route as RouteOptions).component;

const sampleRules: ProductRules = {
  revision: 'r1',
  opinBody: { min: 1, max: 240 },
  commentBody: { min: 1, max: 120 },
  requestMessageMax: 200,
  pageLimitMax: 20,
  reactions: [],
  reportCategories: ['spam'],
  rates: {},
};

const sampleOnboarding: OnboardingState = {
  stage: 'complete',
  requirements: [],
  photoOperationId: null,
  photoVersion: 'v1',
  canRetry: false,
  canComplete: true,
  error: null,
};

const sampleProfile: OwnProfileVM = {
  id: 'usuario-propio',
  displayName: 'Mi Nombre',
  city: 'Santiago',
  bio: 'Bio propia',
  presence: 'online',
  photo: { kind: 'none', alt: 'Avatar', photoVersion: null },
  canOpenProfile: true,
  canRequestPrivateChat: false,
  canStartPrivateChat: false,
  canEdit: true,
  canReport: false,
  canBlock: false,
  onboarding: sampleOnboarding,
};

describe('V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1', () => {
  describe('A. Navegación V2.1 en Principal', () => {
    it('ChatTabs monta únicamente la pestaña Salas; Privados y Solicitudes están ausentes', () => {
      state.pathname = '/chat/salas';
      render(<ChatTabs />);

      const nav = screen.getByRole('navigation', { name: 'Secciones de chat' });
      expect(nav).toBeInTheDocument();

      const salasLink = screen.getByRole('link', { name: 'Salas' });
      expect(salasLink).toHaveAttribute('href', '/chat/salas');

      expect(screen.queryByRole('link', { name: 'Privados' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Solicitudes' })).toBeNull();

      const links = nav.querySelectorAll('a');
      expect(links.length).toBe(1);
    });

    it('ChatShell en MVP no monta badges de privados ni solicitudes (sin polling de privateChat.list ni requests.list)', async () => {
      const invokedOps: string[] = [];
      vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
        invokedOps.push(op);
        if (op === 'app.getRules') return { ok: true, data: sampleRules } as Result<unknown>;
        if (op === 'profile.getOwn') return { ok: true, data: sampleProfile } as Result<unknown>;
        if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding } as Result<unknown>;
        if (op === 'rooms.list') return { ok: true, data: { items: [], nextCursor: null } } as Result<unknown>;
        if (op === 'rooms.listMessages') return { ok: true, data: { items: [], nextCursor: null } } as Result<unknown>;
        return { ok: true, data: null } as Result<unknown>;
      }) as never);

      state.pathname = '/chat/salas';
      render(
        <AppProvider>
          <ChatShell section="salas">
            <div>Contenido sala</div>
          </ChatShell>
        </AppProvider>,
      );

      // Principal nav must contain only Salas
      const nav = screen.getByRole('navigation', { name: 'Secciones de chat' });
      expect(within(nav).getByRole('link', { name: 'Salas' })).toBeInTheDocument();
      expect(within(nav).queryByRole('link', { name: 'Privados' })).toBeNull();
      expect(within(nav).queryByRole('link', { name: 'Solicitudes' })).toBeNull();

      // Ensure privateChat.list and requests.list are NOT invoked
      expect(invokedOps).not.toContain('privateChat.list');
      expect(invokedOps).not.toContain('requests.list');
    });

    it('Rutas profundas /chat/privados/* y /chat/solicitudes permanecen fail-closed via HiddenSurface', () => {
      vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules } as Result<unknown>;
        if (op === 'profile.getOwn') return { ok: true, data: sampleProfile } as Result<unknown>;
        if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding } as Result<unknown>;
        return { ok: true, data: null } as Result<unknown>;
      }) as never);

      // /chat/privados index
      const PrivateInboxComponent = componentOf(PrivateChatInboxRoute);
      const { unmount: u1 } = render(
        <AppProvider>
          <PrivateInboxComponent />
        </AppProvider>,
      );
      expect(screen.getByText('El chat privado todavía no está disponible.')).toBeInTheDocument();
      u1();

      // /chat/privados/$threadId
      const PrivateThreadComponent = componentOf(PrivateChatThreadRoute);
      const { unmount: u2 } = render(
        <AppProvider>
          <PrivateThreadComponent />
        </AppProvider>,
      );
      expect(screen.getByText('El chat privado todavía no está disponible.')).toBeInTheDocument();
      u2();

      // /chat/solicitudes
      const RequestsComponent = componentOf(RequestsRoute);
      const { unmount: u3 } = render(
        <AppProvider>
          <RequestsComponent />
        </AppProvider>,
      );
      expect(screen.getByText('Las solicitudes de chat todavía no están disponibles.')).toBeInTheDocument();
      u3();
    });
  });

  describe('B. Consumo Principal (4 Named Gaps Certificados por CIAN)', () => {
    it('GAP-01: Reactions fail-soft preserva mensajes base cuando message_reactions no existe', async () => {
      const report = await runAllChecks();
      const check = report.checks.REACTIONS_FAIL_SOFT;

      expect(check.status).toBe('PASS');
      expect(check.code).toBe('BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE');
      expect(check.evidence.base_messages_render).toBe(true);
      expect(check.evidence.delivered_messages).toBe(100);
      expect(check.evidence.all_reactions_default).toBe(true);
      expect(check.evidence.hydration_has_try_catch).toBe(true);
      expect(check.evidence.hydration_has_unguarded_throw).toBe(false);
    });

    it('GAP-02: Paginación de historial permite recorrer los 500 mensajes sintéticos sin duplicados ni faltantes', async () => {
      const report = await runAllChecks();
      const check = report.checks.PAGINATION_AVAILABLE;

      expect(check.status).toBe('PASS');
      expect(check.code).toBe('PAGINATION_REACHES_FULL_CORPUS');
      expect(check.evidence.expected_rows).toBe(500);
      expect(check.evidence.reachable_rows).toBe(500);
      expect(check.evidence.unique_rows).toBe(500);
      expect(check.evidence.duplicates).toBe(0);
      expect(check.evidence.missing).toBe(0);
      expect(check.evidence.coverage_percent).toBe(100);
      expect(check.evidence.cursor_loop).toBe(false);
      expect(check.evidence.hard_cap_100).toBe(false);
    });

    it('GAP-03: Contrato de escritura de respuestas usa reply_to_id y omite columna legacy reply_to', async () => {
      const report = await runAllChecks();
      const check = report.checks.REPLY_WRITE_CONTRACT;

      expect(check.status).toBe('PASS');
      expect(check.code).toBe('WRITE_CONTRACT_USES_REPLY_TO_ID');
      expect(check.evidence.validate_reply_to_id).toBe(true);
      expect(check.evidence.validate_reply_to).toBe(false);
      expect(check.evidence.insert_reply_to_id).toBe(true);
      expect(check.evidence.insert_reply_to).toBe(false);
      expect(check.evidence.reply_to_id_matches_target).toBe(true);
    });

    it('GAP-04: Contrato de lectura normaliza reply_to_id y resuelve contenido de 33/33 respuestas históricas', async () => {
      const report = await runAllChecks();
      const check = report.checks.REPLY_READ_CONTRACT;

      expect(check.status).toBe('PASS');
      expect(check.code).toBe('HISTORICAL_REPLIES_RENDERABLE_33_33');
      expect(check.evidence.renderable).toBe('33/33');
      expect(check.evidence.resolved_targets).toBe(33);
      expect(check.evidence.unresolved_targets).toBe(0);
      expect(check.evidence.mapper_reads_reply_to_id).toBe(true);
      expect(check.evidence.ui_quote_renderer).toBe(true);
    });

    it('CIAN verifier reporta 4/4 gaps cubiertos y pasados con veredicto READY', async () => {
      const report = await runAllChecks();
      expect(report.gaps_covered).toBe('4/4');
      expect(report.checks_passed).toBe(4);
      expect(report.checks_failed).toBe(0);
      expect(report.final_verdict).toBe('PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER_READY');
    });
  });
});

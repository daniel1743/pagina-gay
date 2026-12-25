import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { Route as PersonasRoute } from '@/routes/_app/personas';
import { Route as AhoraRoute } from '@/routes/_app/ahora';
import { Route as PerfilRoute } from '@/routes/_app/perfil';
import { Route as PrivateChatInboxRoute } from '@/routes/_app/chat/privados/index';
import { Route as PrivateChatThreadRoute } from '@/routes/_app/chat/privados/$threadId';
import { Route as RequestsRoute } from '@/routes/_app/chat/solicitudes';
import { Route as PublicProfileRoute } from '@/routes/_app/u/$personId';
import type { OnboardingState, OwnProfileVM, PersonVM, ProductRules, ProfileVM, Result, RoomVM } from '@/contracts/models';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => Object.assign(options || {}, {
    useParams: () => ({ personId: 'persona-1', threadId: 'thread-1' }),
  }),
  Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
    <a href={to || href || '#'} {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/personas' }),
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

const samplePerson: PersonVM = {
  id: 'persona-1',
  displayName: 'Martín',
  city: 'Santiago',
  bio: 'Hola, soy Martín.',
  presence: 'online',
  canStartPrivateChat: true,
  canRequestPrivateChat: true,
  canOpenProfile: true,
  canBlock: true,
  canReport: true,
  photo: {
    kind: 'blurred',
    alt: 'Foto de Martín',
    presentationHandle: 'blur-1',
    photoVersion: 'v1',
    canRequestReveal: true,
    revealState: 'pending',
    canOpenOriginal: false,
  },
};

const sampleProfile: ProfileVM = { ...samplePerson };

const sampleOnboarding: OnboardingState = {
  stage: 'complete',
  requirements: [],
  photoOperationId: null,
  photoVersion: 'v1',
  canRetry: false,
  canComplete: true,
  error: null,
};

const sampleOwnProfile: OwnProfileVM = {
  ...samplePerson,
  canEdit: true,
  onboarding: sampleOnboarding,
};

const sampleRoom: RoomVM = {
  id: 'sala-principal',
  title: 'Sala Principal',
  description: 'Conversación general abierta',
  canRead: true,
  canSend: true,
};

describe('V2.1 Entrypoint Isolation Regression Certification', () => {
  describe('1. /personas - Aislamiento de PrivateChat y Requests', () => {
    it('no contiene botones de Solicitar chat, Chat no disponible ni Abrir chat', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'people.list') {
          return { ok: true, data: { items: [samplePerson], nextCursor: null } };
        }
        if (op === 'photo.readBlurred') {
          return { ok: true, data: new Blob(['fake-img'], { type: 'image/jpeg' }) };
        }
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const Personas = componentOf(PersonasRoute);
      const view = await renderSettled(<AppProvider><Personas /></AppProvider>);

      expect(screen.queryByText('Solicitar chat')).toBeNull();
      expect(screen.queryByText('Chat no disponible')).toBeNull();
      expect(screen.queryByText('Abrir chat')).toBeNull();
      expect(screen.queryByText('Interés mutuo')).toBeNull();
      expect(screen.queryByText('Favoritos')).toBeNull();
      expect(screen.queryByText('Siguiendo')).toBeNull();
      expect(screen.queryByText('Revelado pendiente')).toBeNull();

      expect(screen.getByRole('heading', { name: 'Personas' })).toBeInTheDocument();
      expect(screen.getByText('Martín')).toBeInTheDocument();
      expect(view.container.querySelector('input[type="search"]')).toBeInTheDocument();
    });
  });

  describe('2. /ahora - Aislamiento de superficies diferidas', () => {
    it('no expone Continuar donde ibas ni enlaces a chat privado o solicitudes', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'ahora.getSummary') {
          return {
            ok: true,
            data: {
              opin: { status: 'empty', data: null, error: null, scopeRevision: 'r1' },
              rooms: { status: 'populated', data: { items: [sampleRoom], nextCursor: null }, error: null, scopeRevision: 'r1' },
              people: { status: 'populated', data: { items: [samplePerson], nextCursor: null }, error: null, scopeRevision: 'r1' },
              unreadNotifications: { status: 'empty', data: 0, error: null, scopeRevision: 'r1' },
            },
          };
        }
        if (op === 'profile.getOwn') {
          return {
            ok: true,
            data: sampleOwnProfile,
          };
        }
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const Ahora = componentOf(AhoraRoute);
      const view = await renderSettled(<AppProvider><Ahora /></AppProvider>);

      expect(screen.queryByText('Continuar donde ibas')).toBeNull();
      expect(screen.queryByText('Ver chat')).toBeNull();
      expect(screen.queryByText(/conversaciones esperándote/)).toBeNull();

      const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).not.toContain('/chat/privados');
      expect(hrefs).not.toContain('/chat/solicitudes');

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hola, Martín');
      expect(screen.getByText('Lo que está pasando en Chactivo en este momento.')).toBeInTheDocument();
      expect(screen.getByText('Sala Principal')).toBeInTheDocument();
    });
  });

  describe('3. /perfil - Eliminación de control de foto adicional y preservación de foto obligatoria', () => {
    it('no contiene Agregar foto ni Fotos adicionales aún no disponibles', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'profile.getOwn') {
          return {
            ok: true,
            data: sampleOwnProfile,
          };
        }
        if (op === 'onboarding.getState') {
          return { ok: true, data: sampleOnboarding };
        }
        if (op === 'photo.readBlurred') {
          return { ok: true, data: new Blob(['fake-img'], { type: 'image/jpeg' }) };
        }
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const Perfil = componentOf(PerfilRoute);
      await renderSettled(<AppProvider><Perfil /></AppProvider>);

      expect(screen.queryByText('Agregar foto')).toBeNull();
      expect(screen.queryByText('Fotos adicionales aún no disponibles')).toBeNull();

      expect(screen.getByText('Principal')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Opciones de la foto' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Ajustes' })).toBeInTheDocument();
    });
  });

  describe('4. Deep links a rutas diferidas V2.1 fail-closed', () => {
    it('/chat/privados renderiza HiddenSurface con salidas seguras', async () => {
      const Page = componentOf(PrivateChatInboxRoute);
      const view = await renderSettled(<AppProvider><Page /></AppProvider>);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('El chat privado todavía no está disponible.');
      expect(view.container.querySelector('input')).toBeNull();
      expect(view.container.querySelector('textarea')).toBeNull();
      expect(view.container.querySelector('form')).toBeNull();

      const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('/chat/salas');
      expect(hrefs).toContain('/');
    });

    it('/chat/privados/$threadId renderiza HiddenSurface con salidas seguras', async () => {
      const Page = componentOf(PrivateChatThreadRoute);
      const view = await renderSettled(<AppProvider><Page /></AppProvider>);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('El chat privado todavía no está disponible.');
      expect(view.container.querySelector('input')).toBeNull();
      expect(view.container.querySelector('textarea')).toBeNull();
      expect(view.container.querySelector('form')).toBeNull();

      const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('/chat/salas');
      expect(hrefs).toContain('/');
    });

    it('/chat/solicitudes renderiza HiddenSurface con salidas seguras', async () => {
      const Page = componentOf(RequestsRoute);
      const view = await renderSettled(<AppProvider><Page /></AppProvider>);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Las solicitudes de chat todavía no están disponibles.');
      expect(view.container.querySelector('input')).toBeNull();
      expect(view.container.querySelector('textarea')).toBeNull();
      expect(view.container.querySelector('form')).toBeNull();

      const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).toContain('/chat/salas');
      expect(hrefs).toContain('/');
    });
  });

  describe('5. Preservación de superficies y seguridad V2.0', () => {
    it('/u/$personId renderiza datos de perfil público y acciones de Block/Report', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'profile.get') {
          return { ok: true, data: sampleProfile };
        }
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const PublicProfile = componentOf(PublicProfileRoute);
      const view = await renderSettled(<AppProvider><PublicProfile /></AppProvider>);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Martín');
      expect(screen.getByText('Santiago')).toBeInTheDocument();
      expect(screen.getByText('Hola, soy Martín.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Bloquear' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Denunciar' })).toBeInTheDocument();

      const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(hrefs).not.toContain('/chat/privados');
      expect(hrefs).not.toContain('/chat/solicitudes');
    });
  });
});

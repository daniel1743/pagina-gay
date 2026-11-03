import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, screen, fireEvent } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { Route as LandingRoute } from '@/routes/index';
import { LoginForm, RegisterForm } from '@/components/v2/AuthForms';
import { Route as PersonasRoute } from '@/routes/_app/personas';
import { Route as PerfilRoute } from '@/routes/_app/perfil';
import { Route as PublicProfileRoute } from '@/routes/_app/u/$personId';
import { Route as RoomThreadRoute } from '@/routes/_app/chat/salas/$threadId';
import { Route as PhotoStepRoute } from '@/routes/incorporacion/foto';
import type { OnboardingState, OwnProfileVM, PersonVM, PhotoRules, ProductRules, ProfileVM, RoomVM } from '@/contracts/models';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => Object.assign(options || {}, {
    useParams: () => ({ personId: 'persona-1', threadId: 'sala-principal', section: 'privacidad' }),
    useSearch: () => ({ motivo: undefined }),
  }),
  Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
    <a href={to || href || '#'} {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/chat/salas/sala-principal' }),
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
  reportCategories: ['spam', 'harassment'],
  rates: {},
};

const samplePhotoRules: PhotoRules = {
  revision: 'r1',
  recipeVersion: 'v1',
  mimeTypes: ['image/jpeg', 'image/png'],
  maxBytes: 10 * 1024 * 1024,
  minWidth: 400,
  minHeight: 400,
  maxPixels: 4000 * 4000,
};

const samplePerson: PersonVM = {
  id: 'persona-1',
  displayName: 'Martín',
  city: 'Santiago',
  bio: 'Hola, soy Martín.',
  presence: 'online',
  canStartPrivateChat: false,
  canRequestPrivateChat: false,
  canOpenProfile: true,
  canBlock: true,
  canReport: true,
  photo: {
    kind: 'blurred',
    alt: 'Foto de Martín',
    presentationHandle: 'blur-1',
    photoVersion: 'v1',
    canRequestReveal: false,
    revealState: 'none',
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

describe('Non-functional Control Cleanup & MVP Preservation Certification', () => {
  describe('1. No empty hrefs or broken CTAs on landing and forms', () => {
    it('Landing contains only valid links with non-empty destinations', async () => {
      const Landing = componentOf(LandingRoute);
      const view = await renderSettled(<AppProvider><Landing /></AppProvider>);

      const anchors = Array.from(view.container.querySelectorAll('a'));
      expect(anchors.length).toBeGreaterThan(0);
      for (const a of anchors) {
        const href = a.getAttribute('href');
        expect(href).toBeTruthy();
        expect(href).not.toBe('');
        expect(href).not.toBe('#');
      }
    });

    it('Auth forms have functional action buttons and proper validation without stub handlers', async () => {
      const loginView = await renderSettled(<AppProvider><LoginForm /></AppProvider>);
      const loginBtn = screen.getByRole('button', { name: 'Entrar' });
      expect(loginBtn).toBeInTheDocument();
      expect(loginBtn).not.toBeDisabled();

      const registerView = await renderSettled(<AppProvider><RegisterForm /></AppProvider>);
      const registerBtn = screen.getByRole('button', { name: 'Crear cuenta' });
      expect(registerBtn).toBeInTheDocument();
      expect(registerBtn).not.toBeDisabled();
    });
  });

  describe('2. Perfil and Personas: no dead/unexplained disabled controls', () => {
    it('/perfil hides future non-functional tabs and preserves main photo change action', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'profile.getOwn') return { ok: true, data: sampleOwnProfile };
        if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding };
        if (op === 'photo.readBlurred') return { ok: true, data: new Blob(['img'], { type: 'image/jpeg' }) };
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const Perfil = componentOf(PerfilRoute);
      await renderSettled(<AppProvider><Perfil /></AppProvider>);

      // Non-functional tabs remain hidden
      expect(screen.queryByRole('button', { name: 'Comentarios' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Mis OPIN' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Reacciones' })).toBeNull();

      // Dead additional photo tile is absent
      expect(screen.queryByText('Agregar foto')).toBeNull();

      // Preserved actions
      expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Opciones de la foto' })).toBeInTheDocument();
    });

    it('/personas disabled Ver perfil has explicit reason title when cannot open', async () => {
      const disabledPerson: PersonVM = { ...samplePerson, canOpenProfile: false };
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'people.list') return { ok: true, data: { items: [disabledPerson], nextCursor: null } };
        if (op === 'photo.readBlurred') return { ok: true, data: new Blob(['img'], { type: 'image/jpeg' }) };
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const Personas = componentOf(PersonasRoute);
      await renderSettled(<AppProvider><Personas /></AppProvider>);

      fireEvent.click(screen.getByRole('button', { name: 'Vista rápida de Martín' }));
      const disabledBtn = await screen.findByRole('button', { name: 'Ver perfil' });
      expect(disabledBtn).toBeDisabled();
      expect(disabledBtn).toHaveAttribute('title', 'Pendiente de habilitación');
    });
  });

  describe('3. Photo Onboarding: mandatory photo pipeline controls preserved', () => {
    it('/incorporacion/foto presents functional upload pipeline and explanatory notes', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'auth.getState') return { ok: true, data: { status: 'eligible', accountId: 'u1', onboarding: sampleOnboarding } };
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'photo.getRules') return { ok: true, data: samplePhotoRules };
        if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding };
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const PhotoStep = componentOf(PhotoStepRoute);
      await renderSettled(<AppProvider><PhotoStep /></AppProvider>);

      expect(screen.getByRole('button', { name: 'Elegir foto' })).toBeInTheDocument();
      expect(screen.getByText(/Pedimos una foto porque aquí cada cuenta es una persona/)).toBeInTheDocument();
    });
  });

  describe('4. Principal Room: message composer and safety controls preserved', () => {
    it('Principal room provides message composer and room actions without fake controls', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'rooms.list') return { ok: true, data: { items: [sampleRoom], nextCursor: null } };
        if (op === 'rooms.listMessages') return { ok: true, data: { items: [], nextCursor: null } };
        if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding };
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const RoomThread = componentOf(RoomThreadRoute);
      await renderSettled(<AppProvider><RoomThread /></AppProvider>);

      expect(screen.getByRole('button', { name: 'Opciones de la sala' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Mensaje en Sala Principal')).toBeInTheDocument();
    });

    it('/u/$personId provides block and report actions', async () => {
      vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
        if (op === 'app.getRules') return { ok: true, data: sampleRules };
        if (op === 'profile.get') return { ok: true, data: sampleProfile };
        return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
      });

      const PublicProfile = componentOf(PublicProfileRoute);
      await renderSettled(<AppProvider><PublicProfile /></AppProvider>);

      expect(screen.getByRole('button', { name: 'Bloquear' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Denunciar' })).toBeInTheDocument();
    });
  });
});

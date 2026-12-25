import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { Route as LandingRoute } from '@/routes/index';
import { Route as EntrarRoute } from '@/routes/entrar';
import { preservedLandings } from '@/v2/preserved-content';
import publicRoutesConfig from '@/v2/public-routes.json';
import { Route as PhotoStepRoute } from '@/routes/incorporacion/foto';
import { Route as LegalRoute } from '@/routes/legal/$slug';
import type { OnboardingState, PhotoRules, ProductRules } from '@/contracts/models';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => Object.assign(options || {}, {
    useParams: () => ({ slug: 'terminos' }),
    useSearch: () => ({ motivo: undefined }),
  }),
  Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
    <a href={to || href || '#'} {...props}>{children}</a>
  ),
  useNavigate: () => vi.fn(),
  useLocation: () => ({ pathname: '/' }),
  notFound: () => new Error('Not found'),
}));

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
});

type RouteOptions = { component: React.ComponentType; options?: { head?: () => unknown } };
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

const sampleOnboarding: OnboardingState = {
  stage: 'complete',
  requirements: [],
  photoOperationId: null,
  photoVersion: 'v1',
  canRetry: false,
  canComplete: true,
  error: null,
};

describe('V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1 — Factual Copy Reconciliation', () => {
  it('1. Landing reflects certified MVP reality: Sala principal, imagen original privada, conversación en vivo', async () => {
    const Landing = componentOf(LandingRoute);
    const view = await renderSettled(
      <AppProvider>
        <Landing />
      </AppProvider>
    );

    // No plural "Salas en vivo" shortcut
    expect(view.container.textContent).not.toContain('Salas en vivo');
    expect(view.container.textContent).toContain('Sala principal');

    // No private chat promise in subtitle
    expect(view.container.textContent).not.toContain('chat privado y personas reales');
    expect(view.container.textContent).toContain('Personas reales, desde tu navegador.');

    // No reveal promise in photo detail
    expect(view.container.textContent).not.toContain('Tú decides a quién mostrarla');
    expect(view.container.textContent).toContain('Tu imagen original es privada.');
  });

  it('2. /entrar head metadata does not promise private chat or plural rooms', () => {
    const headFn = (EntrarRoute as unknown as { head: () => { title: string; meta: { name: string; content: string }[] } }).head;
    const head = headFn();
    const desc = head.meta.find((m) => m.name === 'description')?.content;

    expect(desc).toBeDefined();
    expect(desc).not.toContain('chat privado');
    expect(desc).not.toContain('a las salas');
    expect(desc).toContain('acceder a la conversación en vivo y a las personas');
  });

  it('3. public-routes.json root description contains truthful MVP description', () => {
    const rootRoute = publicRoutesConfig.publicRoutes.find((r) => r.path === '/');
    expect(rootRoute).toBeDefined();
    expect(rootRoute?.description).not.toContain('chat privado');
    expect(rootRoute?.description).not.toContain('salas en vivo');
    expect(rootRoute?.description).toBe('Chat gay en Chile para conversar en vivo con personas reales. Entra desde tu navegador y revisa la actividad disponible en Chactivo.');
  });

  it('4. Preserved SEO landings have removed active OPIN links and uncertified promises', () => {
    // /global has no OPIN link
    const globalLinks = preservedLandings['/global']?.links?.items ?? [];
    const hasOpinLink = globalLinks.some((l) => l.href === '/opin' || l.label === 'OPIN');
    expect(hasOpinLink).toBe(false);

    // /global card copy does not claim "publicaciones y continuidad privada"
    const globalCards = preservedLandings['/global']?.cards?.items ?? [];
    const globalText = globalCards.map((c) => `${c.title} ${c.text}`).join(' ');
    expect(globalText).not.toContain('continuidad privada');
    expect(globalText).not.toContain('publicaciones');

    // /santiago does not promise "pasas a privado"
    const santiagoSteps = preservedLandings['/santiago']?.steps?.items ?? [];
    const santiagoText = santiagoSteps.map((s) => s.text).join(' ');
    expect(santiagoText).not.toContain('pasas a privado');
    expect(santiagoText).toContain('qué información compartes');

    // /mas-30 does not claim "usa el privado" or "revisar OPIN"
    const mas30Steps = preservedLandings['/mas-30']?.steps?.items ?? [];
    const mas30Text = mas30Steps.map((s) => s.text).join(' ');
    expect(mas30Text).not.toContain('usa el privado');
    expect(preservedLandings['/mas-30']?.note).not.toContain('revisar OPIN');

    // /faq does not promise active Premium tier
    const faqItems = preservedLandings['/faq']?.faqs?.items ?? [];
    const priceAnswer = faqItems.find((f) => f.q.includes('gratis'))?.a ?? '';
    expect(priceAnswer).not.toContain('Las funciones Premium, si están habilitadas');
    expect(priceAnswer).toContain('El chat público está disponible sin costo');
  });

  it('5. Photo step copy truthfully declares original private and does not promise uncertified deletion or biometrics', async () => {
    vi.spyOn(ports, 'invoke').mockImplementation(async (op): Promise<any> => {
      if (op === 'auth.getState') return { ok: true, data: { status: 'eligible', accountId: 'u1', onboarding: sampleOnboarding } };
      if (op === 'app.getRules') return { ok: true, data: sampleRules };
      if (op === 'photo.getRules') return { ok: true, data: samplePhotoRules };
      if (op === 'onboarding.getState') return { ok: true, data: sampleOnboarding };
      return { ok: false, code: 'UNSUPPORTED', message: 'Not mocked', retryable: false };
    });

    const PhotoStep = componentOf(PhotoStepRoute);
    const view = await renderSettled(
      <AppProvider>
        <PhotoStep />
      </AppProvider>
    );

    expect(view.container.textContent).toContain('Tu foto original es privada.');
    expect(view.container.textContent).toContain('Los demás ven una versión desenfocada.');

    // No uncertified auto-purge promises
    expect(view.container.textContent).not.toContain('el original se elimina automáticamente');
    expect(view.container.textContent).not.toContain('borrado bilateral');

    // No biometrics or facial recognition claims
    expect(view.container.textContent).not.toContain('reconocimiento facial');
    expect(view.container.textContent).not.toContain('biométrica');
  });

  it('6. Legal placeholder surfaces display honest state without pretending drafts are definitive or approved', async () => {
    const Legal = componentOf(LegalRoute);
    const view = await renderSettled(
      <AppProvider>
        <Legal />
      </AppProvider>
    );

    // Displays pending state honestly
    expect(view.container.textContent).toContain('En preparación');
    expect(view.container.textContent).toContain('Texto en preparación');
    expect(view.container.textContent).not.toContain('Texto completo aprobado');
    expect(view.container.textContent).not.toContain('cumplimos íntegramente con');
  });
});

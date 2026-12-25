import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { Route as SobreRoute } from '@/routes/sobre-chactivo';
import { Route as ComoFuncionaRoute } from '@/routes/como-funciona';
import { Route as ContactoRoute } from '@/routes/contacto';
import { Route as FaqRoute } from '@/routes/faq';
import { Route as LegalRoute } from '@/routes/legal/$slug';

const slugState = vi.hoisted(() => ({ slug: 'terminos' }));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    createFileRoute: () => (options: Record<string, unknown>) => ({
      ...options,
      options,
      useParams: () => ({ slug: slugState.slug }),
    }),
    Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
      <a href={to || href || '#'} {...props}>{children}</a>
    ),
    notFound: () => {
      throw new Error('notFound');
    },
    useParams: () => ({ slug: slugState.slug }),
  };
});

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

type RouteWithMeta = {
  component: React.ComponentType;
  head?: (ctx?: { params: { slug: string } }) => {
    meta: { title?: string; name?: string; property?: string; content?: string }[];
    links: { rel: string; href: string }[];
  };
};

describe('CHACTIVO_V2_EDITORIAL_TRUST_R1 · 8 superficies editoriales, legales y de confianza', () => {
  const institutionalRoutes = [
    { path: '/sobre-chactivo', route: SobreRoute as unknown as RouteWithMeta, expectedHeading: 'Sobre Chactivo' },
    { path: '/como-funciona', route: ComoFuncionaRoute as unknown as RouteWithMeta, expectedHeading: 'Cómo funciona Chactivo V2' },
    { path: '/faq', route: FaqRoute as unknown as RouteWithMeta, expectedHeading: 'Preguntas frecuentes' },
    { path: '/contacto', route: ContactoRoute as unknown as RouteWithMeta, expectedHeading: 'Contacto' },
  ] as const;

  it('todas_las_paginas_institucionales_renderizan_un_unico_h1_sin_datos_inventados', async () => {
    for (const entry of institutionalRoutes) {
      const Page = entry.route.component;
      const view = await renderSettled(<Page />);
      const h1s = view.container.querySelectorAll('h1');
      expect(h1s, entry.path).toHaveLength(1);
      expect(h1s[0]?.textContent).toContain(entry.expectedHeading);

      const text = view.container.textContent ?? '';
      if (entry.path === '/contacto') {
        expect(text).toContain('chactivo@outlook.com');
      } else {
        expect(text, `${entry.path} no debe inventar correos`).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      }
      expect(text, `${entry.path} no debe inventar RUT`).not.toMatch(/\b\d{1,2}\.\d{3}\.\d{3}-[\dkK]\b/);
      cleanup();
    }
  });

  it('las_8_paginas_tienen_titles_y_descriptions_unicos_canonical_correcto_y_preview_noindex', () => {
    const legalSlugs = ['terminos', 'privacidad', 'normas', 'seguridad'] as const;
    const heads = [
      ...institutionalRoutes.map((entry) => ({ path: entry.path, head: entry.route.head!() })),
      ...legalSlugs.map((slug) => ({
        path: `/legal/${slug}`,
        head: (LegalRoute as unknown as RouteWithMeta).head!({ params: { slug } }),
      })),
    ];

    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const item of heads) {
      const title = item.head.meta.find((m) => m.title)?.title ?? '';
      const desc = item.head.meta.find((m) => m.name === 'description')?.content ?? '';
      const robots = item.head.meta.find((m) => m.name === 'robots')?.content ?? '';
      const canonical = item.head.links.find((l) => l.rel === 'canonical')?.href ?? '';

      expect(title.length, item.path).toBeGreaterThan(5);
      expect(desc.length, item.path).toBeGreaterThan(20);
      expect(robots, `${item.path} debe ser fail-closed noindex en preview`).toBe('noindex, nofollow');
      expect(canonical, item.path).toBe(`https://chactivo.com${item.path}`);

      titles.add(title);
      descriptions.add(desc);
    }

    expect(titles.size).toBe(8);
    expect(descriptions.size).toBe(8);
  });

  it('privacidad_cubre_fotos_comuna_sin_gps_informacion_intima_y_roles_sin_plazos_inventados', async () => {
    slugState.slug = 'privacidad';
    const LegalPage = (LegalRoute as unknown as RouteWithMeta).component;
    const view = await renderSettled(<LegalPage />);
    const text = view.container.textContent ?? '';

    expect(text).toContain('Protección de fotografías originales');
    expect(text).toContain('Fotografías difuminadas');
    expect(text).toContain('Comuna sin ubicación GPS');
    expect(text).toContain('Tratamiento de información íntima');
    expect(text).toContain('Consentimiento y visibilidad de roles');
    expect(text).toContain('Conservación y eliminación de datos');
    expect(text).toContain('En preparación');
  });

  it('contacto_muestra_datos_confirmados_de_Daniel_y_el_correo_oficial_actual', async () => {
    const ContactoPage = (ContactoRoute as unknown as RouteWithMeta).component;
    const view = await renderSettled(<ContactoPage />);
    const text = view.container.textContent ?? '';

    expect(text).toContain('Daniel Falcón');
    expect(text).toContain('Santiago, Región Metropolitana, Chile');
    expect(text).toContain('Persona natural');
    expect(text).toContain('chactivo@outlook.com');
    expect(text).toMatch(/Teléfono público.*no disponible/i);
  });

  it('faq_cubre_registro_fotos_avatares_privacidad_chat_cuentas_v1_y_opin_no_disponible', async () => {
    const FaqPage = (FaqRoute as unknown as RouteWithMeta).component;
    const view = await renderSettled(<FaqPage />);
    const text = view.container.textContent ?? '';

    expect(text).toContain('avatar temporal');
    expect(text).toContain('versión anterior');
    expect(text).toContain('OPIN');
    expect(text).toContain('Sala Principal');
    expect(text).toContain('GPS');
  });
});

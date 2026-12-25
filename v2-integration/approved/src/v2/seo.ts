import publicRoutesData from './public-routes.json';

/**
 * Superficies públicas de V2. La lista vive en `public-routes.json` porque la
 * comparten el runtime (head, canonical, hreflang) y el generador del sitemap
 * (`scripts/prepare-public-sitemap.mjs`), que es JavaScript plano y no puede
 * importar TypeScript. Una sola fuente evita que sitemap y `<head>` diverjan.
 */
export type PublicRoute = {
  path: string;
  title: string;
  description: string;
  indexable: boolean;
  hreflang: boolean;
  lang: string;
  sitemap: { include: boolean; priority?: string; changefreq?: string };
};

export const publicBaseUrl: string = publicRoutesData.baseUrl;
export const publicRoutes: readonly PublicRoute[] = publicRoutesData.publicRoutes;
export const publicRouteLastmod: string = publicRoutesData.lastmod;

/** Rutas declaradas en el sitemap (las nueve de V1, más ninguna privada). */
export const publicCanonicalPaths: readonly string[] = publicRoutes
  .filter((route) => route.sitemap.include)
  .map((route) => route.path);

/**
 * Clúster hreflang histórico de V1: seis entradas que se declaran en las cinco
 * páginas regionales. No se añade regionalización nueva.
 */
export const hreflangCluster = [
  { hreflang: 'es-CL', path: '/' },
  { hreflang: 'x-default', path: '/' },
  { hreflang: 'es-MX', path: '/mx' },
  { hreflang: 'es-AR', path: '/ar' },
  { hreflang: 'es-ES', path: '/es' },
  { hreflang: 'pt-BR', path: '/br' },
] as const;

/** Tarjeta social: el archivo vive en `public/` y se declara con sus medidas reales. */
export const ogImage = {
  path: '/hero.jpg',
  url: 'https://chactivo.com/hero.jpg',
  alt: 'Chactivo: conecta, conversa y comparte con personas reales',
  width: 1376,
  height: 768,
} as const;

const ogImageMeta = [
  { property: 'og:image', content: ogImage.url },
  { property: 'og:image:alt', content: ogImage.alt },
  { property: 'og:image:width', content: String(ogImage.width) },
  { property: 'og:image:height', content: String(ogImage.height) },
  { name: 'twitter:image', content: ogImage.url },
  { name: 'twitter:image:alt', content: ogImage.alt },
];

export type PublicHeadOptions = { indexable?: boolean; hreflang?: boolean };

type JsonLd = Record<string, unknown>;

export function rootJsonLd(title: string, description: string): JsonLd[] {
  const url = `${publicBaseUrl}/`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Chactivo',
      url,
      description,
      inLanguage: 'es-CL',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'Chactivo',
      url,
      logo: `${publicBaseUrl}${ogImage.path}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url,
      description,
      isPartOf: { '@type': 'WebSite', name: 'Chactivo', url },
      inLanguage: 'es-CL',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Chactivo',
      url,
      applicationCategory: 'SocialNetworkingApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'CLP' },
    },
  ];
}

function resolveOptions(indexable: boolean | PublicHeadOptions): Required<PublicHeadOptions> {
  if (typeof indexable === 'boolean') return { indexable, hreflang: false };
  return { indexable: indexable.indexable ?? true, hreflang: indexable.hreflang ?? false };
}

export function publicHead(
  title: string,
  description: string,
  path = '/',
  indexable: boolean | PublicHeadOptions = true,
) {
  // Opt-in only after engineering verifies the canonical production environment.
  const production = import.meta.env.VITE_PUBLIC_INDEXABLE === 'true' && import.meta.env.PROD;
  const options = resolveOptions(indexable);
  // Fail-closed: sin el flag, ni las rutas públicas se indexan (preview/QA).
  const index = production && options.indexable;
  const canonical = `${publicBaseUrl}${path}`;
  return {
    meta: [
      { title: `${title} · Chactivo` },
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} · Chactivo` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...ogImageMeta,
      { name: 'robots', content: index ? 'index, follow' : 'noindex, nofollow' },
      { property: 'og:url', content: canonical },
    ],
    links: [
      { rel: 'canonical', href: canonical },
      ...(index && options.hreflang
        ? hreflangCluster.map((entry) => ({
            rel: 'alternate',
            // En minúsculas: es el nombre canónico del atributo. TanStack
            // serializa literales y `hrefLang` viajaba así al HTML servido.
            hreflang: entry.hreflang,
            href: `${publicBaseUrl}${entry.path}`,
          }) as { rel: string; hreflang: string; href: string })
        : []),
    ],
    scripts: path === '/'
      ? [{ type: 'application/ld+json', children: JSON.stringify(rootJsonLd(title, description)) }]
      : [],
  };
}

/**
 * Head de una superficie pública preservada: título, descripción, canonical,
 * robots e hreflang salen de `public-routes.json`, la misma fuente del sitemap.
 */
export function publicLandingHead(path: string) {
  const route = publicRoutes.find((candidate) => candidate.path === path);
  if (!route) throw new Error(`Ruta pública no declarada en public-routes.json: ${path}`);
  return publicHead(route.title, route.description, route.path, {
    indexable: route.indexable,
    hreflang: route.hreflang,
  });
}

/**
 * Idioma del documento para una ruta pública. `null` cuando la ruta no está en
 * el mapa: el `<html lang>` del root se deja intacto.
 */
export function publicLangForPath(pathname: string): string | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;
  return publicRoutes.find((route) => route.path === normalized)?.lang ?? null;
}

export function privateHead(title: string) {
  const description = `${title}: sección privada de Chactivo para miembros registrados.`;
  return {
    meta: [
      { title: `${title} · Chactivo` },
      { name: 'description', content: description },
      { name: 'robots', content: 'noindex, nofollow' },
      { property: 'og:title', content: `${title} · Chactivo` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      ...ogImageMeta,
    ],
  };
}

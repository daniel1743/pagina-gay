import { readFileSync, writeFileSync } from 'node:fs';

/**
 * Preparación local de la release pública. Nunca lo importa el SSR ni el cliente.
 *
 * Fail-closed: sin `VITE_PUBLIC_INDEXABLE=true` no se publica ni una URL y el
 * robots bloquea todo el rastreo, de modo que un preview/QA desplegado por error
 * no puede indexarse. Con el flag activo se emite la lista P0 conservada de V1
 * (nueve URLs, ninguna privada) y los `Disallow` de las superficies autenticadas.
 */
const routesFile = new URL('../src/v2/public-routes.json', import.meta.url);
const { baseUrl, lastmod, publicRoutes } = JSON.parse(readFileSync(routesFile, 'utf8'));

const enabled = process.env.VITE_PUBLIC_INDEXABLE === 'true';

const xmlEscape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const sitemapUrls = enabled
  ? publicRoutes
      .filter((route) => route.sitemap.include)
      .map((route) => {
        const parts = [
          `<loc>${xmlEscape(`${baseUrl}${route.path}`)}</loc>`,
          `<lastmod>${lastmod}</lastmod>`,
        ];
        if (route.sitemap.changefreq) parts.push(`<changefreq>${route.sitemap.changefreq}</changefreq>`);
        if (route.sitemap.priority) parts.push(`<priority>${route.sitemap.priority}</priority>`);
        return `  <url>${parts.join('')}</url>`;
      })
      .join('\n')
  : '';

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls}
</urlset>
`;

// Lista `Disallow` derivada de la de V1 (§1.2 del mapa SEO) más las superficies
// autenticadas que V2 sirve bajo `_app`.
const DISALLOW = [
  '/entrar',
  '/crear-cuenta',
  '/recuperar',
  '/restablecer',
  '/incorporacion',
  '/ahora',
  '/chat',
  '/personas',
  '/perfil',
  '/u/',
  '/u',
  '/ajustes/',
  '/ajustes',
  '/notificaciones',
  '/soporte/',
  '/soporte',
  '/esencias/',
  '/esencias',
  '/auth',
  '/home',
  '/inicio',
  '/lobby',
  '/profile',
  '/admin/',
  '/admin',
  '/thread/',
  '/user/',
  '/private/',
  '/api/',
];

const robots = enabled
  ? `# robots.txt de Chactivo · release pública indexable (VITE_PUBLIC_INDEXABLE=true)
# Generado por scripts/prepare-public-sitemap.mjs. No editar a mano.

User-agent: *
Allow: /

# Superficies públicas preservadas
Allow: /global
Allow: /santiago
Allow: /mas-30
Allow: /es
Allow: /br
Allow: /mx
Allow: /ar
Allow: /faq
Allow: /chat-gay-chile
Allow: /chat/principal
Allow: /chat/hablar-primero
Allow: /normas
Allow: /sitemap-index.xml
# /normas-comunidad ya no es una superficie: hace 301 a /legal/normas.
Allow: /mx/cdmx
Allow: /ar/buenos-aires
Allow: /es/madrid
Allow: /br/sao-paulo
# OPIN es UGC con noindex propio: se permite el rastreo para que el crawler
# descubra ese noindex, igual que en V1.
Allow: /opin

# Superficies privadas, autenticadas o legadas
${DISALLOW.map((path) => `Disallow: ${path}`).join('\n')}
Disallow: /*.json$
Disallow: /*?*auth=
Disallow: /*?*token=
Disallow: /*?*session=

Sitemap: ${baseUrl}/sitemap.xml
`
  : `# robots.txt de Chactivo · build sin indexación (VITE_PUBLIC_INDEXABLE != 'true')
# Fail-closed: un preview/QA desplegado por error no debe indexarse.
# Generado por scripts/prepare-public-sitemap.mjs. No editar a mano.

User-agent: *
Disallow: /

Sitemap: ${baseUrl}/sitemap.xml
`;

writeFileSync('public/sitemap.xml', sitemap);
writeFileSync('public/robots.txt', robots);

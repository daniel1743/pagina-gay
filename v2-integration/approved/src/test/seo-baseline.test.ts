import { afterEach, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ogImage, privateHead, publicCanonicalPaths, publicHead } from '@/v2/seo';

// Vitest corre desde la raíz del proyecto (config del frontend V2).
const root = resolve(process.cwd());
const robots = readFileSync(join(root, 'public/robots.txt'), 'utf8');
const committedSitemap = readFileSync(join(root, 'public/sitemap.xml'), 'utf8');
const SITEMAP_SCRIPT = join(root, 'scripts/prepare-public-sitemap.mjs');

type Meta = { name?: string; property?: string; title?: string; content?: string };
const meta = (head: { meta: Meta[] }, key: string) => head.meta.find((m) => m.name === key || m.property === key);

/** Medidas reales del JPEG: recorre los marcadores hasta un SOF (C0–CF, sin C4/C8/CC). */
function jpegSize(bytes: Buffer) {
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) { i += 1; continue; }
    const marker = bytes[i + 1]!;
    const length = bytes.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error('JPEG sin marcador SOF');
}

afterEach(() => { vi.unstubAllEnvs(); });

describe('SEO · baseline fail-closed', () => {
  it('robots_referencia_el_sitemap_absoluto', () => {
    expect(robots).toMatch(/^Sitemap: https:\/\/chactivo\.com\/sitemap\.xml$/m);
  });

  it('la_og_image_es_absoluta_existe_y_declara_medidas_reales', () => {
    const head = publicHead('Chactivo', 'Descripción', '/');
    const image = meta(head, 'og:image');
    expect(image?.content).toMatch(/^https:\/\/chactivo\.com\//);
    expect(meta(head, 'og:image:alt')?.content).toBeTruthy();
    expect(meta(head, 'twitter:image')?.content).toBe(image?.content);

    const file = join(root, 'public', image!.content!.replace('https://chactivo.com', ''));
    expect(existsSync(file), `la og:image debe existir en public/: ${file}`).toBe(true);
    const size = jpegSize(readFileSync(file));
    expect(meta(head, 'og:image:width')?.content).toBe(String(size.width));
    expect(meta(head, 'og:image:height')?.content).toBe(String(size.height));
    expect({ width: size.width, height: size.height }).toEqual({ width: ogImage.width, height: ogImage.height });
  });

  it('publicHead_sigue_siendo_noindex_sin_el_flag', () => {
    expect(meta(publicHead('Chactivo', 'd', '/'), 'robots')?.content).toBe('noindex, nofollow');
    vi.stubEnv('PROD', true);
    expect(meta(publicHead('Chactivo', 'd', '/'), 'robots')?.content).toBe('noindex, nofollow');
  });

  it('publicHead_sigue_siendo_noindex_fuera_de_produccion_aunque_el_flag_este', () => {
    vi.stubEnv('VITE_PUBLIC_INDEXABLE', 'true');
    vi.stubEnv('PROD', false);
    expect(meta(publicHead('Chactivo', 'd', '/'), 'robots')?.content).toBe('noindex, nofollow');
    expect(meta(publicHead('Chactivo', 'd', '/', false), 'robots')?.content).toBe('noindex, nofollow');
  });

  it('publicHead_solo_indexa_con_flag_y_produccion_y_ruta_publica', () => {
    vi.stubEnv('VITE_PUBLIC_INDEXABLE', 'true');
    vi.stubEnv('PROD', true);
    expect(meta(publicHead('Chactivo', 'd', '/'), 'robots')?.content).toBe('index, follow');
    expect(meta(publicHead('Chactivo', 'd', '/', false), 'robots')?.content).toBe('noindex, nofollow');
  });

  it('privateHead_es_siempre_noindex_aunque_la_indexacion_este_habilitada', () => {
    vi.stubEnv('VITE_PUBLIC_INDEXABLE', 'true');
    vi.stubEnv('PROD', true);
    const head = privateHead('Personas');
    expect(meta(head, 'robots')?.content).toBe('noindex, nofollow');
    expect(meta(head, 'og:image')?.content).toBe(ogImage.url);
  });

  it('el_sitemap_publicado_en_el_repo_esta_vacio_fail_closed', () => {
    expect(committedSitemap).toContain('<urlset');
    expect(committedSitemap).not.toContain('<loc>');
  });

  it('el_script_del_sitemap_respeta_publicCanonicalPaths_en_ambos_estados', () => {
    const run = (indexable: 'true' | 'false') => {
      const dir = mkdtempSync(join(tmpdir(), 'chactivo-sitemap-'));
      mkdirSync(join(dir, 'public'));
      execFileSync(process.execPath, [SITEMAP_SCRIPT], {
        cwd: dir,
        env: { ...process.env, VITE_PUBLIC_INDEXABLE: indexable },
        stdio: 'pipe',
      });
      return readFileSync(join(dir, 'public/sitemap.xml'), 'utf8');
    };

    const disabled = run('false');
    expect(disabled).not.toContain('<loc>');

    const enabled = run('true');
    const locs = [...enabled.matchAll(/<loc>https:\/\/chactivo\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([...publicCanonicalPaths]);
    // Nada fuera de las rutas públicas puede colarse en el sitemap.
    expect(enabled).not.toMatch(/<loc>https:\/\/chactivo\.com\/(chat|personas|opin|esencias|perfil|ajustes)/);
  });
});

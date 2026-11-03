import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ports } from '@/v2/runtime';

/**
 * Frontera CLIENTE / SERVIDOR del runtime de foto.
 *
 * El bloqueador que originó este guard: `src/v2/photo-ports.ts` —código que entra
 * en el bundle del navegador— importaba una constante desde `@/server/photo/path`,
 * y TanStack Start deniega `**\/server/**` en el entorno cliente. El resultado no
 * era un error visible: era el dev server sin hidratar y un overlay encima del SSR.
 *
 * La regla que se comprueba aquí es la de la arquitectura, no un archivo concreto:
 * lo que el navegador compila no puede alcanzar `src/server/`, y lo que cruza la
 * frontera son rutas y bytes, nunca bucket, clave ni identidades.
 */
const ROOT = join(__dirname, '..', '..');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const sources = walk(join(ROOT, 'src')).filter((f) => /\.(ts|tsx)$/.test(f));
/**
 * Todo lo que puede acabar en el bundle del navegador: fuera `src/server/` (sólo
 * servidor, incluido el entry `src/server.ts`) y fuera `src/test/` (que sí puede
 * importar handlers para probarlos).
 */
const browserReachable = sources.filter(
  (f) => !f.includes(join('src', 'server')) && !f.includes(join('src', 'test')),
);

const read = (relative: string) => readFileSync(join(ROOT, relative), 'utf8');

describe('Frontera cliente/servidor', () => {
  it('ningún_módulo_del_navegador_importa_src_server', () => {
    const offenders = browserReachable.filter((f) => /from\s+['"](?:@\/server\/|[\w./-]*\/server\/)/.test(readFileSync(f, 'utf8')));
    expect(offenders, `imports de servidor en código cliente: ${offenders.join(', ')}`).toEqual([]);
  });

  it('las_rutas_del_endpoint_viven_fuera_de_src_server_y_no_llevan_secretos', () => {
    // El adaptador del cliente necesita las rutas; si volvieran a `src/server/`
    // el navegador no podría importarlas y el dev server dejaría de hidratar.
    const shared = read('src/shared/photo-endpoint-paths.ts');
    expect(shared).toMatch(/PHOTO_ENDPOINT_PATHS/);
    expect(shared).not.toMatch(/service_role|SERVICE_ROLE|apikey|bucket/i);
    expect(browserReachable.some((f) => f.endsWith(join('shared', 'photo-endpoint-paths.ts')))).toBe(true);
  });

  it('el_adaptador_cliente_sólo_habla_de_handle_versión_y_bytes', () => {
    const adapter = read('src/v2/photo-ports.ts');
    // Ni URL firmada, ni identidad de terceros, ni material de servicio.
    expect(adapter).not.toMatch(/service_role|SERVICE_ROLE|signedURL|signedUrl/);
    expect(adapter).not.toMatch(/profile_id|profileId|viewer/i);
    // El bucket SÍ cruza como constante validada: el RPC devuelve `uploadBucket`
    // y el adaptador sólo escribe si coincide con el contrato. No es un secreto
    // y la RLS de Storage sigue siendo la autoridad sobre qué ruta es escribible.
    expect(adapter).toMatch(/PHOTO_ORIGINAL_BUCKET/);
    // La query que construye lleva exactamente el handle y la versión.
    expect(adapter).toMatch(/new URLSearchParams\(\{\s*h: values\.presentationHandle,\s*v: values\.photoVersion\s*\}\)/);
    // El bearer es el de la sesión; `apikey` es la clave anon pública, nunca la
    // de servicio.
    expect(adapter).toMatch(/authorization: `Bearer \$\{token\}`/);
    expect(adapter).toMatch(/apikey: supabase\.anonKey/);
    expect(adapter).not.toMatch(/serviceRoleKey\s*:/);
  });

  it('la_clave_de_servicio_no_se_nombra_fuera_de_src_server', () => {
    const offenders = browserReachable.filter((f) => /SERVICE_ROLE|service_role/.test(readFileSync(f, 'utf8')));
    expect(offenders, `clave de servicio nombrada en: ${offenders.join(', ')}`).toEqual([]);
  });

  it('la_ruta_del_endpoint_lee_el_entorno_sólo_en_el_servidor', () => {
    const route = read('src/server/photo/route.ts');
    expect(route).toMatch(/SUPABASE_SERVICE_ROLE_KEY/);
    expect(route).toMatch(/isValidServiceRoleKey/);
    expect(browserReachable.some((f) => f.endsWith(join('server', 'photo', 'route.ts')))).toBe(false);
  });

  it('las_lecturas_de_foto_fallan_cerradas_en_la_composición_de_producción', async () => {
    const context = { scopeRevision: 'boundary-r1' };
    const input = { presentationHandle: 'pv:00000000-0000-4000-8000-000000000000', photoVersion: 'v', range: null };

    // Sin certificación en el manifiesto la respuesta es `BACKEND_NOT_READY`; si
    // algún día se certifican, sin token sería `AUTH_REQUIRED`. Lo que no puede
    // pasar nunca —y es lo que este test protege— es que devuelvan bytes.
    for (const operation of ['photo.readBlurred', 'photo.readOriginal'] as const) {
      const result = await ports.invoke(operation, input as never, context);
      expect(result.ok, `${operation} devolvió datos sin sesión`).toBe(false);
    }
  });
});

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const script = resolve(process.cwd(), 'scripts/verify-release-indexability.mjs');

/**
 * La guarda de release es el único punto que impide que un build PUBLIC_RELEASE
 * quede `noindex`. Su modo de fallo tiene que ser explícito, no silencioso.
 */
describe('Guarda de release · verify:release', () => {
  it('sin_el_flag_el_release_se_bloquea_con_un_mensaje_explicito', () => {
    const env = { ...process.env };
    delete env.VITE_PUBLIC_INDEXABLE;

    const run = spawnSync(process.execPath, [script], { env, encoding: 'utf8' });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain('PUBLIC_RELEASE requires VITE_PUBLIC_INDEXABLE=true');
  });
});

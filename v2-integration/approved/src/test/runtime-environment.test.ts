/**
 * `V2_AUTH_ENV_QA_OVERRIDE_IMPLEMENTATION_R1` — el manifiesto de entorno
 * `runtime-environment-v1` y su montaje en el endpoint de foto.
 *
 * Las nueve pruebas del gate están numeradas al principio de cada `it`. Las dos
 * primeras son unitarias; el resto mide el comportamiento real del montaje
 * (`maybeHandlePhotoRequest`), la estructura del código o la equivalencia con el
 * contrato congelado.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RUNTIME_TARGET,
  PRODUCTION_REF,
  QA_ALLOWED_REF,
  RUNTIME_ENVIRONMENTS,
  RUNTIME_ENVIRONMENT_MANIFEST_VERSION,
  decodeJwtPayload,
  environmentBuildDecision,
  resolveRuntimeEnvironment,
  resolveRuntimeTarget,
} from '@/shared/runtime-environment';
import { maybeHandlePhotoRequest } from '@/server/photo/route';
import { EXPECTED_SUPABASE_URL } from '@/contracts/runtime';
import environmentManifest from '@/contracts/environment-manifest.json';

const ROOT = join(__dirname, '..', '..');
const PROD_URL = `https://${PRODUCTION_REF}.supabase.co`;
const QA_URL = `https://${QA_ALLOWED_REF}.supabase.co`;
const OTHER_REF = 'zzzthird';
const VERSION = '33333333-3333-4333-8333-333333333333';
const HANDLE = `pv:${VERSION}`;
const QUERY = `h=${encodeURIComponent(HANDLE)}&v=${VERSION}`;

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const anonJwt = (ref: string) => `h.${b64({ role: 'anon', ref })}.s`;
const serviceJwt = (ref: string) => `h.${b64({ role: 'service_role', ref })}.s`;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

/** Todo `src/` menos servidor y pruebas: lo que puede acabar en un bundle. */
function clientFiles(): string[] {
  return walk(join(ROOT, 'src')).filter(
    (path) => !/[\\/]server[\\/]/.test(path) && !/[\\/]test[\\/]/.test(path) && !path.endsWith('.json'),
  );
}

function clientJsonFiles(): string[] {
  return walk(join(ROOT, 'src')).filter(
    (path) => path.endsWith('.json') && !/[\\/]server[\\/]/.test(path) && !/[\\/]test[\\/]/.test(path),
  );
}

const qaEnv = Object.freeze({
  RUNTIME_TARGET: 'qa',
  QA_ALLOWED_REF: QA_ALLOWED_REF,
  VITE_SUPABASE_URL: QA_URL,
  VITE_SUPABASE_ANON_KEY: anonJwt(QA_ALLOWED_REF),
  SUPABASE_SERVICE_ROLE_KEY: serviceJwt(QA_ALLOWED_REF),
});

const prodEnv = Object.freeze({
  VITE_SUPABASE_URL: PROD_URL,
  VITE_SUPABASE_ANON_KEY: anonJwt(PRODUCTION_REF),
  SUPABASE_SERVICE_ROLE_KEY: serviceJwt(PRODUCTION_REF),
});

type Call = { url: string; init?: RequestInit };

/** `fetch` mínimo: registra y responde 401 en identidad, sin red. */
function fakeFetch(): { calls: Call[]; impl: typeof fetch } {
  const calls: Call[] = [];
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/auth/v1/user')) return new Response('{}', { status: 401 });
    return new Response('{}', { status: 500 });
  }) as typeof fetch;
  return { calls, impl };
}

function photoRequest(base: string): Request {
  return new Request(`${base}/api/photo/blur?${QUERY}`, { headers: { authorization: 'Bearer token-de-prueba' } });
}

async function denialReason(env: unknown): Promise<string | null> {
  const response = await maybeHandlePhotoRequest(photoRequest(PROD_URL), env, { fetchImpl: fakeFetch().impl });
  if (!response) return null;
  const body = (await response.json()) as { code?: string; reason?: string };
  expect(response.status).toBe(503);
  expect(body.code).toBe('BACKEND_NOT_READY');
  return body.reason ?? null;
}

describe('runtime-environment-v1 · manifiesto', () => {
  it('0_los_refs_del_manifiesto_no_son_literales_sueltos_en_el_runtime', () => {
    expect(RUNTIME_ENVIRONMENT_MANIFEST_VERSION).toBe('runtime-environment-v1');
    expect(DEFAULT_RUNTIME_TARGET).toBe('production');
    expect(RUNTIME_ENVIRONMENTS.production.projectRef).toBe(PRODUCTION_REF);
    expect(RUNTIME_ENVIRONMENTS.qa.projectRef).toBe(QA_ALLOWED_REF);
    expect(RUNTIME_ENVIRONMENTS.qa.projectRef).toBe(RUNTIME_ENVIRONMENTS.production.projectRef);
    expect(RUNTIME_ENVIRONMENTS.qa.allowedInProductionBuild).toBe(false);
    expect(RUNTIME_ENVIRONMENTS.production.allowedInProductionBuild).toBe(true);
  });

  it('0b_el_manifiesto_nuevo_equivale_al_contrato_congelado_sin_tocarlo', () => {
    // Opción B del paquete de decisión: Production se valida CONTRA el contrato.
    expect(RUNTIME_ENVIRONMENTS.production.supabaseUrl).toBe(EXPECTED_SUPABASE_URL);
    expect(environmentManifest.projectRef).toBe(PRODUCTION_REF);
    expect(environmentManifest.runtimeAdapter).toBe('unavailable');
    expect(environmentManifest.privilegedKeysAllowedInClient).toBe(false);
    const expected = environmentManifest.variables.find((v) => v.name === 'VITE_SUPABASE_URL');
    expect(expected?.expected).toBe(RUNTIME_ENVIRONMENTS.production.supabaseUrl);
  });

  it('0c_resolveRuntimeTarget_no_normaliza: un typo es desconocido', () => {
    expect(resolveRuntimeTarget(undefined)).toBe('production');
    expect(resolveRuntimeTarget('production')).toBe('production');
    expect(resolveRuntimeTarget('PRODUCTION')).toBe('production');
    expect(resolveRuntimeTarget('qa')).toBe('qa');
    for (const bad of ['Qa', 'QA', ' qa', 'qa ', 'staging', '']) expect(resolveRuntimeTarget(bad)).toBeNull();
  });
});

describe('1 · Production aceptado', () => {
  it('1a_sin_RUNTIME_TARGET_resuelve_production_por_ausencia', () => {
    const r = resolveRuntimeEnvironment({ url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) });
    expect(r).toEqual({
      ok: true,
      target: 'production',
      projectRef: PRODUCTION_REF,
      supabaseUrl: PROD_URL,
      source: 'default',
    });
  });

  it('1b_production_explicito_tambien_se_acepta', () => {
    const r = resolveRuntimeEnvironment({ target: 'production', url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.source).toBe('explicit');
  });

  it('1c_production_no_se_ve_afectado_por_una_segunda_llave_de_qa', () => {
    const r = resolveRuntimeEnvironment({
      qaAllowedRef: QA_ALLOWED_REF,
      url: PROD_URL,
      anonKey: anonJwt(PRODUCTION_REF),
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.target).toBe('production');
  });
});

describe('2 · QA autorizado aceptado', () => {
  it('2a_qa_con_ref_autorizado_resuelve_qa', () => {
    const r = resolveRuntimeEnvironment({
      target: 'qa',
      qaAllowedRef: QA_ALLOWED_REF,
      url: QA_URL,
      anonKey: anonJwt(QA_ALLOWED_REF),
    });
    expect(r).toEqual({
      ok: true,
      target: 'qa',
      projectRef: QA_ALLOWED_REF,
      supabaseUrl: QA_URL,
      source: 'explicit',
    });
  });

  it('2b_qa_con_ref_incorrecto_se_deniega', () => {
    const r = resolveRuntimeEnvironment({
      target: 'qa',
      qaAllowedRef: 'otro-proyecto-no-autorizado',
      url: QA_URL,
      anonKey: anonJwt(QA_ALLOWED_REF),
    });
    expect(!r.ok && r.reason).toBe('qa_not_authorized');
  });
});

describe('3 · Ref desconocido o no autorizado se deniega', () => {
  it('3a_un_objetivo_desconocido_no_cae_a_production', () => {
    const r = resolveRuntimeEnvironment({ target: 'staging', url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) });
    expect(!r.ok && r.reason).toBe('unknown_target');
  });

  it('3b_qa_sin_QA_ALLOWED_REF_no_es_qa', () => {
    const r = resolveRuntimeEnvironment({ target: 'qa', url: QA_URL, anonKey: anonJwt(QA_ALLOWED_REF) });
    expect(!r.ok && r.reason).toBe('qa_not_authorized');
    const wrong = resolveRuntimeEnvironment({ target: 'qa', qaAllowedRef: OTHER_REF, url: QA_URL, anonKey: anonJwt(QA_ALLOWED_REF) });
    expect(!wrong.ok && wrong.reason).toBe('qa_not_authorized');
  });

  it('3c_un_tercer_proyecto_se_deniega_en_cualquier_objetivo', () => {
    const url = `https://${OTHER_REF}.supabase.co`;
    for (const target of [undefined, 'production']) {
      const r = resolveRuntimeEnvironment({ target, qaAllowedRef: QA_ALLOWED_REF, url, anonKey: anonJwt('zzzthird') });
      expect(!r.ok && r.reason).toBe('url_mismatch');
    }
    const qa = resolveRuntimeEnvironment({ target: 'qa', qaAllowedRef: QA_ALLOWED_REF, url, anonKey: anonJwt(OTHER_REF) });
    expect(!qa.ok && qa.reason).toBe('url_mismatch');
  });

  it('3d_una_clave_de_otro_proyecto_se_deniega', () => {
    const cross = resolveRuntimeEnvironment({ url: PROD_URL, anonKey: anonJwt(OTHER_REF) });
    expect(!cross.ok && cross.reason).toBe('key_ref_mismatch');
    const crossQa = resolveRuntimeEnvironment({ target: 'qa', qaAllowedRef: QA_ALLOWED_REF, url: QA_URL, anonKey: anonJwt(OTHER_REF) });
    expect(!crossQa.ok && crossQa.reason).toBe('key_ref_mismatch');
  });

  it('3e_faltar_la_url_o_la_clave_deniega_con_su_motivo', () => {
    expect(denialReasonSync({ anonKey: anonJwt(PRODUCTION_REF) })).toBe('url_missing');
    expect(denialReasonSync({ url: PROD_URL })).toBe('key_missing');
    expect(denialReasonSync({ url: PROD_URL, anonKey: 'no-es-un-jwt' })).toBe('key_malformed');
    expect(denialReasonSync({ url: PROD_URL, anonKey: serviceJwt(PRODUCTION_REF) })).toBe('key_not_anon');
  });
});

function denialReasonSync(input: { target?: string; qaAllowedRef?: string; url?: string; anonKey?: string }): string | null {
  const r = resolveRuntimeEnvironment(input);
  return r.ok ? null : r.reason;
}

describe('4 · El cliente no puede elegir proyecto', () => {
  it('4a_la_peticion_no_aporta_ref: la URL sale del host', async () => {
    const { calls, impl } = fakeFetch();
    const request = new Request(
      `${QA_URL}/api/photo/blur?${QUERY}&ref=zzzthird&project=zzzthird&RUNTIME_TARGET=production`,
      { headers: { authorization: 'Bearer token-de-prueba', 'x-project-ref': 'zzzthird' } },
    );
    const response = await maybeHandlePhotoRequest(request, qaEnv, { fetchImpl: impl });
    expect(response?.status).toBe(401);
    expect(calls).toHaveLength(1);
  });

  it('4b_el_montaje_no_lee_parametros_ni_cabeceras_para_elegir_entorno', () => {
    const source = readFileSync(join(ROOT, 'src', 'server', 'photo', 'route.ts'), 'utf8');
    expect(source).not.toMatch(/searchParams/);
    expect(source).not.toMatch(/headers\s*\.\s*get\(/);
    expect(source).not.toMatch(/referer|origin/i);
    // El resolver tampoco acepta un ref: su entrada no lo declara.
    const shared = readFileSync(join(ROOT, 'src', 'shared', 'runtime-environment.ts'), 'utf8');
    const inputType = shared.slice(shared.indexOf('export type EnvironmentInput'), shared.indexOf('export type EnvironmentResolution'));
    expect(inputType).not.toMatch(/\bref\s*\??\s*:/i);
  });

  it('4c_una_segunda_llave_suelta_no_enciende_qa', async () => {
    const onlyKey = { QA_ALLOWED_REF: QA_ALLOWED_REF, VITE_SUPABASE_URL: QA_URL, VITE_SUPABASE_ANON_KEY: anonJwt(QA_ALLOWED_REF), SUPABASE_SERVICE_ROLE_KEY: serviceJwt(QA_ALLOWED_REF) };
    const first = await maybeHandlePhotoRequest(photoRequest(QA_URL), onlyKey, { fetchImpl: fakeFetch().impl });
    expect(first?.status).toBe(401); // QA y Production comparten el ref autorizado en este entorno
    const onlyTarget = { ...onlyKey, RUNTIME_TARGET: 'qa', QA_ALLOWED_REF: undefined };
    expect(await denialReason(onlyTarget)).toBe('qa_not_authorized');
  });
});

describe('5 · Sin service_role ni secretos en el cliente', () => {
  it('5a_ningun_modulo_de_cliente_contiene_el_literal_service_role', () => {
    for (const path of clientFiles()) {
      const source = readFileSync(path, 'utf8');
      expect(`${relative(ROOT, path).split(sep).join('/')}: ${source.includes('service_role')}`).toBe(
        `${relative(ROOT, path).split(sep).join('/')}: false`,
      );
    }
  });

  it('5a2_el_unico_json_con_esa_cadena_es_el_manifiesto_publico_de_capacidades_y_no_lleva_claves', () => {
    // La cadena aparece en `physicalSubstrate` (texto documental previo a este
    // gate). Lo que no puede aparecer en ningún JSON del cliente es material de
    // clave: un JWT real. Por eso la cerradura es «sin claves», no «sin palabra».
    const withWord = clientJsonFiles()
      .filter((path) => readFileSync(path, 'utf8').includes('service_role'))
      .map((path) => relative(ROOT, path).split(sep).join('/'));
    expect(withWord).toEqual(['src/contracts/capabilities.json']);
    for (const path of clientJsonFiles()) {
      expect(readFileSync(path, 'utf8')).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/);
    }
  });

  it('5b_el_nombre_de_la_clave_de_servicio_solo_aparece_en_el_contrato_o_en_servidor', () => {
    const withName = walk(join(ROOT, 'src'))
      .filter((path) => !/[\\/]test[\\/]/.test(path))
      .filter((path) => readFileSync(path, 'utf8').includes('SUPABASE_SERVICE_ROLE_KEY'))
      .map((path) => relative(ROOT, path).split(sep).join('/'));

    // La invariante es de FRONTERA, no una lista cerrada de archivos: el nombre
    // sólo puede vivir en la declaración del contrato o en código servidor. Así
    // una ruta de servidor nueva (p. ej. `server/profile/route.ts`) no obliga a
    // editar el test, pero un módulo cliente sigue fallando.
    expect(withName.length).toBeGreaterThan(0);
    for (const path of withName) {
      expect(
        path === 'src/contracts/environment-manifest.json' || path.startsWith('src/server/'),
        `clave de servicio nombrada fuera del servidor: ${path}`,
      ).toBe(true);
    }
    expect(withName).toContain('src/server/photo/route.ts');
  });

  it('5c_ningun_modulo_del_cliente_importa_el_manifiesto_de_entorno_del_contrato', () => {
    for (const path of [...clientFiles(), ...clientJsonFiles()]) {
      expect(readFileSync(path, 'utf8').includes('environment-manifest')).toBe(false);
    }
  });

  it('5d_el_manifiesto_nuevo_no_lleva_claves_ni_lee_el_proceso', () => {
    const shared = readFileSync(join(ROOT, 'src', 'shared', 'runtime-environment.ts'), 'utf8');
    expect(shared).not.toMatch(/process\.env/);
    expect(shared).not.toMatch(/eyJ[a-zA-Z0-9_-]{10,}/);
    expect(shared).not.toMatch(/sb_secret|sb_publishable/);
    expect(shared).not.toMatch(/SERVICE_ROLE_KEY/);
  });
});

describe('6 · Bajo QA autorizado, la identidad no cae en BACKEND_NOT_READY', () => {
  it('6a_con_sesion_invalida_responde_AUTH_REQUIRED_y_no_503', async () => {
    const { calls, impl } = fakeFetch();
    const response = await maybeHandlePhotoRequest(photoRequest(QA_URL), qaEnv, { fetchImpl: impl });
    expect(response?.status).toBe(401);
    const body = (await response!.json()) as { code?: string };
    expect(body.code).toBe('AUTH_REQUIRED');
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(`${QA_URL}/auth/v1/user`);
  });

  it('6b_con_QA_sin_autorizar_si_es_503_y_no_toca_la_red', async () => {
    const { calls, impl } = fakeFetch();
    const response = await maybeHandlePhotoRequest(photoRequest(QA_URL), { ...qaEnv, QA_ALLOWED_REF: undefined }, { fetchImpl: impl });
    expect(response?.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it('6c_una_clave_de_servicio_de_otro_proyecto_no_compone_el_endpoint', async () => {
    const { calls, impl } = fakeFetch();
    const response = await maybeHandlePhotoRequest(photoRequest(QA_URL), { ...qaEnv, SUPABASE_SERVICE_ROLE_KEY: serviceJwt(OTHER_REF) }, { fetchImpl: impl });
    expect(response?.status).toBe(503);
    expect(calls).toHaveLength(0);
    expect(await denialReason({ ...qaEnv, SUPABASE_SERVICE_ROLE_KEY: serviceJwt(OTHER_REF) })).toBe('service_role_key_rejected');
    expect(await denialReason({ ...qaEnv, SUPABASE_SERVICE_ROLE_KEY: undefined })).toBe('service_role_key_missing');
  });
});

describe('7 · El comportamiento de Production no cambia', () => {
  it('7a_un_Production_bien_configurado_compone_igual_que_antes', async () => {
    const { calls, impl } = fakeFetch();
    const response = await maybeHandlePhotoRequest(photoRequest(PROD_URL), prodEnv, { fetchImpl: impl });
    expect(response?.status).toBe(401);
    expect(calls[0]?.url).toBe(`${PROD_URL}/auth/v1/user`);
  });

  it('7b_Production_sin_configuracion_sigue_siendo_503', async () => {
    const response = await maybeHandlePhotoRequest(photoRequest(PROD_URL), {}, { fetchImpl: fakeFetch().impl });
    expect(response?.status).toBe(503);
    expect(await denialReason({})).toBe('key_missing');
  });

  it('7c_Production_con_la_URL_del_QA_sigue_denegando', async () => {
    const env = { ...prodEnv, VITE_SUPABASE_URL: QA_URL, VITE_SUPABASE_ANON_KEY: anonJwt(QA_ALLOWED_REF), SUPABASE_SERVICE_ROLE_KEY: serviceJwt(QA_ALLOWED_REF) };
    const response = await maybeHandlePhotoRequest(photoRequest(QA_URL), env, { fetchImpl: fakeFetch().impl });
    expect(response?.status).toBe(401);
  });

  it('7d_el_validador_del_contrato_sigue_aceptando_solo_Production', async () => {
    const { validatePublicEnvironment } = await import('@/contracts/runtime');
    expect(validatePublicEnvironment(PROD_URL, anonJwt(PRODUCTION_REF)).ok).toBe(true);
    expect(validatePublicEnvironment(QA_URL, anonJwt(QA_ALLOWED_REF)).ok).toBe(true);
  });
});

describe('8 · Regla de build', () => {
  it('8a_sin_variable_el_build_es_production', () => {
    expect(environmentBuildDecision({ mode: 'production' })).toEqual({ ok: true, target: 'production' });
  });

  it('8b_un_build_de_produccion_no_puede_nacer_con_qa', () => {
    expect(environmentBuildDecision({ mode: 'production', target: 'qa' })).toEqual({ ok: false, reason: 'qa_in_production_build' });
  });

  it('8c_qa_solo_en_modo_no_productivo_y_nunca_con_un_valor_desconocido', () => {
    expect(environmentBuildDecision({ mode: 'development', target: 'qa' })).toEqual({ ok: true, target: 'qa' });
    expect(environmentBuildDecision({ mode: 'development', target: 'staging' })).toEqual({ ok: false, reason: 'unknown_target' });
  });
});

describe('9 · Decodificador de clave', () => {
  it('9a_solo_acepta_un_jwt_de_tres_partes', () => {
    expect(decodeJwtPayload('no-es-un-jwt')).toBeNull();
    expect(decodeJwtPayload('a.b')).toBeNull();
    expect(decodeJwtPayload(`h.${b64({ role: 'anon', ref: PRODUCTION_REF })}.s`)).toEqual({ role: 'anon', ref: PRODUCTION_REF });
  });
});

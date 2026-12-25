/**
 * Adaptadores Supabase del derivado — pruebas locales con `fetch` simulado.
 *
 * No hay red: `fetchImpl` es una función en memoria. Se comprueba lo que no se
 * puede comprobar en un test de integración remoto: que la clave de servicio no
 * se escape en un mensaje de error y que el listado del bucket no pueda declarar
 * un universo completo cuando en realidad se truncó.
 */

import { describe, expect, it } from 'vitest';
import {
  createSupabaseJobStore,
  encodeObjectPath,
  listObjectRefs,
} from '@/server/photo/derivative/supabase-io.ts';

const SERVICE_KEY = 'srk-ficticia-para-esta-prueba-no-es-una-clave-real';
const CONFIG = { url: 'https://ejemplo.supabase.co', serviceRoleKey: SERVICE_KEY };

describe('adaptadores Supabase del derivado', () => {
  it('encodeObjectPath codifica por segmentos y conserva las barras', () => {
    expect(encodeObjectPath('uid/carpeta/blurred.webp')).toBe('uid/carpeta/blurred.webp');
    expect(encodeObjectPath('uid/carpeta/a b#c?.webp')).toBe('uid/carpeta/a%20b%23c%3F.webp');
  });

  it('un error HTTP no filtra la clave de servicio', async () => {
    const fetchImpl = async (): Promise<Response> =>
      new Response(`error interno con la clave ${SERVICE_KEY} en el cuerpo`, { status: 500 });

    const store = createSupabaseJobStore({ ...CONFIG, fetchImpl });
    const error: unknown = await store
      .loadVersion('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      .then(
        () => null,
        (caught: unknown) => caught,
      );

    expect(error).toBeInstanceOf(Error);
    expect(String(error)).toContain('[redacted]');
    expect(String(error)).not.toContain(SERVICE_KEY);
  });

  it('PHOTO_VERSION_CHANGED y FORBIDDEN se traducen sin confundirse con un fallo transitorio', async () => {
    const respond = (body: string, status: number) => async (): Promise<Response> =>
      new Response(body, { status });

    const changed = createSupabaseJobStore({
      ...CONFIG,
      fetchImpl: respond('{"code":"P0001","message":"PHOTO_VERSION_CHANGED"}', 400),
    });
    expect(await changed.setDerivative('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'p', 1)).toEqual({
      kind: 'version_changed',
    });

    const forbidden = createSupabaseJobStore({
      ...CONFIG,
      fetchImpl: respond('{"code":"P0001","message":"FORBIDDEN"}', 400),
    });
    expect(await forbidden.setDerivative('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'p', 1)).toEqual({
      kind: 'forbidden',
    });

    const transient = createSupabaseJobStore({
      ...CONFIG,
      fetchImpl: respond('{"message":"gateway"}', 503),
    });
    const result = await transient.setDerivative('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'p', 1);
    expect(result.kind).toBe('transient');
  });

  it('listObjectRefs recorre carpetas y devuelve rutas planas', async () => {
    const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const body = JSON.parse(String(init?.body ?? '{}')) as { prefix?: string };
      if (body.prefix === 'uid/') {
        return new Response(
          JSON.stringify([
            { name: 'blurred.webp', id: '2', metadata: { size: 20 }, updated_at: '2026-10-30T10:00:00Z' },
          ]),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify([
          { name: 'uid', id: null },
          { name: 'original.jpg', id: '1', metadata: { size: 10 }, updated_at: '2026-10-30T10:00:00Z' },
        ]),
        { status: 200 },
      );
    };

    const { objects, complete } = await listObjectRefs(
      { ...CONFIG, fetchImpl },
      'profile-original',
    );

    expect(complete).toBe(true);
    expect(objects.map((o) => o.path).sort()).toEqual(['original.jpg', 'uid/blurred.webp']);
    expect(objects.every((o) => o.bucket === 'profile-original')).toBe(true);
  });

  it('listObjectRefs marca complete=false cuando toca el tope de objetos', async () => {
    let counter = 0;
    const fetchImpl = async (): Promise<Response> => {
      counter += 1;
      return new Response(
        JSON.stringify([
          { name: `a${counter}.jpg`, id: `${counter}a`, metadata: { size: 1 } },
          { name: `b${counter}.jpg`, id: `${counter}b`, metadata: { size: 1 } },
        ]),
        { status: 200 },
      );
    };

    const { objects, complete } = await listObjectRefs(
      { ...CONFIG, fetchImpl },
      'profile-blurred',
      { pageSize: 2, maxObjects: 3 },
    );

    expect(complete).toBe(false);
    expect(objects.length).toBeLessThanOrEqual(3);
  });
});

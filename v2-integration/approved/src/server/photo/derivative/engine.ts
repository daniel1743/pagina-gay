/**
 * MOTOR DE DERIVADO — puerto inyectable, enlace fail-closed.
 *
 * `sharp` NO es dependencia de este paquete (no está en package.json y este gate
 * no instala nada). Por eso el motor es un puerto: el procesador no sabe con qué
 * se desenfoca, sólo pide `inspect` + `blur`. Y el enlace por defecto es
 * `unavailableEngine`, que rechaza todo: si nadie inyecta un motor real, ninguna
 * foto pasa a `ready`. Se falla cerrado, no se degrada.
 *
 * Para conectar un motor real, el hook de despliegue hace:
 *
 *   import sharp from 'sharp';
 *   import { createSharpEngine } from '@/server/photo/derivative/engine.ts';
 *   const engine = createSharpEngine((bytes) => sharp(bytes, { failOn: 'error' }));
 *
 * Nada de eso ocurre aquí: el import vive en el hook, no en este módulo, así que
 * el build no depende de un paquete ausente.
 */

import { BLUR_RECIPE_BLUR_V1, PHOTO_RECIPE_VERSION } from './contract.ts';

/** Formatos que el dominio acepta (`original_mime` CHECK). */
const ACCEPTED_FORMATS: Readonly<Record<string, string>> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export type ImageInspection =
  | {
      readonly ok: true;
      /** MIME deducido decodificando la cabecera, NO el que declaró el cliente. */
      readonly mime: string;
      readonly width: number;
      readonly height: number;
    }
  | { readonly ok: false; readonly reason: 'unsupported_format' | 'undecodable' };

export type BlurResult =
  | { readonly ok: true; readonly bytes: Uint8Array; readonly mime: string }
  | { readonly ok: false; readonly reason: string };

export type DerivativeEngine = Readonly<{
  /** Receta que este motor sabe producir. Si no coincide con las reglas, no se usa. */
  readonly recipeVersion: string;
  /** `false` ⇒ el procesador rechaza cerrar cualquier versión. */
  readonly available: boolean;
  inspect(bytes: Uint8Array): Promise<ImageInspection>;
  blur(bytes: Uint8Array): Promise<BlurResult>;
}>;

/**
 * Enlace por defecto. Cualquier llamada falla de forma determinista para que
 * `processPhotoJob` devuelva `retryable`/`failed` y NUNCA `activated`.
 */
export const unavailableEngine: DerivativeEngine = {
  recipeVersion: PHOTO_RECIPE_VERSION,
  available: false,
  async inspect() {
    return { ok: false, reason: 'undecodable' };
  },
  async blur() {
    return { ok: false, reason: 'engine_unavailable' };
  },
};

/**
 * Modos de encaje que la receta puede nombrar. Espejo literal de
 * `keyof sharp.FitEnum`; no se importa el tipo de sharp (ver cabecera).
 */
export type SharpFit = 'cover' | 'contain' | 'fill' | 'inside' | 'outside';

/**
 * Forma ESTRUCTURAL de lo que se usa de sharp. No se importa el tipo real para
 * que el módulo compile sin la dependencia; un `Sharp` auténtico encaja aquí.
 *
 * `fit` se declara con los literales reales de `keyof FitEnum`, no con `string`:
 * `ResizeOptions.fit` sólo admite esos valores, y un `string` genérico hacía
 * que el contrato local fuese MÁS estricto que la API real de sharp.
 */
export type SharpLike = Readonly<{
  rotate(): SharpLike;
  resize(width: number, height: number, options: { fit: SharpFit; position: string }): SharpLike;
  blur(sigma: number): SharpLike;
  webp(options: { quality: number }): SharpLike;
  metadata(): Promise<{
    format?: string | undefined;
    width?: number | undefined;
    height?: number | undefined;
    orientation?: number | undefined;
  }>;
  toBuffer(): Promise<Uint8Array>;
}>;

export type SharpFactory = (bytes: Uint8Array) => SharpLike;

/** EXIF 5..8 giran 90°: el ancho y el alto intercambian. */
function swapsAxes(orientation: number | undefined): boolean {
  return orientation !== undefined && orientation >= 5 && orientation <= 8;
}

/**
 * Motor real sobre sharp, con la receta `blur-v1` tal cual.
 *
 * Orden obligatorio: `rotate()` primero (aplica la orientación EXIF), después
 * `resize` y por último `blur`. Si se desenfoca antes de reencuadrar, el borde
 * del recorte conserva detalle nítido del rostro.
 *
 * Metadatos: sharp descarta EXIF por defecto al recodificar. No se llama a
 * `withMetadata()`, así que el derivado no arrastra GPS, modelo de cámara ni
 * orientación — coherente con «no metadata» del diseño.
 */
export function createSharpEngine(factory: SharpFactory): DerivativeEngine {
  const recipe = BLUR_RECIPE_BLUR_V1;

  return {
    recipeVersion: recipe.version,
    available: true,

    async inspect(bytes) {
      try {
        const meta = await factory(bytes).metadata();
        const mime = meta.format === undefined ? undefined : ACCEPTED_FORMATS[meta.format];
        if (mime === undefined) return { ok: false, reason: 'unsupported_format' };

        const width = meta.width;
        const height = meta.height;
        if (width === undefined || height === undefined || width <= 0 || height <= 0) {
          return { ok: false, reason: 'undecodable' };
        }

        // Dimensiones tal como se VERÁN, no como vienen almacenadas: una foto
        // vertical de 300×900 con orientación 6 mide 900×300 al mostrarse y NO
        // cumple el mínimo de altura.
        const swap = swapsAxes(meta.orientation);
        return {
          ok: true,
          mime,
          width: swap ? height : width,
          height: swap ? width : height,
        };
      } catch {
        return { ok: false, reason: 'undecodable' };
      }
    },

    async blur(bytes) {
      try {
        const output = await factory(bytes)
          .rotate()
          .resize(recipe.resize.width, recipe.resize.height, {
            fit: recipe.resize.fit,
            position: recipe.resize.position,
          })
          .blur(recipe.blurSigma)
          .webp({ quality: recipe.output.quality })
          .toBuffer();
        return { ok: true, bytes: output, mime: 'image/webp' };
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'blur_failed';
        return { ok: false, reason };
      }
    },
  };
}

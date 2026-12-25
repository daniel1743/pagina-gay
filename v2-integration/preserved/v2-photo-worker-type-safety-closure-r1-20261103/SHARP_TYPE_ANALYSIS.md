# SHARP TYPE ANALYSIS · ERROR 1

```
error:    TS2322 en tools/photo-worker/worker.ts(117,42)
símbolo:  SharpLike (src/server/photo/derivative/engine.ts)
clase:    INCORRECT_LOCAL_INTERFACE
```

## 1. Localización

| Elemento | Valor |
|---|---|
| Línea reportada | `tools/photo-worker/worker.ts:117` |
| Expresión | `sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 })` |
| Destino | parámetro `factory: SharpFactory` de `createSharpEngine` |
| Tipo esperado | `SharpFactory = (bytes: Uint8Array) => SharpLike` |
| Tipo recibido | `Sharp` (instancia real de sharp) |
| Interfaz local | `SharpLike` en `engine.ts:71` |

## 2. La interfaz local

```ts
export type SharpLike = Readonly<{
  rotate(): SharpLike;
  resize(width: number, height: number, options: { fit: string; position: string }): SharpLike;
  blur(sigma: number): SharpLike;
  webp(options: { quality: number }): SharpLike;
  metadata(): Promise<{ format?: string; width?: number; height?: number; orientation?: number }>;
  toBuffer(): Promise<Uint8Array>;
}>;
```

`engine.ts` **no importa** sharp a propósito: sharp no es dependencia de
`approved/package.json` y no resuelve desde `src/`. La forma se declara a mano
para que el módulo compile sin el paquete y con un motor real inyectado.

## 3. La API real de sharp

Instalación comprobada: `tools/photo-worker/node_modules/sharp`, versión
**0.35.5**, tipos en `lib/index.d.ts`.

```ts
// lib/index.d.ts:925,934
resize(widthOrOptions?: number | ResizeOptions | null, height?: number | null, options?: ResizeOptions): Sharp;
resize(options: ResizeOptions): Sharp;

// lib/index.d.ts:1581
interface ResizeOptions {
  width?: number;
  height?: number;
  fit?: keyof FitEnum | undefined;          // <-- aquí
  position?: number | string | undefined;
  background?: ColorLike;
  kernel?: keyof KernelEnum;
  withoutEnlargement?: boolean;
  withoutReduction?: boolean;
  fastShrinkOnLoad?: boolean;
}

// lib/index.d.ts:1815
interface FitEnum {
  contain: 'contain';
  cover: 'cover';
  fill: 'fill';
  inside: 'inside';
  outside: 'outside';
}

// lib/index.d.ts:1420
interface WebpOptions extends OutputOptions, AnimationOptions {
  quality?: number | undefined;
  // ...
}
```

Conclusión de la API: `fit` **no** es `string`; es una unión de cinco literales.
`position` sí admite `string` (`number | string`).

## 4. Por qué falla la asignación

El error viene de la comprobación de parámetros de `resize`:

```
Type '{ fit: string; position: string; }' is not assignable to type 'ResizeOptions'.
  Type 'string' is not assignable to type 'keyof FitEnum | undefined'.
```

`SharpLike` declara `resize` como método, y TypeScript compara métodos de forma
bivariante. Aun así, **ninguna de las dos direcciones es válida**:

| Dirección | Resultado |
|---|---|
| `ResizeOptions` → `{ fit: string; position: string }` | falla: `fit` es opcional y no asignable a `string` obligatorio; `position` puede ser `number` |
| `{ fit: string; position: string }` → `ResizeOptions` | falla: `string` ⊄ `keyof FitEnum` |

La bivarianza no salva un tipo local que es, a la vez, más ancho en `fit`
(`string` frente a cinco literales) y más estrecho en obligatoriedad.

## 5. Diagnóstico

La interfaz manual es **más estricta que la API real** en el único punto que
importa: promete que `fit` acepta cualquier `string`, cuando sharp sólo acepta
`keyof FitEnum`. Un `Sharp` auténtico, correctamente tipado, no puede cumplir
esa promesa.

Por tanto: `INCORRECT_LOCAL_INTERFACE`. No es un defecto de sharp ni del
llamante, y no hay ningún fallo de runtime: sharp revalidaría `fit` en
ejecución. El contrato local estaba mal escrito.

## 6. Corrección propuesta

```ts
export type SharpFit = 'cover' | 'contain' | 'fill' | 'inside' | 'outside';

export type SharpLike = Readonly<{
  rotate(): SharpLike;
  resize(width: number, height: number, options: { fit: SharpFit; position: string }): SharpLike;
  // ...
}>;
```

- `SharpFit` es el espejo literal de `keyof FitEnum`, sin importar sharp.
- `position: string` se conserva: es asignable a `number | string`.
- El único llamante (`createSharpEngine`) usa
  `BLUR_RECIPE_BLUR_V1.resize.fit = 'cover'` (`as const`), que pertenece a
  `SharpFit`; no hay cambio de comportamiento ni de valores.

## 7. Alternativas descartadas

| Alternativa | Por qué no |
|---|---|
| `fit: any` | prohíbe el gate; borra el contrato |
| `fit: string` + `@ts-ignore`/`@ts-expect-error` | prohíbe el gate; oculta el error real |
| importar `sharp` en `engine.ts` | sharp no resuelve desde `src/`; rompería el build sin la dependencia |
| declarar `resize` como propiedad función | la bivarianza ya aplica y aun así falla; no corrige el tipo |
| quitar `fit`/`position` del contrato | pierde la garantía sobre la receta |

## 8. Verificación

| Compilación | Errores |
|---|---|
| baseline | 2 |
| candidato | **0** |

El árbol `src/` compila además con `tsc -p tsconfig.json` (0 errores), lo que
confirma que el estrechamiento no rompe ningún consumidor.

```
E1_CLASS = INCORRECT_LOCAL_INTERFACE
E1_FIXED = YES
RUNTIME_EFFECT = NONE (sólo tipos)
```

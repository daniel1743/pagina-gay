/** MODO REVISIÓN — reemplaza sólo createUnavailablePorts vía import map del harness. */
// @ts-expect-error -- URL con query servida por Vite: el módulo real sin remapear.
export * from '/src/contracts/runtime.ts?real';
import { makeFixtures, readReviewState } from '../fixtures';
export function createUnavailablePorts() { return makeFixtures(readReviewState(window.location.search)).ports; }

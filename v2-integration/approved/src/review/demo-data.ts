/**
 * Review-only visual assets. Realistic presentation fixtures for the
 * `audit=full` harness: they render the composition with photographic faces and
 * scenes without touching the production photo contract, storage or network.
 * The files live under `src/review/assets/` and are never imported by the app.
 */
import portrait1 from './assets/portrait-1.jpg?inline';
import portrait2 from './assets/portrait-2.jpg?inline';
import portrait3 from './assets/portrait-3.jpg?inline';
import portrait4 from './assets/portrait-4.jpg?inline';
import portrait5 from './assets/portrait-5.jpg?inline';
import portrait6 from './assets/portrait-6.jpg?inline';
import portrait7 from './assets/portrait-7.jpg?inline';
import portrait8 from './assets/portrait-8.jpg?inline';
import scene1 from './assets/scene-1.jpg?inline';
import scene2 from './assets/scene-2.jpg?inline';
import scene3 from './assets/scene-3.jpg?inline';
import scene4 from './assets/scene-4.jpg?inline';

const portraits = [portrait1, portrait2, portrait3, portrait4, portrait5, portrait6, portrait7, portrait8] as const;
const scenes = [scene1, scene2, scene3, scene4] as const;

export function demoAvatar(index: number, _name?: string) {
  return portraits[index % portraits.length]!;
}

export function demoOpinImage(index: number) {
  // OPIN cards alternate scenes; some deliberately have no image.
  return scenes[index % scenes.length]!;
}

/** Retrato o escena vertical para la galería del perfil (review-only). */
export function demoProfilePhoto(index: number) {
  return [...portraits, ...scenes][index % (portraits.length + scenes.length)]!;
}

export function demoRoomImage(index: number) {
  return scenes[index % scenes.length]!;
}

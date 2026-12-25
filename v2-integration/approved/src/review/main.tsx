import { createRoot } from 'react-dom/client';
import { ReviewApp, ReviewFrame } from './ReviewApp';
import { emulateColorScheme, reviewThemeFromSearch } from './theme';

const params = new URLSearchParams(window.location.search);
const embed = params.get('embed') === '1';
// Antes del montaje: el provider real lee la preferencia del sistema una sola vez.
if (embed) emulateColorScheme(reviewThemeFromSearch(window.location.search));
createRoot(document.getElementById('review-root')!).render(embed ? <ReviewFrame /> : <ReviewApp />);

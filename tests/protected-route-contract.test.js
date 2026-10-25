/**
 * CH-01 A5.1E — Contrato de hidratación de rutas protegidas.
 *
 * Regla central: "cargando" no es "no autenticado".
 * Estos casos (C1-C8) son exactamente los estados que ejercita el navegador
 * real en A5.1E (deep-link autenticado, navegación interna, logout y anónimo).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  PROTECTED_ROUTE_ALLOWED,
  PROTECTED_ROUTE_PENDING,
  PROTECTED_ROUTE_REDIRECT,
  resolveProtectedRoute,
} from '../src/routing/authGuard.js';

const app = fs.readFileSync(path.join(process.cwd(), 'src/App.jsx'), 'utf8');
const authenticatedUser = { id: '11111111-1111-4111-8111-111111111111', username: 'A5 Self' };
const guestUser = { id: 'guest-1', isGuest: true, isAnonymous: true };

describe('Protected route hydration contract (A5.1E)', () => {
  it('C1 · loading con user=null NO redirige', () => {
    expect(resolveProtectedRoute({ loading: true, user: null })).toBe(PROTECTED_ROUTE_PENDING);
  });

  it('C2 · hidratación completa con usuario renderiza la ruta protegida', () => {
    expect(resolveProtectedRoute({ loading: false, user: authenticatedUser })).toBe(PROTECTED_ROUTE_ALLOWED);
  });

  it('C3 · hidratación completa sin usuario redirige', () => {
    expect(resolveProtectedRoute({ loading: false, user: null })).toBe(PROTECTED_ROUTE_REDIRECT);
  });

  it('C4 · sesión Supabase persistida (usuario tras hidratar) conserva la ruta', () => {
    expect(resolveProtectedRoute({ loading: false, user: authenticatedUser })).toBe(PROTECTED_ROUTE_ALLOWED);
  });

  it('C5 · navegación interna /home → /profile usa la misma decisión', () => {
    expect(resolveProtectedRoute({ loading: false, user: authenticatedUser })).toBe(PROTECTED_ROUTE_ALLOWED);
    expect(resolveProtectedRoute({ loading: true, user: null })).toBe(PROTECTED_ROUTE_PENDING);
  });

  it('C6 · logout (sin usuario, sin carga) redirige', () => {
    expect(resolveProtectedRoute({ loading: false, user: null })).toBe(PROTECTED_ROUTE_REDIRECT);
  });

  it('C7 · hidratación demorada permanece pendiente, nunca redirige antes de tiempo', () => {
    expect(resolveProtectedRoute({ loading: true, user: null })).toBe(PROTECTED_ROUTE_PENDING);
    expect(resolveProtectedRoute({ loading: true, user: authenticatedUser })).toBe(PROTECTED_ROUTE_PENDING);
  });

  it('C8 · getSession resuelve null → redirige sólo tras resolverse', () => {
    // Mientras resuelve (loading=true) no hay decisión de redirección.
    expect(resolveProtectedRoute({ loading: true, user: null })).not.toBe(PROTECTED_ROUTE_REDIRECT);
    // Tras resolver a null, sí redirige.
    expect(resolveProtectedRoute({ loading: false, user: null })).toBe(PROTECTED_ROUTE_REDIRECT);
  });

  it('invitados/anónimos no cuentan como identidad autenticada', () => {
    expect(resolveProtectedRoute({ loading: false, user: guestUser })).toBe(PROTECTED_ROUTE_REDIRECT);
  });

  it('App.jsx cablea el resolutor y un estado pendiente (sin guard antiguo)', () => {
    expect(app).toContain('resolveProtectedRoute({ loading, user })');
    expect(app).toContain('PROTECTED_ROUTE_PENDING');
    expect(app).toContain('<RouteHydrationPending />');
    expect(app).toContain('const { user, loading } = useAuth();');
    expect(app).not.toMatch(/return user && !user\.isGuest \? children/);
    expect(app).not.toMatch(/if \(!user \|\| user\.isGuest \|\| user\.isAnonymous\) \{\s*return <Navigate to="\/chat\/principal"/);
  });
});

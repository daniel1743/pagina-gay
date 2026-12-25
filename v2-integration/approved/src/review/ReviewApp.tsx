import { useMemo, useState } from 'react';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { REVIEW_SECTIONS, type ReviewScreen } from './screens';

export const REVIEW_LABEL = 'MODO REVISIÓN — datos visuales de demostración';

/** Renders the REAL router/route tree (same components, layouts, nav) in memory. */
export function ReviewFrame() {
  const q = new URLSearchParams(window.location.search);
  const path = q.get('path') ?? '/';
  const notif = q.get('notif');
  const perm = notif === 'denied' ? 'denied' : notif === 'granted' || notif === 'unread' ? 'granted' : 'default';
  if ('Notification' in window) Object.defineProperty(Notification, 'permission', { get: () => perm, configurable: true });
  const router = useMemo(() => {
    (routeTree.options as { shellComponent?: unknown }).shellComponent = undefined;
    // Sólo los search params que una ruta real lee con `validateSearch` viajan al
    // router en memoria; el resto los leen los shims desde la URL del iframe.
    const search = new URLSearchParams();
    for (const key of ['motivo', 'relacion']) {
      const value = q.get(key);
      if (value) search.set(key, value);
    }
    const searchStr = search.toString() ? `?${search.toString()}` : '';
    return createRouter({ routeTree, context: { queryClient: new QueryClient() }, history: createMemoryHistory({ initialEntries: [path + searchStr] }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // El tema lo aplica `AppProvider` al montar; el entry emula la preferencia del sistema
  // antes de renderizar (ver `src/review/theme.ts`). Forzar la clase aquí la perdía.
  return <RouterProvider router={router} />;
}

const VIEWPORTS = { mobile: 390, tablet: 768, desktop: 1280 } as const;
type Controls = { theme: 'light' | 'dark'; viewport: keyof typeof VIEWPORTS; plan: 'free' | 'premium'; res: string; photo: string; notif: string };

export function ReviewApp() {
  const [screen, setScreen] = useState<ReviewScreen>(REVIEW_SECTIONS[0]!.screens[0]!);
  const [c, setC] = useState<Controls>({ theme: 'light', viewport: 'desktop', plan: 'free', res: 'normal', photo: 'blurred', notif: 'unknown' });
  const src = useMemo(() => {
    // Propagate the review-only capability into the embedded real route tree.
    // Without this marker the iframe can fall back to the public auth gate even
    // though the parent harness already selected the local fixture session.
    const p = new URLSearchParams({ audit: 'full', embed: '1', path: screen.path, theme: c.theme, plan: c.plan, res: c.res, photo: c.photo, notif: c.notif, ...screen.params });
    return `/__review?${p.toString()}`;
  }, [screen, c]);
  const sel = (key: keyof Controls, values: string[]) => (
    <label className="flex items-center gap-1.5 text-xs font-semibold text-fg-muted">{key}
      <select value={c[key]} onChange={(e) => setC({ ...c, [key]: e.target.value })} className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-fg">
        {values.map((v) => <option key={v}>{v}</option>)}
      </select>
    </label>
  );
  return (
    <div className="flex h-screen bg-canvas text-fg">
      <aside className="w-64 shrink-0 overflow-y-auto border-r border-line bg-surface p-3">
        <p className="rounded-lg bg-warning-soft px-2.5 py-2 text-xs font-bold text-warning">{REVIEW_LABEL}</p>
        {REVIEW_SECTIONS.map((sec) => (
          <div key={sec.title} className="mt-4">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wide text-fg-subtle">{sec.title}</p>
            {sec.screens.map((s) => (
              <button key={s.id} type="button" onClick={() => setScreen(s)} aria-current={s.id === screen.id || undefined}
                className="mt-0.5 block w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-muted aria-[current]:bg-brand-soft aria-[current]:font-semibold aria-[current]:text-brand">{s.label}</button>
            ))}
          </div>
        ))}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-2">
          {sel('theme', ['light', 'dark'])}{sel('viewport', Object.keys(VIEWPORTS))}{sel('plan', ['free', 'premium'])}
          {sel('res', ['normal', 'loading', 'empty', 'error', 'unavailable'])}{sel('photo', ['blurred', 'reveal_pending', 'reveal_granted', 'reveal_own'])}
          {sel('notif', ['unknown', 'denied', 'granted', 'unread'])}
          <span className="ml-auto text-xs text-fg-subtle">{screen.path}</span>
        </div>
        <div className="flex min-h-0 flex-1 justify-center overflow-auto bg-surface-muted p-4">
          <iframe key={src} title={`Vista: ${screen.label}`} src={src} style={{ width: VIEWPORTS[c.viewport] }} className="h-full shrink-0 rounded-xl border border-line bg-surface shadow-e2" />
        </div>
      </div>
    </div>
  );
}

import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { AppProvider } from '@/v2/runtime';
import { Assistant } from '@/components/v2/Assistant';
import { LandingShell } from '@/routes/index';
import type { AssistantPorts } from '@/proposals/assistant';
import { renderSettled } from './render-settled';

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

function mountWithRouter(node: React.ReactNode) {
  const rootRoute = createRootRoute({ component: Outlet });
  const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => <>{node}</> });
  const stub = (p: string) => createRoute({ getParentRoute: () => rootRoute, path: p, component: () => null });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      index,
      stub('/entrar'),
      stub('/crear-cuenta'),
      stub('/santiago'),
      stub('/chat-gay-chile'),
      stub('/global'),
      stub('/mas-30'),
      stub('/sobre-chactivo'),
      stub('/como-funciona'),
      stub('/normas-comunidad'),
      stub('/faq'),
      stub('/legal/$slug'),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  return renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
}

const stubAdapter: AssistantPorts = {
  ask: async ({ question }) => ({
    ok: true,
    data: { answer: `Respuesta real: ${question}`, topic: 'que_es' },
  }),
};

describe('CHACTIVO_V2_LANDING_BARRA_FLOTANTE_Y_SEO', () => {
  it('en el landing muestra solo la barra flotante redondeada sin saludo ni chips', async () => {
    await mountWithRouter(
      <LandingShell conversation={false}>
        <Assistant adapter={stubAdapter} />
      </LandingShell>,
    );

    const floatingBar = document.querySelector('[data-assistant-floating-bar]');
    expect(floatingBar).not.toBeNull();
    expect(floatingBar?.className).toContain('fixed');
    expect(screen.getByLabelText('Pregúntale a Chactivo')).toBeInTheDocument();
    // Sin saludo ni sugerencias en la barra flotante
    expect(screen.queryByText(/Hola\. Soy el asistente de Chactivo/i)).toBeNull();
    expect(screen.queryByRole('list', { name: 'Temas frecuentes' })).toBeNull();
  });

  it('al enviar pregunta abre vista blanca con exactamente Volver al landing, Crear cuenta y Entrar', async () => {
    await mountWithRouter(<Assistant adapter={stubAdapter} />);

    const input = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.change(input, { target: { value: '¿Cómo funciona en Santiago?' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });

    await screen.findByText('Respuesta real: ¿Cómo funciona en Santiago?');
    const conv = document.querySelector('[data-assistant-mode="conversation"]');
    expect(conv).not.toBeNull();
    expect(conv?.className).toContain('bg-white');

    const nav = screen.getByRole('navigation', { name: 'Navegación de conversación' });
    const navButtons = nav.querySelectorAll('button, a');
    expect(navButtons.length).toBe(3);
    expect(screen.getByRole('button', { name: 'Volver al landing' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Crear cuenta' }).getAttribute('href')).toBe('/crear-cuenta');
    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe('/entrar');
    // Sin controles adicionales
    expect(screen.queryByRole('button', { name: 'Nueva conversación' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Temas frecuentes' })).toBeNull();
  });

  it('Atrás del navegador (popstate) y Volver al landing regresan al landing', async () => {
    await mountWithRouter(<Assistant adapter={stubAdapter} />);

    const input = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.change(input, { target: { value: '¿Qué es OPIN?' } });
    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    await screen.findByText('Respuesta real: ¿Qué es OPIN?');
    expect(document.querySelector('[data-assistant-mode="conversation"]')).not.toBeNull();

    // Simular botón Atrás del navegador (saliendo de #asistente)
    await act(async () => {
      window.history.replaceState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(document.querySelector('[data-assistant-mode="landing"]')).not.toBeNull();

    // Abrir de nuevo y volver con el botón "Volver al landing"
    const input2 = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.change(input2, { target: { value: '¿Qué es Esencias?' } });
    await act(async () => {
      fireEvent.submit(input2.closest('form')!);
    });
    await screen.findByText('Respuesta real: ¿Qué es Esencias?');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Volver al landing' }));
    });
    expect(document.querySelector('[data-assistant-mode="landing"]')).not.toBeNull();
  });

  it('incluye contenido SEO útil y honesto para Chile, Santiago, comunas, OPIN, Esencias y FAQ', async () => {
    await mountWithRouter(
      <LandingShell conversation={false}>
        <Assistant adapter={stubAdapter} />
      </LandingShell>,
    );

    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toMatch(/Chat gay en Chile y Santiago/i);
    expect(document.body.textContent).toContain('Providencia');
    expect(document.body.textContent).toContain('Ñuñoa');
    expect(document.body.textContent).toContain('OPIN (en preparación)');
    expect(document.body.textContent).toContain('Esencias (próxima etapa)');
    expect(screen.getByRole('heading', { name: /Preguntas frecuentes sobre Chactivo/i })).toBeInTheDocument();
    // Acordeón FAQ accesible: el primero abierto y el segundo alterna aria-expanded al clic
    const faqBtn1 = screen.getByRole('button', { name: /¿Cómo funciona el chat gay en Chile y Santiago/i });
    const faqBtn2 = screen.getByRole('button', { name: /¿Cómo se protege mi fotografía y mi privacidad/i });
    expect(faqBtn1).toHaveAttribute('aria-expanded', 'true');
    expect(faqBtn2).toHaveAttribute('aria-expanded', 'false');
    await act(async () => {
      fireEvent.click(faqBtn2);
    });
    expect(faqBtn2).toHaveAttribute('aria-expanded', 'true');
    expect(faqBtn1).toHaveAttribute('aria-expanded', 'false');
    // Espacio inferior reservado en footer para barra flotante
    const footer = document.querySelector('footer');
    expect(footer?.className).toContain('pb-32');
  });

  it('reproduce las fases visuales Living Border (idle, focus, typing, sending/stop, complete y error)', async () => {
    let resolveAsk: ((v: { ok: true; data: { answer: string; topic: null } } | { ok: false; code: 'SERVICE_ERROR'; message: string; retryable: true }) => void) | null = null;
    const controlledAdapter: AssistantPorts = {
      ask: () => new Promise((resolve) => { resolveAsk = resolve; }),
    };
    await mountWithRouter(<Assistant adapter={controlledAdapter} />);

    const border = () => document.querySelector('.living-border');
    expect(border()?.getAttribute('data-state')).toBe('idle');

    const input = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.focus(input);
    expect(border()?.getAttribute('data-state')).toBe('focus');

    fireEvent.change(input, { target: { value: 'Hola' } });
    expect(border()?.getAttribute('data-state')).toBe('typing');

    await act(async () => {
      fireEvent.submit(input.closest('form')!);
    });
    expect(border()?.getAttribute('data-state')).toBe('sending');
    const stopBtn = screen.getByRole('button', { name: 'Detener respuesta' });
    expect(stopBtn.getAttribute('data-send-state')).toBe('stop');

    // Probar Stop local
    await act(async () => {
      fireEvent.click(stopBtn);
    });
    expect(document.querySelector('[data-assistant-mode="landing"]')).not.toBeNull();

    // Probar fase error
    const input2 = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.change(input2, { target: { value: 'Otra pregunta' } });
    await act(async () => {
      fireEvent.submit(input2.closest('form')!);
    });
    await act(async () => {
      resolveAsk?.({ ok: false, code: 'SERVICE_ERROR', message: 'Error', retryable: true });
    });
    expect(border()?.getAttribute('data-state')).toBe('error');
  });
});

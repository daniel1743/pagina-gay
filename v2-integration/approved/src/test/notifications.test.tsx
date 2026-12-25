import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  GlobalNotificationPrompt,
  NotificationOptIn,
} from '@/components/v2/notifications/NotificationOptIn';

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function stubNotification(
  permission: 'default' | 'granted' | 'denied',
  impl?: (cb?: (p: NotificationPermission) => void) => Promise<NotificationPermission> | void,
) {
  const requestPermission = vi.fn(impl ?? (async () => permission));
  vi.stubGlobal('Notification', { permission, requestPermission });
  return requestPermission;
}

describe('PWA notification permission experience (R34 infinite-loading recovery)', () => {
  it('does not request native permission on first render', () => {
    const requestPermission = stubNotification('default');
    render(<NotificationOptIn />);
    expect(screen.getByText('No te pierdas nada en Chactivo')).toBeInTheDocument();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('requests native permission only after explicit user action', async () => {
    const requestPermission = stubNotification('default');
    render(<NotificationOptIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1));
  });

  it('eliminates infinite loading when requestPermission hangs (timeout + recoverable UI)', async () => {
    const hanging = stubNotification('default', () => new Promise<NotificationPermission>(() => {}));
    render(<NotificationOptIn timeoutMs={40} />);

    const activateBtn = screen.getByRole('button', { name: 'Activar notificaciones' });
    fireEvent.click(activateBtn);
    // Repeated click while in-flight must not trigger duplicate permission prompts
    fireEvent.click(activateBtn);
    expect(hanging).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/no respondió a tiempo/i);
    });
    expect(screen.getByRole('button', { name: 'Activar notificaciones' })).not.toBeDisabled();
  });

  it('supports legacy callback-only Notification.requestPermission without hanging', async () => {
    stubNotification('default', (cb) => {
      cb?.('granted');
    });
    render(<NotificationOptIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => {
      expect(screen.getByText('Permiso del navegador activo')).toBeInTheDocument();
    });
  });

  it('handles dismissed permission (stays default) and rejected promise with recoverable error', async () => {
    stubNotification('default', async (): Promise<NotificationPermission> => 'default');
    const { unmount } = render(<NotificationOptIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/No se concedió el permiso todavía/i);
    });
    unmount();

    stubNotification('default', async () => {
      throw new Error('network_or_browser_failure');
    });
    render(<NotificationOptIn />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/No pudimos completar la solicitud/i);
    });
  });

  it('denied permission has recovery UI', () => {
    stubNotification('denied');
    render(<NotificationOptIn />);
    expect(screen.getByText('Notificaciones bloqueadas en tu navegador')).toBeInTheDocument();
    expect(screen.getByText(/configuración de tu navegador/)).toBeInTheDocument();
  });

  it('unsupported browser shows honest unavailable state without false success', () => {
    vi.stubGlobal('Notification', undefined);
    render(<NotificationOptIn />);
    expect(screen.getByText('Este navegador no admite notificaciones')).toBeInTheDocument();
    expect(screen.queryByText(/activadas/i)).not.toBeInTheDocument();
  });

  it('granted permission never claims push delivery is live', () => {
    stubNotification('granted');
    render(<NotificationOptIn />);
    expect(screen.getByText(/se activará cuando el servicio esté certificado/)).toBeInTheDocument();
  });

  it('GlobalNotificationPrompt handles unauthenticated state, Ahora no dismissal, and session reload persistence', async () => {
    const reqSpy = stubNotification('default');
    const { rerender, unmount } = render(<GlobalNotificationPrompt hasSession={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Inicia sesión con tu cuenta/i);
    });
    expect(reqSpy).not.toHaveBeenCalled();

    rerender(<GlobalNotificationPrompt hasSession />);
    expect(screen.getByRole('dialog', { name: 'Activar notificaciones' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }));
    expect(screen.queryByRole('dialog', { name: 'Activar notificaciones' })).not.toBeInTheDocument();
    expect(sessionStorage.getItem('chactivo.notifPromptDismissed')).toBe('1');
    unmount();

    // Simula recarga en la misma sesión: permanece cerrado sin volver a molestar
    render(<GlobalNotificationPrompt hasSession />);
    expect(screen.queryByRole('dialog', { name: 'Activar notificaciones' })).not.toBeInTheDocument();
  });
});

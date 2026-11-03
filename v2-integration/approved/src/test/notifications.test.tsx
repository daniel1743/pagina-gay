import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NotificationOptIn } from '@/components/v2/notifications/NotificationOptIn';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function stubNotification(permission: 'default' | 'granted' | 'denied') {
  const requestPermission = vi.fn(async () => permission);
  vi.stubGlobal('Notification', { permission, requestPermission });
  return requestPermission;
}

describe('PWA notification permission experience', () => {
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
});

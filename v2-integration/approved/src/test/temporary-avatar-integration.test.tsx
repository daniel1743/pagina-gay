/**
 * `V2_TEMPORARY_AVATAR_24H_FRONTEND_INTEGRATION_R1` — presentation tests.
 *
 * There is no backend here: every state is an explicit fixture and the tests
 * only assert what the frontend renders. The server remains the authority for
 * eligibility, participation and the clock.
 */
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';
import type { AuthSession, OnboardingState, TemporaryAvatarVM } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import type { Ports } from '@/contracts/ports';
import { AppProvider, ports } from '@/v2/runtime';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { Composer } from '@/components/v2/ChatParts';
import {
  PrivateContactPhotoNotice,
  ReadOnlyNotice,
  TemporaryAvatarChoicePanel,
  TemporaryAvatarSelector,
  TemporaryAvatarStatus,
} from '@/components/v2/TemporaryAvatar';
import {
  TEMPORARY_AVATAR_VARIANTS,
  effectiveSessionStatus,
  participationOf,
} from '@/v2/temporary-avatar';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  navigate.mockClear();
});

const base = { requirements: [], photoOperationId: null, photoVersion: null, canRetry: false, canComplete: false, error: null };

function temporary(overrides: Partial<TemporaryAvatarVM> = {}): TemporaryAvatarVM {
  return {
    photoRequirementState: 'TEMPORARY_AVATAR_ACTIVE',
    label: 'TEMPORARY_AVATAR',
    variant: 17,
    startedAt: '2026-10-31T12:00:00Z',
    expiresAt: '2026-11-01T12:00:00Z',
    remainingSeconds: 86_340,
    canParticipatePublic: true,
    canInitiatePrivate: false,
    ...overrides,
  };
}

function onboarding(overrides: Partial<OnboardingState> = {}): OnboardingState {
  return {
    ...base,
    stage: 'photo',
    sessionState: 'ELIGIBLE',
    temporaryAvatar: temporary(),
    canParticipate: true,
    canInitiatePrivate: false,
    ...overrides,
  };
}

function session(status: AuthSession['status'], state: OnboardingState | null = null): AuthSession {
  return { status, ownProfileId: status === 'signed_out' ? null : 'test-only', scopeRevision: 'temp-avatar-r1', onboarding: state };
}

function mockPorts(auth: AuthSession, state: OnboardingState) {
  vi.spyOn(ports, 'invoke').mockImplementation((async (operation: string) => {
    if (operation === 'auth.getState') return { ok: true, data: auth };
    if (operation === 'onboarding.getState') return { ok: true, data: state };
    return failure('BACKEND_NOT_READY');
  }) as Ports['invoke']);
}

function ParticipationProbe({ state }: { state: OnboardingState }) {
  const p = participationOf(state);
  return (
    <p>
      {p.canParticipate ? 'PUBLIC_OK' : 'PUBLIC_BLOCKED'} / {p.canInitiatePrivate ? 'PRIVATE_OK' : 'PRIVATE_BLOCKED'}
    </p>
  );
}

describe('temporary avatar — 24h frontend contract', () => {
  it('BOOTSTRAP without photo sees the photo/avatar choice', async () => {
    await renderSettled(
      <TemporaryAvatarChoicePanel state={onboarding({ sessionState: 'BOOTSTRAP', temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_AVAILABLE', startedAt: null, expiresAt: null, remainingSeconds: null }) })} value={null} onSelect={() => {}} />,
    );
    expect(screen.getByText('Usar un avatar temporal')).toBeInTheDocument();
    expect(screen.getByText('El avatar temporal está disponible durante tu primera visita (máximo 24 horas).')).toBeInTheDocument();
    expect(screen.getByText('Recargar la página no cuenta como visita nueva.')).toBeInTheDocument();
    expect(screen.getByText('Al regresar en una nueva sesión o vencer el plazo, necesitarás una foto personal para seguir participando.')).toBeInTheDocument();
    expect(screen.getByText('Tu foto personal original queda protegida y los demás la ven difuminada.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Subir mi foto/ })).toHaveAttribute('href', '/incorporacion/foto');
  });

  it('a BOOTSTRAP account without photo reaches the choice through the gate', async () => {
    const available = onboarding({
      sessionState: 'BOOTSTRAP',
      canParticipate: false,
      temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_AVAILABLE', startedAt: null, expiresAt: null, remainingSeconds: null }),
    });
    mockPorts(session('bootstrap'), available);
    await renderSettled(
      <AppProvider>
        <EligibilityGate onboarding>
          <TemporaryAvatarChoicePanel state={available} value={null} onSelect={() => {}} />
        </EligibilityGate>
      </AppProvider>,
    );
    expect(await screen.findByText('Usar un avatar temporal')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('renders 50 temporary avatar variants and lets the user choose one', async () => {
    let selected: number | null = null;
    function Harness() {
      const [value, setValue] = useState<number | null>(null);
      selected = value;
      return <TemporaryAvatarSelector value={value} onSelect={setValue} />;
    }
    await renderSettled(<Harness />);
    expect(screen.getAllByRole('button', { name: /Avatar temporal temp-/ })).toHaveLength(TEMPORARY_AVATAR_VARIANTS);
    fireEvent.click(screen.getByRole('button', { name: 'Avatar temporal temp-17' }));
    await waitFor(() => expect(selected).toBe(17));
    expect(screen.getByRole('button', { name: 'Avatar temporal temp-17' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('TEMPORARY_AVATAR_ACTIVE enters the app from the server sessionState', async () => {
    mockPorts(session('bootstrap'), onboarding({ sessionState: 'ELIGIBLE' }));
    await renderSettled(<AppProvider><EligibilityGate><p>TEMP_ACTIVE_SENTINEL</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('TEMP_ACTIVE_SENTINEL')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalledWith(expect.objectContaining({ to: '/incorporacion' }));
  });

  it('temporary user renders public participation but cannot initiate private contact', async () => {
    await renderSettled(<ParticipationProbe state={onboarding()} />);
    expect(screen.getByText(/PUBLIC_OK/)).toBeInTheDocument();
    expect(screen.getByText(/PRIVATE_BLOCKED/)).toBeInTheDocument();
    expect(participationOf(onboarding()).canInitiatePrivate).toBe(false);
  });

  it('explains the real-photo requirement when private contact is blocked', async () => {
    await renderSettled(<PrivateContactPhotoNotice state={onboarding()} />);
    expect(screen.getByText('Para iniciar conversaciones privadas, completa tu perfil con una foto real.')).toBeInTheDocument();
  });

  it('READ_ONLY can enter and browse without redirect loops', async () => {
    mockPorts(session('read_only'), onboarding({ sessionState: 'READ_ONLY', canParticipate: false, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED', remainingSeconds: 0 }) }));
    await renderSettled(<AppProvider><EligibilityGate><p>READ_ONLY_BROWSE</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('READ_ONLY_BROWSE')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('READ_ONLY can read Principal', async () => {
    mockPorts(session('read_only'), onboarding({ sessionState: 'READ_ONLY', canParticipate: false }));
    await renderSettled(<AppProvider><EligibilityGate><p>PRINCIPAL_FEED</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('PRINCIPAL_FEED')).toBeInTheDocument();
  });

  it('READ_ONLY can read OPIN', async () => {
    mockPorts(session('read_only'), onboarding({ sessionState: 'READ_ONLY', canParticipate: false }));
    await renderSettled(<AppProvider><EligibilityGate><p>OPIN_FEED</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('OPIN_FEED')).toBeInTheDocument();
  });

  it('READ_ONLY cannot send public messages or publish OPIN', async () => {
    const readOnly = onboarding({ sessionState: 'READ_ONLY', canParticipate: false, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED', remainingSeconds: 0 }) });
    await renderSettled(<><ParticipationProbe state={readOnly} /><ReadOnlyNotice state={readOnly} /></>);
    expect(screen.getByText(/PUBLIC_BLOCKED/)).toBeInTheDocument();
    expect(screen.getByText('Sube tu fotografía para seguir participando')).toBeInTheDocument();
    expect(screen.getByText(/no puedes enviar mensajes, publicar, comentar ni iniciar conversaciones privadas/i)).toBeInTheDocument();
  });

  it('READ_ONLY leaves the public composer disabled', async () => {
    const readOnly = onboarding({ sessionState: 'READ_ONLY', canParticipate: false, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED' }) });
    await renderSettled(<Composer onSend={async () => null} disabled={participationOf(readOnly).participationBlocked} />);
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Mensaje' })).toBeDisabled();
  });

  it('READ_ONLY receives the photo CTA', async () => {
    await renderSettled(<ReadOnlyNotice state={onboarding({ sessionState: 'READ_ONLY', canParticipate: false, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED' }) })} />);
    expect(screen.getByRole('link', { name: /Subir mi foto/ })).toHaveAttribute('href', '/incorporacion/foto');
  });

  it('REAL_PHOTO returns the normal eligible UX and shows no temporary timer', async () => {
    const real = onboarding({ sessionState: 'ELIGIBLE', temporaryAvatar: temporary({ photoRequirementState: 'REAL_PHOTO', label: 'REAL_PHOTO', variant: null, remainingSeconds: null }), canParticipate: true, canInitiatePrivate: true });
    mockPorts(session('eligible'), real);
    const { container } = await renderSettled(
      <AppProvider>
        <EligibilityGate><p>NORMAL_ELIGIBLE</p></EligibilityGate>
        <TemporaryAvatarStatus state={real} />
      </AppProvider>,
    );
    expect(await screen.findByText('NORMAL_ELIGIBLE')).toBeInTheDocument();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('LEGACY_UNOWNED never shows a timer', async () => {
    const legacy = temporary({ photoRequirementState: 'LEGACY_UNOWNED', label: 'LEGACY_UNOWNED', variant: null, startedAt: null, expiresAt: null, remainingSeconds: null, canParticipatePublic: false, canInitiatePrivate: false });
    const { container } = await renderSettled(<TemporaryAvatarStatus state={onboarding({ temporaryAvatar: legacy })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('a read-only account on onboarding can reach the photo step without being redirected', async () => {
    mockPorts(session('bootstrap'), onboarding({ sessionState: 'READ_ONLY', canParticipate: false }));
    await renderSettled(<AppProvider><EligibilityGate onboarding><p>ONBOARDING_PHOTO_CHOICE</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('ONBOARDING_PHOTO_CHOICE')).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('maps the server sessionState over a stale bootstrap status', () => {
    expect(effectiveSessionStatus('bootstrap', onboarding({ sessionState: 'READ_ONLY' }))).toBe('read_only');
    expect(effectiveSessionStatus('bootstrap', onboarding({ sessionState: 'ELIGIBLE' }))).toBe('eligible');
    expect(effectiveSessionStatus('bootstrap', onboarding({ sessionState: 'BLOCKED' }))).toBe('blocked');
    expect(effectiveSessionStatus('bootstrap', null)).toBe('bootstrap');
  });

  it('derives participation from the temporary state when flags are absent', () => {
    const expired = onboarding({ sessionState: undefined, canParticipate: undefined, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED' }) });
    const available = onboarding({ sessionState: undefined, canParticipate: undefined, temporaryAvatar: temporary({ photoRequirementState: 'TEMPORARY_AVATAR_AVAILABLE' }) });
    const active = onboarding({ sessionState: undefined, canParticipate: undefined });
    expect(participationOf(expired).canParticipate).toBe(false);
    expect(participationOf(available).canParticipate).toBe(false);
    expect(participationOf(active).canParticipate).toBe(true);
  });

  it('BLOCKED never renders product content', async () => {
    mockPorts(session('blocked'), onboarding({ sessionState: 'BLOCKED', canParticipate: false }));
    await renderSettled(<AppProvider><EligibilityGate><p>BLOCKED_SENTINEL</p></EligibilityGate></AppProvider>);
    expect(await screen.findByText('Tu cuenta está restringida.')).toBeInTheDocument();
    expect(screen.queryByText('BLOCKED_SENTINEL')).not.toBeInTheDocument();
  });
});

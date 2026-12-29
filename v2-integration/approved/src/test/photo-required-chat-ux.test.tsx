import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { failure } from '@/contracts/runtime';
import type { OnboardingState } from '@/contracts/models';
import { Composer } from '@/components/v2/ChatParts';
import { chatPhotoGateOf, PHOTO_REQUIRED_NOTICE } from '@/v2/temporary-avatar';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>{children}</a>
  ),
}));

afterEach(async () => {
  await act(async () => {});
  cleanup();
  vi.restoreAllMocks();
});

function stateOf(overrides: Partial<OnboardingState>): OnboardingState {
  return {
    stage: 'photo',
    canParticipate: false,
    canRetry: true,
    photoVersion: null,
    photoOperationId: null,
    ...overrides,
  } as unknown as OnboardingState;
}

describe('CHACTIVO_GAP006_PHOTO_REQUIRED_CHAT_UX — eligibility gate', () => {
  it('classifies expired temporary avatar as NO_PHOTO with clear notice and CTA', () => {
    const expired = stateOf({
      sessionState: 'READ_ONLY',
      canParticipate: false,
      temporaryAvatar: {
        photoRequirementState: 'TEMPORARY_AVATAR_EXPIRED',
        label: 'TEMPORARY_AVATAR',
        variant: 4,
        startedAt: '2026-12-26T00:00:00.000Z',
        expiresAt: '2026-12-27T00:00:00.000Z',
        remainingSeconds: 0,
        canParticipatePublic: false,
        canInitiatePrivate: false,
      },
    });
    const gate = chatPhotoGateOf(expired, false);
    expect(gate.state).toBe('NO_PHOTO');
    expect(gate.blocked).toBe(true);
    expect(gate.notice?.code).toBe('PHOTO_REQUIRED');
    expect(gate.notice?.title).toBe('Necesitas una fotografía para participar');
    expect(gate.notice?.ctaLabel).toBe('Subir mi fotografía');
    expect(gate.notice?.ctaTo).toBe('/incorporacion/foto');
  });

  it('classifies account without photo as NO_PHOTO', () => {
    const noPhoto = stateOf({ stage: 'photo', canParticipate: false, photoVersion: null });
    const gate = chatPhotoGateOf(noPhoto, true);
    expect(gate.state).toBe('NO_PHOTO');
    expect(gate.blocked).toBe(true);
    expect(gate.notice).toEqual(PHOTO_REQUIRED_NOTICE);
  });

  it('allows TEMPORARY_AVATAR_ACTIVE and REAL_PHOTO without blocking notice', () => {
    const tempActive = stateOf({
      stage: 'complete',
      sessionState: 'ELIGIBLE',
      canParticipate: true,
      temporaryAvatar: {
        photoRequirementState: 'TEMPORARY_AVATAR_ACTIVE',
        label: 'TEMPORARY_AVATAR',
        variant: 7,
        startedAt: '2026-12-28T10:00:00.000Z',
        expiresAt: '2026-12-29T10:00:00.000Z',
        remainingSeconds: 3600,
        canParticipatePublic: true,
        canInitiatePrivate: false,
      },
    });
    expect(chatPhotoGateOf(tempActive, true)).toEqual({
      state: 'TEMPORARY_AVATAR_ACTIVE',
      blocked: false,
      notice: null,
    });

    const realPhoto = stateOf({
      stage: 'complete',
      sessionState: 'ELIGIBLE',
      canParticipate: true,
      photoVersion: '11111111-1111-4111-8111-111111111111',
      temporaryAvatar: {
        photoRequirementState: 'REAL_PHOTO',
        label: 'REAL_PHOTO',
        variant: null,
        startedAt: null,
        expiresAt: null,
        remainingSeconds: null,
        canParticipatePublic: true,
        canInitiatePrivate: true,
      },
    });
    expect(chatPhotoGateOf(realPhoto, true)).toEqual({
      state: 'REAL_PHOTO',
      blocked: false,
      notice: null,
    });
  });
});

describe('CHACTIVO_GAP006_PHOTO_REQUIRED_CHAT_UX — Composer UX', () => {
  it('shows notice before typing, re-announces on blocked attempt, links CTA, and never invokes onSend', () => {
    const onSend = vi.fn(async () => null);
    render(<Composer onSend={onSend} disabled photoRequiredNotice={PHOTO_REQUIRED_NOTICE} />);

    // Shown BEFORE user tries to write or send
    expect(screen.getByText('Necesitas una fotografía para participar')).toBeInTheDocument();
    expect(screen.getByText('Sube una fotografía de perfil para poder escribir y enviar mensajes en el chat.')).toBeInTheDocument();
    const cta = screen.getByRole('link', { name: /Subir mi fotografía/i });
    expect(cta).toHaveAttribute('href', '/incorporacion/foto');

    const textarea = screen.getByLabelText('Mensaje');
    const submitBtn = screen.getByRole('button', { name: 'Enviar' });
    expect(textarea).toBeDisabled();
    expect(submitBtn).toBeDisabled();

    // Attempt to interact with composer capsule -> escalates to role="alert"
    fireEvent.click(textarea.closest('[data-composer-capsule]')!);
    expect(screen.getByRole('alert')).toHaveAttribute('data-photo-error-code', 'PHOTO_REQUIRED');
    expect(screen.getByRole('alert')).toHaveAttribute('data-blocked-attempts', '1');

    // Attempt to submit form -> stays blocked, onSend never called
    fireEvent.submit(textarea.closest('form')!);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('preserves user draft on server ONBOARDING_REQUIRED, normalizes to PHOTO_REQUIRED, and reactivates when real photo is READY', async () => {
    const onSend = vi
      .fn()
      .mockResolvedValueOnce(failure('ONBOARDING_REQUIRED'))
      .mockResolvedValueOnce(null);

    const { rerender } = render(<Composer onSend={onSend} disabled={false} photoRequiredNotice={null} />);

    const textarea = screen.getByLabelText('Mensaje') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Hola comunidad desde Principal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));

    // Normalized to PHOTO_REQUIRED contextual notice, draft preserved
    await waitFor(() => expect(screen.getByText('Necesitas una fotografía para participar')).toBeInTheDocument());
    expect(textarea.value).toBe('Hola comunidad desde Principal');
    expect(screen.getByRole('link', { name: /Subir mi fotografía/i })).toHaveAttribute('href', '/incorporacion/foto');

    // Simulate photo becoming READY -> notice clears and composer reactivates with draft preserved
    rerender(<Composer onSend={onSend} disabled={false} photoRequiredNotice={PHOTO_REQUIRED_NOTICE} />);
    rerender(<Composer onSend={onSend} disabled={false} photoRequiredNotice={null} />);

    await waitFor(() => expect(screen.queryByText('Necesitas una fotografía para participar')).not.toBeInTheDocument());
    expect(textarea).not.toBeDisabled();
    expect(textarea.value).toBe('Hola comunidad desde Principal');

    // Eligible user sends preserved draft successfully
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(textarea.value).toBe(''));
  });
});

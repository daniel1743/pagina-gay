import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import type { OnboardingState } from '@/contracts/models';
import {
  TEMPORARY_AVATAR_VARIANTS,
  compactRemainingTimeLabel,
  temporaryAvatarImageSrc,
} from '@/v2/temporary-avatar';
import {
  TemporaryAvatarChoicePanel,
  TemporaryAvatarStatus,
  TemporaryAvatarVisual,
} from '@/components/v2/TemporaryAvatar';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
      <a href={to || href || '#'} {...props}>{children}</a>
    ),
  };
});

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

const PUBLIC_AVATARS = join(__dirname, '..', '..', 'public', 'temporary-avatars');

const baseOnboarding = (photoRequirementState: NonNullable<OnboardingState['temporaryAvatar']>['photoRequirementState'], remainingSeconds: number | null = 86000): OnboardingState => ({
  stage: 'photo',
  requirements: [],
  photoOperationId: null,
  photoVersion: null,
  canRetry: false,
  canComplete: false,
  error: null,
  temporaryAvatar: {
    photoRequirementState,
    label: 'TEMPORARY_AVATAR',
    variant: 7,
    startedAt: '2026-12-23T10:00:00Z',
    expiresAt: '2026-12-24T10:00:00Z',
    remainingSeconds,
    canParticipatePublic: photoRequirementState === 'TEMPORARY_AVATAR_ACTIVE',
    canInitiatePrivate: false,
  },
});

describe('CHACTIVO_V2_R19_PHOTO_MOBILE_RECOVERY · retratos IA aprobados y UX mobile-first', () => {
  it('recupera_los_60_retratos_originales_y_mapea_todas_las_50_variantes_a_webp_reales', () => {
    const files = readdirSync(PUBLIC_AVATARS).filter((f) => /^avatar-temporal-\d{3}\.webp$/.test(f));
    expect(files.length).toBe(60);
    for (let v = 1; v <= TEMPORARY_AVATAR_VARIANTS; v += 1) {
      const src = temporaryAvatarImageSrc(v);
      expect(src).toBe(`/temporary-avatars/avatar-temporal-${String(v).padStart(3, '0')}.webp`);
      expect(existsSync(join(PUBLIC_AVATARS, `avatar-temporal-${String(v).padStart(3, '0')}.webp`))).toBe(true);
    }
  });

  it('TemporaryAvatarVisual_renderiza_retrato_webp_y_no_figuras_geometricas_svg', () => {
    const view = render(<TemporaryAvatarVisual variant={12} size="lg" />);
    const img = view.container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('/temporary-avatars/avatar-temporal-012.webp');
    expect(view.container.querySelector('svg')).toBeNull();
  });

  it('TemporaryAvatarChoicePanel_coloca_Subir_mi_fotografia_primero_y_avatar_temporal_segundo', () => {
    const view = render(
      <TemporaryAvatarChoicePanel
        state={baseOnboarding('TEMPORARY_AVATAR_AVAILABLE', null)}
        value={5}
        onSelect={() => {}}
      />,
    );
    const headings = [...view.container.querySelectorAll('h2')].map((h) => h.textContent?.trim());
    expect(headings).toEqual(['Subir mi fotografía', 'Usar un avatar temporal']);
    expect(view.container.textContent).toContain('no corresponden a perfiles reales');
  });

  it('TemporaryAvatarStatus_usa_contador_compacto_y_omite_boton_redundante_con_hideUploadLink', () => {
    expect(compactRemainingTimeLabel(23 * 3600 + 5 * 60)).toBe('23h 05m');
    expect(compactRemainingTimeLabel(45 * 60)).toBe('45 min');
    expect(compactRemainingTimeLabel(30)).toBe('< 1 min');
    expect(compactRemainingTimeLabel(0)).toBe('Vencido');

    const activeView = render(<TemporaryAvatarStatus state={baseOnboarding('TEMPORARY_AVATAR_ACTIVE', 23 * 3600 + 15 * 60)} hideUploadLink />);
    expect(activeView.container.textContent).toContain('23h 15m');
    expect(activeView.container.textContent).not.toContain('Tu avatar temporal ha terminado');
    expect(activeView.container.querySelector('a')).toBeNull();
    cleanup();

    const expiredView = render(<TemporaryAvatarStatus state={baseOnboarding('TEMPORARY_AVATAR_EXPIRED', 0)} hideUploadLink />);
    expect(expiredView.container.textContent).toContain('Tu avatar temporal ha terminado');
    expect(expiredView.container.textContent).not.toContain('23h');
    expect(expiredView.container.querySelector('a')).toBeNull();
  });

  it('TemporaryAvatarStatus_no_renderiza_nada_cuando_ya_hay_foto_real', () => {
    const view = render(<TemporaryAvatarStatus state={baseOnboarding('REAL_PHOTO', null)} />);
    expect(view.container.textContent).toBe('');
    expect(screen.queryByRole('status')).toBeNull();
  });
});

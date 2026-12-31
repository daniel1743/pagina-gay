import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { ProfileVM } from '@/contracts/models';
import { renderSettled } from './render-settled';
import { ProfileHeader } from '@/components/v2/ProfileHeader';
import { ROLE_STICKERS, RoleStickerBadge, resolveRoleSticker } from '@/components/v2/RoleStickerBadge';

vi.mock('@/components/v2/views', () => ({
  PhotoAvatar: ({ name }: { name: string }) => <div data-testid="mock-blurred-avatar">{name}</div>,
}));

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

function makeProfile(overrides: Partial<ProfileVM> = {}): ProfileVM {
  return {
    id: 'user-1',
    displayName: 'Matías Valdés',
    bio: 'Perfil de prueba',
    city: 'Providencia',
    photo: { kind: 'none', alt: 'Matías Valdés', photoVersion: null },
    presence: 'online',
    canOpenProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    canBlock: false,
    canReport: false,
    roleBadge: null,
    ...overrides,
  };
}

describe('CHACTIVO_ROLE_STICKERS_PROFILE_PLACEMENT_R3 · Stickers de rol en encabezados de perfil', () => {
  it('mapea exactamente los 5 roles a los PNG separados por Codex y confirma que existen en public/stickers/v1/roles/', () => {
    const cases: Array<[string, string, string]> = [
      ['activo', '/stickers/v1/roles/role-activo.png', 'Activo'],
      ['pasivo', '/stickers/v1/roles/role-pasivo.png', 'Pasivo'],
      ['versatil', '/stickers/v1/roles/role-versatil.png', 'Versátil'],
      ['versatil_activo', '/stickers/v1/roles/role-versatil-activo.png', 'Versátil activo'],
      ['Vers. activo', '/stickers/v1/roles/role-versatil-activo.png', 'Versátil activo'],
      ['versatil_pasivo', '/stickers/v1/roles/role-versatil-pasivo.png', 'Versátil pasivo'],
      ['Vers. pasivo', '/stickers/v1/roles/role-versatil-pasivo.png', 'Versátil pasivo'],
    ];

    expect(Object.keys(ROLE_STICKERS)).toHaveLength(5);
    for (const [role, expectedPath, expectedLabel] of cases) {
      const resolved = resolveRoleSticker(role);
      expect(resolved).not.toBeNull();
      expect(resolved?.assetPath).toBe(expectedPath);
      expect(resolved?.displayName).toBe(expectedLabel);
      expect(existsSync(join(process.cwd(), 'public', expectedPath))).toBe(true);
    }

    // No inventa roles adicionales
    expect(resolveRoleSticker('otro_rol')).toBeNull();
    expect(resolveRoleSticker('')).toBeNull();
    expect(resolveRoleSticker(null)).toBeNull();
  });

  it('coloca el sticker junto al nombre en ProfileHeader ("Ver como otros") con 36px desktop / 32px móvil, etiqueta discreta, transparencia y sin tapar el avatar', async () => {
    const { container } = await renderSettled(
      <ProfileHeader p={makeProfile({ roleBadge: 'Versátil activo' })} />,
    );

    const img = screen.getByRole('img', { name: 'Insignia de rol Versátil activo' });
    expect(img).toHaveAttribute('src', '/stickers/v1/roles/role-versatil-activo.png');
    expect(img).not.toHaveAttribute('title');
    const badge = container.querySelector('[data-role-sticker-badge="versatil_activo"]');
    expect(badge).toHaveAttribute('aria-label', 'Insignia de rol Versátil activo');
    expect(badge).not.toHaveAttribute('title');
    expect(img.className).toContain('h-8');
    expect(img.className).toContain('w-8');
    expect(img.className).toContain('sm:h-9');
    expect(img.className).toContain('sm:w-9');
    expect(img.className).toContain('bg-transparent');
    expect(img.className).toContain('border-0');
    expect(img.className).toContain('group-hover:scale-[1.4]');
    expect(img.className).toContain('group-active:scale-[1.4]');
    expect(img.className).toContain('group-focus:scale-[1.4]');

    // Etiqueta textual discreta junto al sticker
    const label = container.querySelector('[data-role-sticker-label]');
    expect(label?.textContent).toBe('Versátil activo');

    // Ubicado junto al nombre (gap-2 = 8px, flex-wrap para fallback debajo en móvil), NO dentro del avatar
    const nameRow = container.querySelector('[data-profile-name-row]');
    expect(nameRow?.className).toContain('gap-2');
    expect(nameRow?.className).toContain('flex-wrap');
    expect(nameRow?.contains(img)).toBe(true);
    expect(nameRow?.contains(label as Node)).toBe(true);
    expect(screen.getByTestId('mock-blurred-avatar').contains(img)).toBe(false);
  });

  it('no renderiza ningún sticker cuando no existe rol (fallback sin rol)', async () => {
    const { container } = await renderSettled(<ProfileHeader p={makeProfile({ roleBadge: null })} />);
    expect(container.querySelector('[data-role-sticker]')).toBeNull();

    const emptyStandalone = await renderSettled(<RoleStickerBadge role={undefined} />);
    expect(emptyStandalone.container.querySelector('[data-role-sticker]')).toBeNull();
  });
});

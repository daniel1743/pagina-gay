import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import type { EntryProfileVM, ProfileVM } from '@/contracts/models';
import { renderSettled } from './render-settled';
import { ProfileHeader } from '@/components/v2/ProfileHeader';
import { RoleStickerBadge } from '@/components/v2/RoleStickerBadge';
import {
  COMING_SOON_MESSAGE,
  COMING_SOON_TITLE,
  ProfileDetailsSections,
  ProfilePublicActions,
  resolvePreferenceLabels,
  resolveProfileTags,
} from '@/components/v2/ProfileDetailsSections';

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
    displayName: 'Daniel',
    bio: 'Amante del café y buenas conversaciones.',
    city: 'Providencia (CUT 13123)',
    photo: { kind: 'none', alt: 'Daniel', photoVersion: null },
    presence: 'online',
    canOpenProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    canBlock: false,
    canReport: false,
    isNew: true,
    roleBadge: 'Vers. pasivo',
    ...overrides,
  };
}

describe('CHACTIVO_PROFILE_PUBLIC_PRESENTATION_R2 · Presentación de perfil propio y público', () => {
  it('muestra Sobre mí, Preferencias y Etiquetas solo con datos reales y preserva el sticker aprobado', async () => {
    const entryProfile: EntryProfileVM = {
      role: 'versatil_pasivo',
      practices: ['solo_penetracion', 'conversacion_previa', 'valor_desconocido'],
      orientation: 'Gay',
      genderIdentity: 'Hombre cis',
      shareRoleBadge: true,
    };

    const { container } = await renderSettled(
      <div>
        <ProfileHeader p={makeProfile()} />
        <ProfileDetailsSections
          bio="Amante del café y buenas conversaciones."
          city="Providencia (CUT 13123)"
          presence="online"
          isNew
          entryProfile={entryProfile}
          isOwnProfile
        />
      </div>,
    );

    // Sticker aprobado preservado (36px/32px, sin tooltip, con alt y aria-label)
    const img = screen.getByRole('img', { name: 'Insignia de rol Versátil pasivo' });
    expect(img).toHaveAttribute('src', '/stickers/v1/roles/role-versatil-pasivo.png');
    expect(img).not.toHaveAttribute('title');
    expect(img.className).toContain('h-8');
    expect(img.className).toContain('sm:h-9');

    // Comuna limpia sin CUT ni dirección exacta
    expect(screen.getAllByText('Providencia').length).toBeGreaterThanOrEqual(1);
    expect(container.textContent).not.toContain('CUT 13123');

    // Secciones Sobre mí, Preferencias y Etiquetas
    expect(screen.getByRole('heading', { name: 'Sobre mí' })).toBeInTheDocument();
    expect(screen.getByText('Amante del café y buenas conversaciones.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Preferencias' })).toBeInTheDocument();
    expect(screen.getByText('Solo penetración')).toBeInTheDocument();
    expect(screen.getByText('Conversación previa')).toBeInTheDocument();
    expect(container.textContent).not.toContain('valor_desconocido');
    expect(screen.getByRole('heading', { name: 'Etiquetas' })).toBeInTheDocument();
    expect(screen.getByText('En línea')).toBeInTheDocument();
    expect(screen.getByText('Nuevo')).toBeInTheDocument();
    expect(screen.getByText('Gay')).toBeInTheDocument();
    expect(screen.getByText('Hombre cis')).toBeInTheDocument();
  });

  it('muestra los 5 botones en perfil ajeno (3 principales + 2 de seguridad en menú) con aviso "Disponible próximamente"', async () => {
    await renderSettled(<ProfileHeader p={makeProfile()} actions={<ProfilePublicActions />} />);

    // Acciones principales
    const inboxBtn = screen.getByRole('button', { name: 'Enviar al Inbox' });
    const favBtn = screen.getByRole('button', { name: 'Agregar a favoritos' });
    const friendBtn = screen.getByRole('button', { name: 'Solicitar amistad' });
    expect(inboxBtn).toHaveAttribute('aria-disabled', 'true');
    expect(favBtn).toHaveAttribute('aria-disabled', 'true');
    expect(friendBtn).toHaveAttribute('aria-disabled', 'true');

    // Al pulsar acción primaria muestra aviso elegante sin errores técnicos
    fireEvent.click(inboxBtn);
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain(COMING_SOON_TITLE);
    expect(notice.textContent).toContain(COMING_SOON_MESSAGE);
    expect(notice.textContent).toContain('Enviar al Inbox');

    // Menú secundario de seguridad contiene Reportar y Bloquear
    const menuTrigger = screen.getByRole('button', { name: 'Más opciones de seguridad' });
    fireEvent.click(menuTrigger);
    const reportItem = screen.getByRole('menuitem', { name: 'Reportar' });
    const blockItem = screen.getByRole('menuitem', { name: 'Bloquear' });
    expect(reportItem).toBeInTheDocument();
    expect(blockItem).toBeInTheDocument();

    fireEvent.click(blockItem);
    expect(screen.getByRole('status').textContent).toContain(COMING_SOON_TITLE);
    expect(screen.getByRole('status').textContent).toContain('Bloquear');
  });

  it('muestra estados vacíos elegantes en perfil propio cuando faltan datos', async () => {
    await renderSettled(<ProfileDetailsSections bio={null} entryProfile={null} isOwnProfile />);

    expect(screen.getByRole('heading', { name: 'Sobre mí' })).toBeInTheDocument();
    expect(screen.getByText(/Aún no has agregado una descripción/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Preferencias' })).toBeInTheDocument();
    expect(screen.getByText(/Aún no has indicado preferencias/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Etiquetas' })).toBeInTheDocument();
  });

  it('oculta secciones vacías en perfil ajeno para no inventar datos inexistentes ni dejar espacios vacíos', async () => {
    const { container } = await renderSettled(
      <ProfileDetailsSections bio="   " city={null} presence="offline" isNew={false} entryProfile={null} isOwnProfile={false} />,
    );
    expect(container.querySelector('[data-profile-details-sections]')).toBeNull();
  });

  it('omite "Prefiero no indicar", resuelve preferencias ampliadas y etiquetas seleccionadas sin duplicar', () => {
    const tags = resolveProfileTags({
      presence: 'online',
      isNew: false,
      city: 'Providencia (CUT 13123)',
      selectedTags: ['anfitrion', 'discreto', 'gamer', 'cuero'],
      entryProfile: {
        role: 'versatil_pasivo',
        practices: [],
        orientation: 'Gay',
        genderIdentity: 'Prefiero no indicar',
        shareRoleBadge: true,
      },
    });
    expect(tags.map((t) => t.label)).toEqual([
      'En línea',
      'Anfitrión',
      'Discreto',
      'Gamer',
      'Cuero',
      'Gay',
    ]);
    expect(tags.map((t) => t.label)).not.toContain('Providencia');
    expect(
      resolvePreferenceLabels(['besos_caricias', 'besos_caricias', 'amigos_con_derecho', 'sexo_mas_seguro', 'a_pelo', 'juego_de_roles']),
    ).toEqual(['Besos y caricias', 'Amigos con derecho', 'Sexo más seguro', 'A pelo', 'Juego de roles']);
  });

  it('renderiza RoleStickerBadge en modo quickView 50% más grande (54px desktop / 48px móvil) sin tooltip', async () => {
    const { container } = await renderSettled(<RoleStickerBadge role="Vers. activo" size="quickView" />);
    const img = screen.getByRole('img', { name: 'Insignia de rol Versátil activo' });
    expect(img).toHaveAttribute('width', '54');
    expect(img).toHaveAttribute('height', '54');
    expect(img).not.toHaveAttribute('title');
    expect(img.className).toContain('h-12');
    expect(img.className).toContain('w-12');
    expect(img.className).toContain('sm:h-[54px]');
    expect(img.className).toContain('sm:w-[54px]');
    expect(container.querySelector('[data-role-sticker-size="quickView"]')).not.toBeNull();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import type { EntryProfileVM, ProfileVM } from '@/contracts/models';
import { renderSettled } from './render-settled';
import { ProfileHeader } from '@/components/v2/ProfileHeader';
import {
  ProfileDetailsSections,
  ProfileDiscreteTags,
  resolvePreferenceLabels,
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

describe('CHACTIVO_PROFILE_ENRICHMENT_VISUAL_R1 · Enriquecimiento visual del perfil', () => {
  it('muestra Sobre mí y Preferencias solo con datos reales existentes y preserva el sticker aprobado', async () => {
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
        <ProfileDetailsSections bio="Amante del café y buenas conversaciones." entryProfile={entryProfile} isOwnProfile />
      </div>,
    );

    // Sticker aprobado preservado (36px/32px, sin tooltip, con alt y aria-label)
    const img = screen.getByRole('img', { name: 'Insignia de rol Versátil pasivo' });
    expect(img).toHaveAttribute('src', '/stickers/v1/roles/role-versatil-pasivo.png');
    expect(img).not.toHaveAttribute('title');
    expect(img.className).toContain('h-8');
    expect(img.className).toContain('sm:h-9');

    // Comuna limpia sin CUT ni dirección exacta
    expect(screen.getByText('Providencia')).toBeInTheDocument();
    expect(container.textContent).not.toContain('CUT 13123');

    // Sección Sobre mí y Preferencias reales
    expect(screen.getByRole('heading', { name: 'Sobre mí' })).toBeInTheDocument();
    expect(screen.getByText('Amante del café y buenas conversaciones.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Preferencias' })).toBeInTheDocument();
    expect(screen.getByText('Solo penetración')).toBeInTheDocument();
    expect(screen.getByText('Conversación previa')).toBeInTheDocument();
    expect(container.textContent).not.toContain('valor_desconocido');

    // Sin botones de Fase 2 (amistad, me gusta, enviar mensaje)
    expect(screen.queryByText(/solicitar amistad/i)).toBeNull();
    expect(screen.queryByText(/me gusta/i)).toBeNull();
    expect(screen.queryByText(/enviar un mensaje/i)).toBeNull();
  });

  it('muestra estados vacíos limpios en perfil propio cuando no existen bio ni preferencias', async () => {
    await renderSettled(<ProfileDetailsSections bio={null} entryProfile={null} isOwnProfile />);

    expect(screen.getByRole('heading', { name: 'Sobre mí' })).toBeInTheDocument();
    expect(screen.getByText(/Aún no has agregado una descripción/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Preferencias' })).toBeInTheDocument();
    expect(screen.getByText(/Aún no has indicado preferencias/i)).toBeInTheDocument();
  });

  it('oculta secciones vacías en "Ver como otros" para no inventar datos inexistentes', async () => {
    const { container } = await renderSettled(<ProfileDetailsSections bio="   " entryProfile={null} isOwnProfile={false} />);
    expect(container.querySelector('[data-profile-details-sections]')).toBeNull();
  });

  it('renderiza etiquetas visuales discretas solo para valores existentes y omite "Prefiero no indicar"', async () => {
    const { container } = await renderSettled(
      <ProfileDiscreteTags
        presence="online"
        isNew
        entryProfile={{
          role: 'versatil_pasivo',
          practices: [],
          orientation: 'Gay',
          genderIdentity: 'Prefiero no indicar',
          shareRoleBadge: true,
        }}
      />,
    );

    expect(screen.getByText('En línea')).toBeInTheDocument();
    expect(screen.getByText('Nuevo')).toBeInTheDocument();
    expect(screen.getByText('Gay')).toBeInTheDocument();
    expect(container.textContent).not.toContain('Prefiero no indicar');
    expect(resolvePreferenceLabels(['besos_caricias', 'besos_caricias'])).toEqual(['Besos y caricias']);
  });
});

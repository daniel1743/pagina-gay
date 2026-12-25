import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import type { OwnProfileVM, Result } from '@/contracts/models';
import type { Ports } from '@/contracts/ports';
import { Textarea } from '@/components/v2/ui/Textarea';
import { Checkbox } from '@/components/v2/ui/FormControls';
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs';
import { Menu } from '@/components/v2/ui/Menu';
import { Modal } from '@/components/v2/ui/Modal';
import { ConfirmDialog } from '@/components/v2/ui/ConfirmDialog';
import { EssenceComposer } from '@/components/v2/Essences';
import { Route as perfilRoute } from '@/routes/_app/perfil';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => options,
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

// ---------------------------------------------------------------- J1 Textarea

describe('J1 · Textarea associates its error', () => {
  it('textarea_links_its_error_message', async () => {
    await renderSettled(<Textarea label="Biografía" error="Escribe una biografía más corta" />);
    const field = screen.getByLabelText('Biografía');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    const message = screen.getByRole('alert');
    expect(message).toHaveTextContent('Escribe una biografía más corta');
    expect(message.id).toBeTruthy();
    expect(field).toHaveAttribute('aria-describedby', message.id);
  });

  it('textarea_without_error_is_valid_and_links_its_hint', async () => {
    await renderSettled(<Textarea label="Nota" hint="Máximo 300 caracteres" />);
    const field = screen.getByLabelText('Nota');
    expect(field).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const describedBy = field.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent('Máximo 300 caracteres');
  });

  it('textarea_ids_are_stable_and_never_duplicated', async () => {
    await renderSettled(
      <>
        <Textarea id="opin-body" label="Opinión" error="Falta texto" />
        <Textarea label="Otra nota" error="Falta texto" />
      </>,
    );
    const [first, second] = screen.getAllByRole('textbox') as [HTMLTextAreaElement, HTMLTextAreaElement];
    expect(first.id).toBe('opin-body');
    expect(first).toHaveAttribute('aria-describedby', 'opin-body-error');
    const ids = [first.id, second.id, ...screen.getAllByRole('alert').map((m) => m.id)];
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('textarea_keeps_a_caller_provided_aria_describedby', async () => {
    await renderSettled(
      <>
        <p id="external-help">Ayuda externa</p>
        <Textarea label="Respuesta" aria-describedby="external-help" error="Falta texto" />
      </>,
    );
    const field = screen.getByLabelText('Respuesta');
    const ids = (field.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
    expect(ids).toContain('external-help');
    expect(ids).toContain(field.id + '-error');
  });

  it('textarea_keeps_the_character_counter', async () => {
    await renderSettled(<Textarea label="Publicación" value="abc" onChange={() => {}} maxLength={10} showCount />);
    expect(screen.getByText('3/10')).toBeInTheDocument();
  });
});

// ------------------------------------------------------- J2 Checkbox de edad

describe('J2 · Age checkbox announces its error', () => {
  it('age_checkbox_error_is_textual_and_programmatically_linked', async () => {
    await renderSettled(<Checkbox checked={false} onChange={() => {}} error>Tengo 18 años o más y acepto las condiciones</Checkbox>);
    const box = screen.getByRole('checkbox', { name: /Tengo 18 años o más/ });
    expect(box).toHaveAttribute('aria-invalid', 'true');
    const message = screen.getByRole('alert');
    expect(message).toHaveTextContent('Marca esta casilla para continuar.');
    expect(box).toHaveAttribute('aria-describedby', message.id);
  });

  it('age_checkbox_accepts_an_explicit_message', async () => {
    await renderSettled(<Checkbox checked={false} onChange={() => {}} error errorMessage="Debes tener 18 años o más">Edad</Checkbox>);
    expect(screen.getByRole('alert')).toHaveTextContent('Debes tener 18 años o más');
  });

  it('age_checkbox_without_error_has_no_message_or_invalid_state', async () => {
    await renderSettled(<Checkbox checked onChange={() => {}}>Tengo 18 años o más</Checkbox>);
    const box = screen.getByRole('checkbox');
    expect(box).not.toHaveAttribute('aria-invalid');
    expect(box).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

// ------------------------------------------------------------ J3 Segmented

describe('J3 · Segmented filters are toggle groups, not fake tabs', () => {
  function Filter() {
    const [value, setValue] = useState<'incoming' | 'outgoing'>('incoming');
    return (
      <SegmentedTabs
        ariaLabel="Dirección"
        value={value}
        onChange={setValue}
        items={[{ id: 'incoming', label: 'Recibidas' }, { id: 'outgoing', label: 'Enviadas' }]}
      />
    );
  }

  it('segmented_filter_exposes_group_semantics_without_tab_roles', async () => {
    await renderSettled(<Filter />);
    const group = screen.getByRole('group', { name: 'Dirección' });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(within(group).queryAllByRole('tab')).toHaveLength(0);
    expect(within(group).getByRole('button', { name: 'Recibidas' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: 'Enviadas' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('segmented_filter_still_switches_and_keeps_native_keyboard_order', async () => {
    await renderSettled(<Filter />);
    const group = screen.getByRole('group', { name: 'Dirección' });
    fireEvent.click(within(group).getByRole('button', { name: 'Enviadas' }));
    expect(within(group).getByRole('button', { name: 'Enviadas' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group).getByRole('button', { name: 'Recibidas' })).toHaveAttribute('aria-pressed', 'false');
    // No roving tabindex: every option is reachable with Tab.
    expect(within(group).getAllByRole('button').every((b) => b.tabIndex === 0)).toBe(true);
  });

  it('profile_tabs_are_a_group_too', async () => {
    const profile: OwnProfileVM = {
      id: 'test-profile', displayName: 'Nombre de prueba', bio: null, city: null,
      photo: { kind: 'none', alt: '', photoVersion: null }, presence: 'offline',
      canOpenProfile: false, canRequestPrivateChat: false, canStartPrivateChat: false, canBlock: false, canReport: false,
      canEdit: true, onboarding: { stage: 'complete', requirements: [], photoOperationId: null, photoVersion: null, canRetry: false, canComplete: false, error: null },
    };
    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'profile.getOwn') return { ok: true, data: profile } as Result<never>;
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);
    const PerfilPage = (perfilRoute as unknown as { component: React.ComponentType }).component;
    await renderSettled(<AppProvider><PerfilPage /></AppProvider>);
    const group = await screen.findByRole('group', { name: 'Contenido del perfil' });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'Fotos' })).toHaveAttribute('aria-pressed', 'true');
    // En MVP las pestañas sin contrato quedan ocultas (ver settings-legal-reconciliation).
    expect(within(group).queryByRole('button', { name: 'Comentarios' })).toBeNull();
  });
});

// ----------------------------------------------------------------- J4 Menu

describe('J4 · Menu returns focus to its trigger', () => {
  function Harness({ onSelect = () => {} }: { onSelect?: () => void }) {
    return <Menu label="Opciones" items={[{ label: 'Editar', onSelect }, 'separator', { label: 'Eliminar', onSelect, tone: 'danger' }]} />;
  }

  it('menu_returns_focus_to_the_trigger_on_escape', async () => {
    await renderSettled(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Opciones' });
    fireEvent.click(trigger);
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Editar' })).toHaveFocus());
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('menu_returns_focus_to_the_trigger_after_a_selection', async () => {
    const onSelect = vi.fn();
    await renderSettled(<Harness onSelect={onSelect} />);
    const trigger = screen.getByRole('button', { name: 'Opciones' });
    fireEvent.click(trigger);
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Editar' })).toHaveFocus());
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Editar' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it('menu_does_not_steal_focus_when_closed_from_outside', async () => {
    await renderSettled(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Opciones' });
    fireEvent.click(trigger);
    const menu = await screen.findByRole('menu');
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Editar' })).toHaveFocus());
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(trigger).not.toHaveFocus();
  });
});

// ---------------------------------------------------------------- J5 Modal

describe('J5 · Modal owns focus and the background', () => {
  function Harness({ initialOpen, onClose }: { initialOpen: boolean; onClose?: () => void }) {
    const [open, setOpen] = useState(initialOpen);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Abrir modal</button>
        <Modal open={open} onClose={() => { setOpen(false); onClose?.(); }} title="Editar perfil" description="Cambia tu nombre visible.">
          <input aria-label="Nombre" />
          <button type="button">Guardar</button>
        </Modal>
      </>
    );
  }

  it('modal_links_its_description', async () => {
    await renderSettled(<Harness initialOpen />);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    expect(document.getElementById(labelledBy!)).toHaveTextContent('Editar perfil');
    const describedBy = dialog.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent('Cambia tu nombre visible.');
  });

  it('modal_keeps_focus_inside_and_wraps', async () => {
    await renderSettled(<Harness initialOpen />);
    const dialog = await screen.findByRole('dialog');
    const name = within(dialog).getByLabelText('Nombre');
    const closeBtn = within(dialog).getByRole('button', { name: 'Cerrar' });
    const save = within(dialog).getByRole('button', { name: 'Guardar' });
    await waitFor(() => expect(name).toHaveFocus());

    save.focus();
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(closeBtn).toHaveFocus();

    closeBtn.focus();
    fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true });
    expect(save).toHaveFocus();
  });

  it('modal_pulls_focus_back_when_it_started_outside', async () => {
    await renderSettled(<Harness initialOpen />);
    const dialog = await screen.findByRole('dialog');
    const opener = screen.getByText('Abrir modal');
    act(() => { opener.focus(); });
    expect(dialog.contains(document.activeElement)).toBe(false);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(within(dialog).getByRole('button', { name: 'Cerrar' })).toHaveFocus();
  });

  it('modal_makes_the_background_inert_and_restores_it', async () => {
    const opener = (await renderSettled(<Harness initialOpen={false} />)).container.querySelector('button')!;
    expect(opener.closest('[inert]')).toBeNull();
    fireEvent.click(opener);
    const dialog = await screen.findByRole('dialog');
    expect(dialog.closest('[inert]')).toBeNull();
    expect(opener.closest('[inert]')).not.toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener.closest('[inert]')).toBeNull();
  });

  it('modal_returns_focus_to_its_opener_on_close', async () => {
    const view = await renderSettled(<Harness initialOpen={false} />);
    const opener = view.container.querySelector('button')!;
    opener.focus();
    fireEvent.click(opener);
    await screen.findByRole('dialog');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it('modal_closes_on_escape', async () => {
    const onClose = vi.fn();
    await renderSettled(<Harness initialOpen onClose={onClose} />);
    await screen.findByRole('dialog');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('stacked_modals_only_leave_the_top_one_interactive', async () => {
    function Stack({ top, onCloseTop }: { top: boolean; onCloseTop: () => void }) {
      return (
        <>
          <button type="button">Abrir modal</button>
          <Modal open onClose={() => {}} title="Primer diálogo" description="Primero."><button type="button">Uno</button></Modal>
          <Modal open={top} onClose={onCloseTop} title="Segundo diálogo" description="Segundo."><button type="button">Dos</button></Modal>
        </>
      );
    }
    const view = await renderSettled(<Stack top onCloseTop={() => {}} />);
    const opener = view.container.querySelector('button')!;
    const dialogs = await screen.findAllByRole('dialog');
    const [first, second] = dialogs as [HTMLElement, HTMLElement];
    expect(first.closest('[inert]')).not.toBeNull();
    expect(second.closest('[inert]')).toBeNull();
    expect(opener.closest('[inert]')).not.toBeNull();

    view.rerender(<Stack top={false} onCloseTop={() => {}} />);
    await waitFor(() => expect(first.closest('[inert]')).toBeNull());
    expect(opener.closest('[inert]')).not.toBeNull();
  });

  it('confirm_dialog_consumer_keeps_its_description_linked', async () => {
    await renderSettled(
      <ConfirmDialog open onClose={() => {}} title="Eliminar publicación" description="Esta acción no se puede deshacer." confirmLabel="Eliminar" onConfirm={() => {}} />,
    );
    const dialog = await screen.findByRole('dialog');
    const describedBy = dialog.getAttribute('aria-describedby');
    expect(document.getElementById(describedBy!)).toHaveTextContent('Esta acción no se puede deshacer.');
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });
});

// ------------------------------------------------------- Consumers intactos

describe('Consumers keep working', () => {
  it('essence_composer_still_switches_type_with_the_segmented_filter', async () => {
    await renderSettled(<AppProvider><EssenceComposer /></AppProvider>);
    expect(screen.getByLabelText('Comparte una Esencia')).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Tipo de publicación' });
    fireEvent.click(within(group).getByRole('button', { name: 'Tema Esencia' }));
    expect(screen.getByLabelText('Abre un tema para la comunidad')).toBeInTheDocument();
  });
});

// ------------------------------------------------- J6 contador de caracteres

describe('J6 · el contador no anuncia cada pulsación', () => {
  function Controlled() {
    const [value, setValue] = useState('');
    return <Textarea label="Cuerpo" value={value} maxLength={100} showCount onChange={(e) => setValue(e.target.value)} />;
  }

  it('counter_stays_silent_until_the_limit_is_near', async () => {
    await renderSettled(<Controlled />);
    const field = screen.getByLabelText('Cuerpo');
    expect(screen.getByText('0/100')).toHaveAttribute('aria-live', 'off');

    fireEvent.change(field, { target: { value: 'x'.repeat(50) } });
    expect(screen.getByText('50/100')).toHaveAttribute('aria-live', 'off');

    fireEvent.change(field, { target: { value: 'x'.repeat(95) } });
    expect(screen.getByText('95/100')).toHaveAttribute('aria-live', 'polite');
  });

  it('counter_is_still_announced_when_reached_by_navigation', async () => {
    await renderSettled(<Controlled />);
    fireEvent.change(screen.getByLabelText('Cuerpo'), { target: { value: 'x'.repeat(10) } });
    expect(screen.getByText('10/100')).toBeInTheDocument();
  });
});

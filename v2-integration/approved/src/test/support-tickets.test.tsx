import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { AppProvider } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import { SupportHome } from '@/components/v2/Support';
import { SupportNew } from '@/components/v2/SupportNew';
import { SupportTicketDetail } from '@/components/v2/SupportThread';
import {
  SUPPORT_CREATE_BLOCKED_COPY,
  SUPPORT_REPLY_BLOCKED_COPY,
  SUPPORT_SAFETY_COPY,
  SUPPORT_STATUS,
  SUPPORT_TOPIC_LABEL,
  SUPPORT_TRIAGE,
  SUPPORT_URGENCY_COPY,
  createUnavailableSupportPorts,
  isSupportDraftValid,
  parseSupportRelation,
  supportDraftErrors,
  type SupportDraft,
  type SupportPorts,
  type SupportRules,
  type SupportStatus,
  type SupportTicketVM,
} from '@/proposals/support';

// Sólo se sustituye el enrutado de presentación: los componentes son los reales.
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

afterEach(async () => { await act(async () => {}); cleanup(); vi.clearAllMocks(); });

const RULES: SupportRules = {
  categories: ['cuenta', 'app', 'otro'],
  topics: ['privacidad', 'moderacion', 'mi_contenido', 'otro_mas'],
  urgencies: ['normal', 'seguridad', 'cuenta_comprometida'],
  subjectMin: 1,
  subjectMax: 160,
  bodyMin: 10,
  bodyMax: 1200,
  maxOpenTickets: 3,
  createCooldownSeconds: 60,
  pageLimitMax: 10,
  allowAttachments: false,
  reopenAllowed: false,
  canCreate: true,
};

const ISO = '2026-10-27T12:00:00Z';

function ticket(status: SupportStatus): SupportTicketVM {
  return {
    id: 't1', reference: 'A7K2', subject: 'No puedo entrar a mi cuenta', status, category: 'cuenta',
    topic: null, urgency: 'cuenta_comprometida', relatedReportRef: null,
    createdAt: ISO, lastActivityAt: ISO, unreadForUser: status === 'esperando_usuario',
    canReply: status !== 'cerrado', canClose: status !== 'cerrado',
    messages: [
      { id: 'm1', authorKind: 'user', authorLabel: 'Daniel', body: 'Desde ayer no me deja entrar.', createdAt: ISO },
      { id: 'm2', authorKind: 'support', authorLabel: 'Equipo de soporte', body: 'Revisamos tu caso.', createdAt: ISO },
      ...(status === 'esperando_usuario' ? [{ id: 'm3', authorKind: 'system' as const, authorLabel: null, body: 'El equipo necesita más información.', createdAt: ISO }] : []),
    ],
  };
}

function harness(overrides: Partial<SupportPorts> = {}): SupportPorts {
  return {
    getRules: async () => ({ ok: true, data: RULES }),
    listOwnTickets: async () => ({
      ok: true,
      data: {
        items: [{
          id: 't1', reference: 'A7K2', subject: 'No puedo entrar a mi cuenta', status: 'recibido',
          category: 'cuenta', createdAt: ISO, lastActivityAt: ISO, unreadForUser: true,
        }],
        nextCursor: null,
      },
    }),
    getTicket: async () => ({ ok: true, data: ticket('recibido') }),
    // Un backend certificado puede fallar; lo que nunca ocurre es ofrecer un
    // envío que el servidor ya dijo que no existe.
    createTicket: async () => failure('SERVICE_ERROR'),
    addMessage: async () => failure('SERVICE_ERROR'),
    closeTicket: async () => failure('SERVICE_ERROR'),
    ...overrides,
  };
}

const mount = (ui: React.ReactElement) => renderSettled(<AppProvider>{ui}</AppProvider>);

describe('SOPORTE · contrato de presentación', () => {
  it('los_cinco_estados_cerrados_tienen_texto_propio', () => {
    expect(Object.keys(SUPPORT_STATUS)).toEqual(['recibido', 'en_revision', 'esperando_usuario', 'resuelto', 'cerrado']);
    expect(Object.values(SUPPORT_STATUS).map((s) => s.label)).toEqual([
      'Recibido', 'En revisión', 'Esperando tu respuesta', 'Resuelto', 'Cerrado',
    ]);
    // El color nunca es la única señal: cada estado lleva tono y texto.
    for (const meta of Object.values(SUPPORT_STATUS)) expect(meta.tone).toBeTruthy();
  });

  it('la_urgencia_es_un_motivo_y_no_promete_tiempos', () => {
    expect(SUPPORT_URGENCY_COPY).toBe('Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.');
    expect(SUPPORT_URGENCY_COPY).not.toMatch(/24|inmediat|SLA|horario|pronto/i);
    expect(SUPPORT_SAFETY_COPY).toBe('No compartas contraseñas ni códigos. El equipo nunca te los pedirá.');
  });

  it('el_triage_tiene_cuatro_puertas_y_solo_la_primera_es_denuncia', () => {
    expect(SUPPORT_TRIAGE.map((d) => d.id)).toEqual(['A', 'B', 'C', 'D']);
    expect(SUPPORT_TRIAGE.map((d) => d.category)).toEqual([null, 'cuenta', 'app', 'otro']);
  });

  it('pagos_no_es_una_categoria_p0', () => {
    expect(Object.keys(SUPPORT_TOPIC_LABEL)).not.toContain('pagos');
    const doors = SUPPORT_TRIAGE.map((d) => `${d.title} ${d.description}`).join(' ');
    expect(doors).not.toMatch(/pagos/i);
  });
});

describe('SOPORTE · validación desde reglas', () => {
  const base: SupportDraft = { subject: 'No puedo entrar', description: 'Desde ayer no me deja entrar con mi contraseña.', category: 'cuenta', topic: null, urgency: 'normal' };

  it('exige_asunto_y_descripcion_en_los_limites_de_las_reglas', () => {
    expect(supportDraftErrors(RULES, { ...base, subject: '   ' }).subject).toBeTruthy();
    expect(supportDraftErrors(RULES, { ...base, description: 'corto' }).description).toBeTruthy();
    expect(supportDraftErrors(RULES, { ...base, subject: 'x'.repeat(RULES.subjectMax + 1) }).subject).toBeTruthy();
    expect(isSupportDraftValid(RULES, base)).toBe(true);
  });

  it('otro_exige_subtema_y_las_otras_categorias_lo_prohiben', () => {
    const otro: SupportDraft = { ...base, category: 'otro', topic: null };
    expect(supportDraftErrors(RULES, otro).topic).toBeTruthy();
    expect(isSupportDraftValid(RULES, { ...otro, topic: 'moderacion' })).toBe(true);
    expect(supportDraftErrors(RULES, { ...base, topic: 'moderacion' }).topic).toBeTruthy();
  });

  it('un_subtema_fuera_de_las_reglas_no_es_valido', () => {
    // El servidor puede ofrecer menos temas que el vocabulario del cliente.
    const narrow: SupportRules = { ...RULES, topics: ['privacidad'] };
    expect(supportDraftErrors(narrow, { ...base, category: 'otro', topic: 'moderacion' }).topic).toBeTruthy();
    expect(isSupportDraftValid(narrow, { ...base, category: 'otro', topic: 'privacidad' })).toBe(true);
  });
});

describe('SOPORTE · derivación desde una denuncia', () => {
  it('solo_sobrevive_el_id_opaco', () => {
    expect(parseSupportRelation('denuncia:rep-1')).toEqual({ topic: 'moderacion', relatedReportRef: 'rep-1' });
    expect(parseSupportRelation('denuncia:' + 'x'.repeat(80))).toBeNull();
    expect(parseSupportRelation('denuncia:rep 1')).toBeNull();
    expect(parseSupportRelation('denuncia:rep:1')).toBeNull();
    expect(parseSupportRelation('otra:rep-1')).toBeNull();
    expect(parseSupportRelation(undefined)).toBeNull();
  });
});

describe('SOPORTE · /soporte', () => {
  it('lista_las_solicitudes_con_estado_en_texto_y_ultima_actividad', async () => {
    await mount(<SupportHome adapter={harness()} />);
    expect(await screen.findByRole('heading', { name: 'Ayuda y soporte', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('#A7K2')).toBeInTheDocument();
    expect(screen.getByText('Recibido')).toBeInTheDocument();
    expect(screen.getByText('No puedo entrar a mi cuenta')).toBeInTheDocument();
    expect(screen.getByText(/Última actividad:/)).toBeInTheDocument();
    expect(screen.getByText('Nueva solicitud')).toBeInTheDocument();
  });

  it('sin_solicitudes_dice_que_no_hay_y_ofrece_crear', async () => {
    const adapter = harness({ listOwnTickets: async () => ({ ok: true, data: { items: [], nextCursor: null } }) });
    await mount(<SupportHome adapter={adapter} />);
    expect(await screen.findByText('No tienes solicitudes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Nueva solicitud/ })).toBeInTheDocument();
  });

  it('sin_backend_muestra_el_panel_pendiente_sin_boton_de_creacion', async () => {
    await mount(<SupportHome adapter={createUnavailableSupportPorts()} />);
    expect(await screen.findByText('Esto todavía no está listo.')).toBeInTheDocument();
    expect(screen.queryByText('Nueva solicitud')).not.toBeInTheDocument();
    expect(screen.queryByText('No tienes solicitudes')).not.toBeInTheDocument();
  });
});

describe('SOPORTE · /soporte/nuevo', () => {
  it('la_puerta_de_denuncia_no_abre_el_formulario', async () => {
    await mount(<SupportNew adapter={harness()} />);
    fireEvent.click(await screen.findByRole('button', { name: /Alguien me acosa o hay contenido que revisar/ }));
    expect(screen.getByText('Esto se denuncia, no se abre una solicitud')).toBeInTheDocument();
    expect(screen.queryByLabelText('Asunto')).not.toBeInTheDocument();
  });

  it('la_puerta_de_cuenta_deriva_la_categoria_y_valida_desde_reglas', async () => {
    const createTicket = vi.fn(async () => failure('BACKEND_NOT_READY'));
    await mount(<SupportNew adapter={harness({ createTicket })} />);
    fireEvent.click(await screen.findByRole('button', { name: /No puedo entrar o mi cuenta puede estar en riesgo/ }));

    expect(screen.getByText('Cuenta y acceso')).toBeInTheDocument();
    const send = screen.getByRole('button', { name: 'Enviar' });
    expect(send).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'No puedo entrar' } });
    fireEvent.change(screen.getByLabelText('Cuéntanos qué pasa'), { target: { value: 'Desde ayer no me deja entrar con mi contraseña.' } });
    expect(send).toBeEnabled();

    fireEvent.click(send);
    await screen.findByText('No se pudo enviar');
    expect(createTicket).toHaveBeenCalledTimes(1);
    // El borrador se conserva íntegro tras el fallo del puerto.
    expect((screen.getByLabelText('Asunto') as HTMLInputElement).value).toBe('No puedo entrar');
    expect((screen.getByLabelText('Cuéntanos qué pasa') as HTMLTextAreaElement).value).toBe('Desde ayer no me deja entrar con mi contraseña.');
  });

  it('otra_consulta_pide_subtema_antes_de_enviar', async () => {
    await mount(<SupportNew adapter={harness()} />);
    fireEvent.click(await screen.findByRole('button', { name: /Otra consulta/ }));
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'Quiero borrar mis datos' } });
    fireEvent.change(screen.getByLabelText('Cuéntanos qué pasa'), { target: { value: 'Quiero saber cómo se borran mis datos.' } });
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Tema'), { target: { value: 'privacidad' } });
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeEnabled();
  });

  it('la_lista_de_temas_no_ofrece_pagos', async () => {
    await mount(<SupportNew adapter={harness()} />);
    fireEvent.click(await screen.findByRole('button', { name: /Otra consulta/ }));
    const select = screen.getByLabelText('Tema') as HTMLSelectElement;
    expect([...select.options].map((o) => o.value)).not.toContain('pagos');
    expect(document.body.textContent).not.toMatch(/pagos/i);
  });

  it('sin_alta_habilitada_el_envio_nace_deshabilitado_y_no_llama_al_puerto', async () => {
    const createTicket = vi.fn(async () => failure('SERVICE_ERROR'));
    await mount(<SupportNew adapter={harness({
      createTicket,
      getRules: async () => ({ ok: true, data: { ...RULES, canCreate: false } }),
    })} />);
    fireEvent.click(await screen.findByRole('button', { name: /No puedo entrar o mi cuenta/ }));
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'No puedo entrar' } });
    fireEvent.change(screen.getByLabelText('Cuéntanos qué pasa'), { target: { value: 'Desde ayer no me deja entrar con mi contraseña.' } });

    const send = screen.getByRole('button', { name: 'Enviar' });
    // Con el formulario completo sigue deshabilitado: no se ofrece una llamada
    // que el servidor ya declaró inexistente.
    expect(send).toBeDisabled();
    expect(send).toHaveAttribute('aria-describedby', 'support-create-blocked');
    expect(screen.getByText('El envío todavía no está disponible')).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_CREATE_BLOCKED_COPY)).toBeInTheDocument();
    expect(screen.getByText('El envío está deshabilitado.')).toBeInTheDocument();

    fireEvent.click(send);
    await act(async () => {});
    expect(createTicket).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Asunto') as HTMLInputElement).value).toBe('No puedo entrar');
  });

  it('la_derivacion_precarga_la_referencia_sin_copiar_contenido', async () => {
    await mount(<SupportNew adapter={harness()} relation={{ topic: 'moderacion', relatedReportRef: 'rep-1' }} />);
    expect(await screen.findByText('Denuncia: #rep-1')).toBeInTheDocument();
    expect(screen.getByLabelText('Tema')).toHaveValue('moderacion');
    // Sin triage: la relación ya eligió la categoría.
    expect(screen.queryByRole('button', { name: /Alguien me acosa/ })).not.toBeInTheDocument();
  });

  it('sin_reglas_no_hay_formulario', async () => {
    await mount(<SupportNew adapter={createUnavailableSupportPorts()} />);
    expect(await screen.findByText('Esto todavía no está listo.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Asunto')).not.toBeInTheDocument();
  });
});

describe('SOPORTE · /soporte/$ticketId', () => {
  for (const status of ['recibido', 'en_revision', 'esperando_usuario', 'resuelto', 'cerrado'] as const) {
    it(`el_estado_${status}_se_anuncia_con_texto`, async () => {
      await mount(<SupportTicketDetail adapter={harness({ getTicket: async () => ({ ok: true, data: ticket(status) }) })} ticketId="t1" />);
      expect(await screen.findByRole('heading', { level: 1, name: 'No puedo entrar a mi cuenta' })).toBeInTheDocument();
      expect(screen.getByText(SUPPORT_STATUS[status].label)).toBeInTheDocument();
    });
  }

  it('esperando_tu_respuesta_anuncia_el_aviso_del_equipo', async () => {
    await mount(<SupportTicketDetail adapter={harness({ getTicket: async () => ({ ok: true, data: ticket('esperando_usuario') }) })} ticketId="t1" />);
    expect(await screen.findByText('El equipo necesita más información.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('El equipo necesita más información.');
  });

  it('cerrada_no_muestra_compositor_y_ofrece_abrir_otra', async () => {
    await mount(<SupportTicketDetail adapter={harness({ getTicket: async () => ({ ok: true, data: ticket('cerrado') }) })} ticketId="t1" />);
    expect(await screen.findByText('Esta solicitud está cerrada')).toBeInTheDocument();
    expect(screen.queryByLabelText('Escribe una respuesta')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar solicitud' })).not.toBeInTheDocument();
    expect(screen.getByText('Abrir una nueva solicitud')).toBeInTheDocument();
  });

  it('sin_respuestas_habilitadas_el_hilo_no_ofrece_compositor', async () => {
    const closed = { ...ticket('en_revision'), canReply: false, canClose: false };
    await mount(<SupportTicketDetail adapter={harness({ getTicket: async () => ({ ok: true, data: closed }) })} ticketId="t1" />);
    expect(await screen.findByText('Responder todavía no está disponible')).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_REPLY_BLOCKED_COPY)).toBeInTheDocument();
    expect(screen.queryByLabelText('Escribe una respuesta')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Responder' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar solicitud' })).not.toBeInTheDocument();
  });

  it('muestra_alias_del_equipo_y_nunca_un_correo', async () => {
    await mount(<SupportTicketDetail adapter={harness()} ticketId="t1" />);
    expect(await screen.findByText(/Equipo de soporte ·/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/@[\w.-]+\.\w+/);
  });

  it('una_solicitud_ajena_o_inexistente_es_not_found', async () => {
    await mount(<SupportTicketDetail adapter={harness({ getTicket: async () => failure('NOT_FOUND') })} ticketId="t1" />);
    expect(await screen.findByText('Esta solicitud no está disponible')).toBeInTheDocument();
    // Mismo texto para ajena e inexistente: no distingue la existencia.
    expect(screen.getByText('No existe o no tienes acceso.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Escribe una respuesta')).not.toBeInTheDocument();
  });

  it('sin_backend_muestra_el_panel_pendiente', async () => {
    await mount(<SupportTicketDetail adapter={createUnavailableSupportPorts()} ticketId="t1" />);
    expect(await screen.findByText('Esto todavía no está listo.')).toBeInTheDocument();
  });

  it('responder_sin_puerto_conserva_el_texto', async () => {
    await mount(<SupportTicketDetail adapter={harness()} ticketId="t1" />);
    const box = await screen.findByLabelText('Escribe una respuesta');
    fireEvent.change(box, { target: { value: 'Sigo sin poder entrar.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Responder' }));
    await screen.findByText('No se pudo enviar la respuesta');
    expect((box as HTMLTextAreaElement).value).toBe('Sigo sin poder entrar.');
  });
});

describe('SOPORTE · composición de producción', () => {
  it('las_seis_operaciones_responden_backend_not_ready', async () => {
    const ports = createUnavailableSupportPorts();
    const results = await Promise.all([
      ports.getRules(),
      ports.listOwnTickets({ cursor: null, limit: 10 }),
      ports.getTicket({ ticketId: 't1' }),
      ports.createTicket({ clientMutationId: 'c1', subject: 'x', description: 'y', category: 'otro', topic: 'otro_mas', urgency: 'normal', relatedReportRef: null }),
      ports.addMessage({ clientMutationId: 'c2', ticketId: 't1', body: 'z' }),
      ports.closeTicket({ clientMutationId: 'c3', ticketId: 't1' }),
    ]);
    for (const r of results) expect(r).toMatchObject({ ok: false, code: 'BACKEND_NOT_READY' });
  });
});

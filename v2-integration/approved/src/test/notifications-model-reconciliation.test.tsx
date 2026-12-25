import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import type { NotificationVM } from '@/contracts/models';
import { NotificationSettings, unreadLabel } from '@/components/v2/notifications/NotificationOptIn';
import { NotificationFeed, groupByDay, groupNotifications, unreadCount } from '@/components/v2/notifications/NotificationFeed';
import {
  EXCLUDED_NOTIFICATION_NAMES,
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_EVENTS,
  PREFERENCE_CHANNELS,
  destinationFor,
  isKnownEvent,
} from '@/components/v2/notifications/taxonomy';

/**
 * `V2_NOTIFICATIONS_FRONTEND_MODEL_RECONCILIATION_R1`.
 *
 * El guard que este archivo deja puesto: que la UI no vuelva a confundir un
 * **evento** con una **categoría**, que no invente ids ni destinos, y que no
 * finja preferencias mientras el backend no las certifique.
 */
const ROOT = join(__dirname, '..', '..');

afterEach(async () => { await act(async () => {}); cleanup(); });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

function notification(overrides: Partial<Record<keyof NotificationVM, unknown>> = {}): NotificationVM {
  return {
    id: 'n1',
    title: 'Título de prueba',
    body: '',
    // Fecha fija muy anterior: la agrupación por día no depende del reloj de quien ejecuta.
    createdAt: '2020-01-01T12:00:00.000Z',
    isRead: true,
    event: 'private_message',
    category: 'messages',
    intent: { kind: 'conversation', conversationId: 't1' },
    canMarkRead: false,
    canRemove: false,
    ...overrides,
  } as NotificationVM;
}

// ---------------------------------------------------------------------------
// 1 · Exactamente 8 categorías
// ---------------------------------------------------------------------------
describe('A · modelo de categorías', () => {
  it('hay_exactamente_ocho_categorias_canonicas_en_el_orden_del_maestro', () => {
    expect(NOTIFICATION_CATEGORIES.map((c) => c.id)).toEqual([
      'messages',
      'private_requests',
      'opin',
      'essences',
      'photo_reveal',
      'album',
      'support',
      'system',
    ]);
    expect(NOTIFICATION_CATEGORIES).toHaveLength(8);
    // Ninguna novena categoría: `report` y `moderation` viven en `system`.
    expect(NOTIFICATION_CATEGORIES.map((c) => c.id)).not.toContain('report');
    expect(NOTIFICATION_CATEGORIES.map((c) => c.id)).not.toContain('moderation');
  });

  // -------------------------------------------------------------------------
  // 2 · Ningún id inventado
  // -------------------------------------------------------------------------
  it('no_existe_ningun_id_de_evento_inventado', () => {
    expect(NOTIFICATION_EVENTS).toHaveLength(21);
    for (const name of EXCLUDED_NOTIFICATION_NAMES) {
      expect(isKnownEvent(name), `${name} no debe ser un evento canónico`).toBe(false);
    }
    // Los dos ids falsos que la lista anterior usaba como «categorías».
    expect(NOTIFICATION_EVENTS.map((e) => e.event)).not.toContain('private_request');
    expect(NOTIFICATION_EVENTS.map((e) => e.event)).not.toContain('request_accepted');
    for (const name of ['support_ticket_created', 'private_contact_request', 'report_update']) {
      expect(isKnownEvent(name), `${name} está excluido y no debe volver`).toBe(false);
    }
  });

  // -------------------------------------------------------------------------
  // 3 · Evento ≠ categoría
  // -------------------------------------------------------------------------
  it('los_eventos_no_son_categorias_y_cada_evento_tiene_una_categoria_canonica', () => {
    const categoryIds = new Set<string>(NOTIFICATION_CATEGORIES.map((c) => c.id));
    const eventIds = NOTIFICATION_EVENTS.map((e) => String(e.event));
    expect(eventIds.filter((id) => categoryIds.has(id))).toEqual([]);
    for (const definition of NOTIFICATION_EVENTS) {
      expect(categoryIds.has(definition.category), definition.event).toBe(true);
    }
    // Las 8 categorías se usan: ninguna es un resto de un modelo viejo.
    for (const category of NOTIFICATION_CATEGORIES) {
      expect(NOTIFICATION_EVENTS.some((e) => e.category === category.id), category.id).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// 4 · Ni 21 interruptores ni controles falsos
// ---------------------------------------------------------------------------
describe('B · preferencias por categoría, no por evento', () => {
  it('ajustes_muestra_ocho_categorias_y_cero_interruptores', async () => {
    const view = await renderSettled(<AppProvider><NotificationSettings /></AppProvider>);
    const rows = view.container.querySelectorAll('li[data-category]');
    expect(rows).toHaveLength(8);
    expect([...rows].map((row) => row.getAttribute('data-category'))).toEqual(
      NOTIFICATION_CATEGORIES.map((c) => c.id),
    );
    // Ningún control: ni checkbox, ni switch, ni radio, ni botón de preferencia.
    expect(view.container.querySelectorAll('input[type="checkbox"], [role="switch"], input[type="radio"]')).toHaveLength(0);
    expect(view.container.querySelectorAll('[aria-disabled]')).toHaveLength(0);
    // Las etiquetas son de categoría, nunca de evento.
    expect(view.container.textContent).not.toMatch(/Solicitudes aceptadas|Respuestas en OPIN|Revelados concedidos/);
  });

  // -------------------------------------------------------------------------
  // 5 · category: null no inventa categoría
  // -------------------------------------------------------------------------
  it('una_fila_sin_categoria_va_al_grupo_neutro_y_no_a_una_categoria_adivinada', async () => {
    const view = await renderSettled(
      <AppProvider>
        <NotificationFeed items={[notification({ category: null, title: 'Sin categoría' })]} />
      </AppProvider>,
    );
    // El eje primario es el día; la categoría es subgrupo y sigue siendo visible.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Antes']);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(['Otros']);
    expect(view.container.querySelectorAll('section')).toHaveLength(1);
    // Ninguna de las 8 categorías acoge la fila.
    const groups = groupNotifications([notification({ category: null })]);
    expect(groups.map((g) => g.id)).toEqual(['others']);
    for (const category of NOTIFICATION_CATEGORIES) expect(groups.map((g) => g.id)).not.toContain(category.id);
  });

  // -------------------------------------------------------------------------
  // 6 · Un intent desconocido no navega
  // -------------------------------------------------------------------------
  it('un_intent_desconocido_o_sin_superficie_no_navega_a_ningun_sitio', async () => {
    const cases = [
      { kind: 'teleport' },
      { kind: 'report', reportId: 'r1' },
      { kind: 'moderation', caseReference: 'C-1' },
      { kind: 'support', ticketId: 't1', messageId: null },
      { kind: 'album', albumId: 'a1', profileId: 'p1' },
      null,
    ];
    for (const intent of cases) {
      expect(destinationFor(intent as { kind?: unknown } | null), JSON.stringify(intent)).toBeNull();
    }
    const view = await renderSettled(
      <AppProvider>
        <NotificationFeed
          items={[
            notification({ intent: { kind: 'teleport' } as never }),
            notification({ id: 'n2', intent: { kind: 'report', reportId: 'r1' } as never }),
          ]}
        />
      </AppProvider>,
    );
    // Texto, no enlace: ni <a>, ni botón de destino, ni fallback a `/`.
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(view.container.textContent).not.toMatch(/Ver detalle|Abrir|Ir a/);
    expect(view.container.querySelector('a')).toBeNull();
  });

  // -------------------------------------------------------------------------
  // 7 · Sin persistencia local de preferencias
  // -------------------------------------------------------------------------
  it('las_preferencias_no_se_guardan_en_el_navegador', async () => {
    await renderSettled(<AppProvider><NotificationSettings /></AppProvider>);
    const keys = [...Array(localStorage.length).keys()].map((i) => localStorage.key(i)).filter(Boolean) as string[];
    expect(keys.filter((k) => /notif|prefer/i.test(k))).toEqual([]);
    const sessionKeys = [...Array(sessionStorage.length).keys()].map((i) => sessionStorage.key(i)).filter(Boolean) as string[];
    expect(sessionKeys.filter((k) => /notif|prefer/i.test(k))).toEqual([]);
    // El parche es por categoría y por canal: nunca un objeto de 21 eventos.
    expect(PREFERENCE_CHANNELS).toEqual(['inApp', 'push']);
    expect(PREFERENCE_CHANNELS).not.toContain('globalInApp');
  });

  // -------------------------------------------------------------------------
  // 8 · Backend sin certificar ⇒ fail-closed
  // -------------------------------------------------------------------------
  it('con_el_backend_sin_certificar_ajustes_es_informativo_y_no_operativo', async () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'src/contracts/capabilities.json'), 'utf8')) as {
      features: { operation: string; available: boolean }[];
    };
    for (const operation of ['notificationPreferences.read', 'notificationPreferences.update']) {
      const feature = manifest.features.find((f) => f.operation === operation);
      expect(feature, operation).toBeDefined();
      expect(feature?.available, `${operation} no puede presentarse como certificada`).toBe(false);
    }
    for (const operation of ['notificationPreferences.read', 'notificationPreferences.update'] as const) {
      const result = await ports.invoke(operation as never, {} as never, { scopeRevision: 'notif-r1' });
      expect(result.ok, `${operation} respondió como si existiera`).toBe(false);
    }
    const view = await renderSettled(<AppProvider><NotificationSettings /></AppProvider>);
    expect(view.container.textContent).toContain('todavía no está certificado');
    expect(view.container.querySelectorAll('input, [role="switch"]')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// 9 · El copy de R2 no se reescribe
// ---------------------------------------------------------------------------
describe('C · copy congelado', () => {
  /**
   * Títulos literales de `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md`.
   * `{alias}` se sustituye por el nombre visible; `opin_reaction` y
   * `essence_like` son agregados (`{actor o count}`) y aquí se usa su forma de
   * un actor, que es la que compone el productor.
   */
  const R2: Record<string, { title: string; body: string; category: string }> = {
    support_ticket_reply: { title: 'Respuesta en tu solicitud {ref}', body: 'El equipo de soporte respondió.', category: 'support' },
    support_ticket_resolved: { title: 'Solicitud {ref} resuelta', body: 'Si algo sigue sin funcionar, responde en la solicitud.', category: 'support' },
    support_ticket_closed: { title: 'Solicitud {ref} cerrada', body: 'Puedes abrir una nueva si lo necesitas.', category: 'support' },
    report_status_changed: { title: 'Tu denuncia se cerró', body: 'La revisión ha terminado.', category: 'system' },
    moderation_decision: { title: 'Tu cuenta está suspendida', body: '', category: 'system' },
    moderation_appeal_result: { title: 'Resultado de tu apelación', body: 'La decisión se mantiene.', category: 'system' },
    private_message: { title: '{alias} te escribió', body: '', category: 'messages' },
    private_request_received: { title: '{alias} quiere contactar contigo', body: '', category: 'private_requests' },
    private_request_accepted: { title: '{alias} aceptó tu solicitud', body: '', category: 'private_requests' },
    private_request_rejected: { title: '{alias} no aceptó tu solicitud', body: '', category: 'private_requests' },
    opin_comment: { title: '{alias} comentó tu publicación', body: '', category: 'opin' },
    opin_reply: { title: '{alias} respondió a tu comentario', body: '', category: 'opin' },
    opin_reaction: { title: '{alias} reaccionó a tu publicación', body: '', category: 'opin' },
    essence_reply: { title: '{alias} respondió a tu Esencia', body: '', category: 'essences' },
    essence_like: { title: '{alias} marcó tu Esencia con me gusta', body: '', category: 'essences' },
    essence_repost: { title: '{alias} reposteó tu Esencia', body: '', category: 'essences' },
    photo_reveal_request: { title: '{alias} quiere ver tu foto', body: '', category: 'photo_reveal' },
    photo_reveal_granted: { title: '{alias} aceptó mostrarte su foto', body: '', category: 'photo_reveal' },
    photo_reveal_rejected: { title: '{alias} no aceptó tu solicitud', body: '', category: 'photo_reveal' },
    album_access_changed: { title: 'Cambió el acceso a un álbum', body: '', category: 'album' },
    system_notification: { title: 'Aviso del sistema', body: '', category: 'system' },
  };

  it('el_render_pinta_el_titulo_y_el_cuerpo_de_R2_sin_añadir_nada', async () => {
    for (const [event, copy] of Object.entries(R2)) {
      const title = copy.title.replace('{alias}', 'Camila').replace('{ref}', 'S-104');
      const view = await renderSettled(
        <AppProvider>
          <NotificationFeed
            items={[notification({ event: event as never, category: copy.category as never, title, body: copy.body })]}
          />
        </AppProvider>,
      );
      // El copy de la fila es exactamente título + cuerpo; ni el encabezado del
      // grupo ni la marca de tiempo (`<time>`) forman parte del copy del evento.
      const row = view.container.querySelector('li');
      row?.querySelector('time')?.remove();
      expect(row?.textContent, event).toBe(title + copy.body);
      cleanup();
    }
  });

  it('el_aviso_de_sancion_no_rellena_su_cuerpo_vacio', async () => {
    const view = await renderSettled(
      <AppProvider>
        <NotificationFeed
          items={[notification({ event: 'moderation_decision', category: 'system', title: 'Tu cuenta está suspendida', body: '' })]}
        />
      </AppProvider>,
    );
    const row = view.container.querySelector('li');
    // La marca de tiempo no es copy del aviso: se descuenta antes de comparar.
    const stamp = row?.querySelector('time')?.textContent ?? '';
    expect(stamp).not.toBe('');
    row?.querySelector('time')?.remove();
    expect(row?.textContent).toBe('Tu cuenta está suspendida');
    expect(view.container.textContent).not.toMatch(/más información|soporte|ayuda|faq/i);
    // Un solo párrafo: el título. El cuerpo vacío no reserva línea ni se rellena.
    expect(row?.querySelectorAll('p')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// 10 · Evento desconocido: fuera antes de pintar y antes de contar
// ---------------------------------------------------------------------------
describe('D · tolerancia a eventos desconocidos', () => {
  it('un_evento_no_canonico_no_produce_fila_ni_suma_al_contador', async () => {
    const items = [
      notification({ id: 'known', event: 'private_message', isRead: false }),
      notification({ id: 'legacy', event: 'private_contact_request' as never, isRead: false }),
    ];
    const view = await renderSettled(<AppProvider><NotificationFeed items={items} /></AppProvider>);
    expect(view.container.querySelectorAll('li')).toHaveLength(1);
    expect(view.container.textContent).toContain('Título de prueba');
    expect(unreadCount(items)).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 11 · Agrupación por categoría
  // -------------------------------------------------------------------------
  it('el_centro_agrupa_por_categoria_y_no_por_evento', async () => {
    const view = await renderSettled(
      <AppProvider>
        <NotificationFeed
          items={[
            notification({ id: 'a', event: 'opin_comment', category: 'opin', title: 'Uno' }),
            notification({ id: 'b', event: 'opin_reply', category: 'opin', title: 'Dos' }),
            notification({ id: 'c', event: 'private_message', category: 'messages', title: 'Tres' }),
          ]}
        />
      </AppProvider>,
    );
    // Un solo día («Antes») con dos subgrupos de categoría, en el orden del maestro.
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Antes']);
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual(['Mensajes privados', 'OPIN']);
    const sections = view.container.querySelectorAll('section');
    expect(sections).toHaveLength(1);
    expect(sections[0]!.querySelectorAll('li')).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------
// 12 · Paridad temporal con el prototipo aprobado (Hoy / Antes + marca de fila)
// ---------------------------------------------------------------------------
describe('E · eje temporal y marca de fila', () => {
  // Fechas construidas en hora local: la separación de días no depende del huso.
  const now = new Date(2026, 9, 30, 15, 0, 0);
  const today = new Date(2026, 9, 30, 9, 0, 0).toISOString();
  const yesterday = new Date(2026, 9, 29, 20, 0, 0).toISOString();
  // Para el render se usa el día real: el componente agrupa con el reloj del sistema.
  const todayReal = new Date();
  todayReal.setHours(9, 0, 0, 0);

  it('separa_hoy_de_antes_usando_solo_created_at', () => {
    const days = groupByDay([
      notification({ id: 'hoy', createdAt: today }),
      notification({ id: 'antes', createdAt: yesterday }),
    ], now);
    expect(days.map((day) => day.label)).toEqual(['Hoy', 'Antes']);
    expect(days[0]!.groups.flatMap((g) => g.items.map((i) => i.id))).toEqual(['hoy']);
    expect(days[1]!.groups.flatMap((g) => g.items.map((i) => i.id))).toEqual(['antes']);
  });

  it('una_fecha_invalida_no_se_adivina_y_cae_en_antes', () => {
    const days = groupByDay([notification({ id: 'rota', createdAt: 'no-es-fecha' })], now);
    expect(days.map((day) => day.label)).toEqual(['Antes']);
  });

  it('la_fila_expone_la_marca_de_tiempo_en_un_elemento_time', async () => {
    const view = await renderSettled(
      <AppProvider>
        <NotificationFeed items={[notification({ id: 'hoy', title: 'Hoy mismo', createdAt: todayReal.toISOString() })]} />
      </AppProvider>,
    );
    const time = view.container.querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe(todayReal.toISOString());
    expect(time?.textContent).toMatch(/^\d{1,2}:\d{2}$/);
  });

  it('un_contador_de_uno_no_dice_notificaciones', () => {
    expect(unreadLabel(1)).toBe('1 notificación sin leer');
    expect(unreadLabel(2)).toBe('2 notificaciones sin leer');
    expect(unreadLabel(11)).toBe('11 notificaciones sin leer');
  });
});

/**
 * CH-01 A5.1G — Contrato del receive en tiempo real del chat público (Supabase).
 *
 * Hallazgo A5.1G: el transporte entregaba `postgres_changes` y el cliente pedía
 * hidratación con `id=eq.undefined` porque el fixture A5 emitía `new`/`old` en
 * lugar de la forma real del wire (`columns` + `record` + `old_record`). El
 * producto canónico era correcto; el defecto era de fidelidad del harness.
 *
 * Este contrato fija las dos orillas para que no se reintroduzca:
 *   1. el fixture emite la forma real del wire;
 *   2. el servicio canónico hidrata por `payload.new.id`, deduplica por id y
 *      publica a los suscriptores (sin reload ni polling).
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const service = read('src/services/supabaseChatService.js');
const page = read('src/pages/ChatPage.jsx');
const fixture = read('tests/e2e/ch01-a5/lib/fixture-supabase.mjs');

describe('Public chat realtime receive contract (A5.1G)', () => {
  it('el fixture emite la forma real del wire de Realtime', () => {
    expect(fixture).toContain('const toRealtimeColumns = (row = {})');
    expect(fixture).toContain('columns: toRealtimeColumns(row)');
    expect(fixture).toContain("record: eventType === 'DELETE' ? undefined : row");
    expect(fixture).toContain("old_record: eventType === 'DELETE' ? row : undefined");
    // no basta con `new`/`old` (provocaba payload.new = {} y get por id=undefined)
    expect(fixture).toContain('type: eventType');
  });

  it('el servicio canónico hidrata por el id real del evento', () => {
    expect(service).toContain("event: 'INSERT'");
    expect(service).toContain("table: 'messages'");
    expect(service).toContain('filter: `room_id=eq.${String(roomId || \'\').trim()}`');
    expect(service).toContain(".eq('id', payload.new.id)");
    expect(service).not.toContain("eq('id', undefined)");
  });

  it('inserta en el estado de la sala deduplicando por id y publicando', () => {
    expect(service).toContain('currentMessages.filter((item) => item.id !== nextMessage.id)');
    expect(service).toContain('publish();');
    expect(service).toContain('.sort((a, b) => (a.timestampMs || 0) - (b.timestampMs || 0))');
  });

  it('la sala montada consume el publish canónico en su propio estado', () => {
    expect(page).toContain('subscribeToRoomMessages(roomId, (newMessages) => {');
    expect(page).toContain('setMessages(prevMessages => {');
    expect(page).not.toContain('window.location.reload');
    expect(page).not.toMatch(/setInterval\([^)]*getRoomMessages/);
  });

  it('el guard provider-aware de A5.1D3 sigue en su call-site exacto', () => {
    expect(page).toContain("if (isSupabaseAuthEnabled() || currentRoom !== 'principal' || isHeteroRoom || !user?.id || opinCandidateUserIds.length === 0) {");
  });
});

/**
 * CH-01 A5.1H — Contrato del chat privado Supabase (lectura/envío/realtime/aislamiento).
 *
 * Fija las fronteras que la certificación A5.1H demostró necesarias:
 *  · el servicio canónico escucha/filtra por `conversation_id`, hidrata por id y deduplica;
 *  · `client_id` viaja en el mensaje (correlación optimista/real);
 *  · la ventana limpia el estado al cambiar de conversación (aislamiento);
 *  · la señal de apertura no toca Firestore en modo Supabase.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relative) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');
const service = read('src/services/supabasePrivateChatService.js');
const social = read('src/services/socialService.js');
const windowSrc = read('src/components/chat/PrivateChatWindowV2.jsx');

describe('Private chat Supabase contract (A5.1H)', () => {
  it('el servicio escucha sólo la conversación montada y deduplica por id', () => {
    expect(service).toContain("filter: `conversation_id=eq.${chatId}`");
    expect(service).toContain(".eq('id', row.id).maybeSingle()");
    expect(service).toContain('current.filter((item) => item.id !== next.id)');
    expect(service).toContain('publish();');
  });

  it('el mensaje conserva client_id para correlación optimista/real', () => {
    expect(service).toContain('clientId: row.client_id || null');
    expect(service).toContain('clientId: result.client_id || clientId');
  });

  it('la ventana consume el canal canónico y limpia estado al cambiar de conversación', () => {
    expect(windowSrc).toContain('subscribeToPrivateChatMessages(chatId, (nextMessages = []) => {');
    expect(windowSrc).toContain('setRecentMessages(nextMessages)');
    expect(windowSrc).toContain('setRecentMessages([]);');
    expect(windowSrc).toContain('setOlderMessages([]);');
    expect(windowSrc).toContain('persistedClientIds');
    expect(windowSrc).not.toContain('window.location.reload');
  });

  it('la apertura de privados no usa Firestore en modo Supabase', () => {
    const signalIndex = social.indexOf('export const signalPrivateChatOpen');
    const guardIndex = social.indexOf('if (useSupabasePrivateChat()) return supabasePrivateChatService.signalPrivateChatOpen();', signalIndex);
    expect(signalIndex).toBeGreaterThan(-1);
    expect(guardIndex).toBeGreaterThan(signalIndex);
    // el guard debe ir antes del primer getDoc de la función legacy
    const firstGetDoc = social.indexOf('getDoc(doc(db', signalIndex);
    expect(firstGetDoc).toBeGreaterThan(guardIndex);
  });
});

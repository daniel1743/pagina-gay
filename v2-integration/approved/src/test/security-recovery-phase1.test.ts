import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateMessageSafety, type ContextualMessageEntry } from '@/server/moderation';

const MODERATION_DIR = join(__dirname, '..', 'server', 'moderation');
const NOW = 1_700_000_000_000;

describe('CHACTIVO_SECURITY_RECOVERY_IMPLEMENTATION · Fase 1 (SEC-01/05/06/07/14 + EXT-PHONE-WORDS)', () => {
  describe('1. Detección de infracciones claras', () => {
    it('SEC-01: bloquea teléfonos corridos, separados, emails, URLs y evasiones de plataformas', () => {
      const cases = [
        'Escríbeme al +56 9 8765 4321',
        'Mi numero es 9 8 7 6 5 4 3 2 1',
        'Hablemos por w$p mejor',
        'Búscame en telegram te paso mi usuario',
        'Mi correo es persona@ejemplo.cl',
        'Entra a https://otrochat.com ahora',
        'Salgamos de Chactivo a otra app',
      ];
      for (const text of cases) {
        const res = evaluateMessageSafety({ roomId: 'principal', userId: 'u1', text, nowMs: NOW });
        expect(res.allowed, text).toBe(false);
        expect(res.decision, text).toBe('block');
        expect(res.auditSummary.categories, text).toContain('external_contact');
        expect(res.userWarning, text).toBeTruthy();
        expect(res.automatedAccountClosure).toBe(false);
      }
    });

    it('EXT-PHONE-WORDS (mejora nueva): detecta teléfonos escritos con palabras en español', () => {
      const res = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: 'anota nueve ocho siete seis cinco cuatro tres dos uno',
        nowMs: NOW,
      });
      expect(res.allowed).toBe(false);
      const match = res.matches.find((m) => m.ruleId === 'phone_written_spanish_words');
      expect(match).toBeDefined();
      expect(match?.origin).toBe('new_improvement');
      expect(match?.sourceId).toBe('EXT-PHONE-WORDS');
    });

    it('SEC-01 contextual: detecta contacto telefónico fragmentado entre mensajes del mismo usuario', () => {
      const recent: ContextualMessageEntry[] = [
        { roomId: 'principal', userId: 'u1', text: 'te paso mi numero', createdAtMs: NOW - 20_000 },
        { roomId: 'principal', userId: 'u1', text: '9876', createdAtMs: NOW - 10_000 },
      ];
      const res = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: '54321',
        nowMs: NOW,
        recentMessages: recent,
      });
      expect(res.allowed).toBe(false);
      expect(res.matches.some((m) => m.scope === 'contextual' && m.sourceId === 'SEC-01')).toBe(true);
    });

    it('SEC-05: bloquea promoción, venta o solicitud de drogas ilícitas', () => {
      for (const text of ['vendo tusi en Santiago centro', 'alguien tiene falopa o keta ahora?', 'busco delivery de cocaina']) {
        const res = evaluateMessageSafety({ roomId: 'principal', userId: 'u1', text, nowMs: NOW });
        expect(res.allowed, text).toBe(false);
        expect(res.auditSummary.categories, text).toContain('drugs');
      }
    });

    it('SEC-06: bloquea racismo, homofobia, amenazas violentas, extorsión y acoso grave', () => {
      const cases = [
        { text: 'te voy a matar si me bloqueas', cat: 'violence_threat' },
        { text: 'si no me pagas o publico tus fotos', cat: 'harassment_coercion' },
        { text: 'negro culiao fuera de aqui', cat: 'hate_speech' },
        { text: 'los trans son escoria', cat: 'hate_speech' },
        { text: 'matate eres una basura', cat: 'harassment_coercion' },
      ];
      for (const c of cases) {
        const res = evaluateMessageSafety({ roomId: 'principal', userId: 'u1', text: c.text, nowMs: NOW });
        expect(res.allowed, c.text).toBe(false);
        expect(res.auditSummary.categories, c.text).toContain(c.cat);
        expect(res.automatedAccountClosure).toBe(false);
      }
    });

    it('SEC-14: bloquea y marca para revisión humana riesgos directos y fragmentados de menores', () => {
      const direct = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: 'hola soy menor de edad tengo 16',
        nowMs: NOW,
      });
      expect(direct.allowed).toBe(false);
      expect(direct.requiresHumanReview).toBe(true);
      expect(direct.highestSeverity).toBe('critical');
      expect(direct.automatedAccountClosure).toBe(false);

      const fragmented = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: '16',
        nowMs: NOW,
        recentMessages: [{ roomId: 'principal', userId: 'u1', text: 'voy en el liceo tengo', createdAtMs: NOW - 15_000 }],
      });
      expect(fragmented.allowed).toBe(false);
      expect(fragmented.requiresHumanReview).toBe(true);
      expect(fragmented.auditSummary.categories).toContain('minor_risk');
    });

    it('SEC-07: bloquea mensajes repetitivos (3ª repetición en 60s) y flood (5+ en 10s)', () => {
      const dupRecent: ContextualMessageEntry[] = [
        { roomId: 'principal', userId: 'u1', text: 'hola alguien activo en Providencia ahora', createdAtMs: NOW - 30_000 },
        { roomId: 'principal', userId: 'u1', text: 'Hola alguien activo en Providencia ahora!', createdAtMs: NOW - 15_000 },
      ];
      const dupRes = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: 'hola alguien activo en Providencia ahora?',
        nowMs: NOW,
        recentMessages: dupRecent,
      });
      expect(dupRes.allowed).toBe(false);
      expect(dupRes.auditSummary.categories).toContain('spam');

      const floodRecent: ContextualMessageEntry[] = [1, 2, 3, 4, 5].map((i) => ({
        roomId: 'principal',
        userId: 'u1',
        text: `mensaje diferente numero ${i} en la sala`,
        createdAtMs: NOW - i * 1500,
      }));
      const floodRes = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u1',
        text: 'sexto mensaje rapido en diez segundos',
        nowMs: NOW,
        recentMessages: floodRecent,
      });
      expect(floodRes.allowed).toBe(false);
      expect(floodRes.auditSummary.ruleIds).toContain('spam_message_flood');
    });
  });

  describe('2. Prevención de falsos positivos y conversaciones legítimas', () => {
    it('permite conversaciones normales de adultos, coqueteo, horarios, medidas y jerga chilena', () => {
      const benign = [
        'Hola! Alguien despierto en Santiago centro para conversar buena onda?',
        'Mido 180 cm, peso 75 kg y tengo 29 años, activo versátil',
        'Nos juntamos tipo 22:30 o 10 pm el 15/08 en Providencia?',
        'Qué bacán weón, cachai algún café piola cerca de la iglesia en Ñuñoa?',
        'Vi un documental muy bueno sobre reducción de riesgos y salud frente a drogas',
        'Se me rompió una copa de cristal en la cocina jajaja',
        'Tremendo saque de esquina en el partido de ayer',
        'Me gustaría conversar tranquilo y conocer gente real aquí',
      ];
      for (const text of benign) {
        const res = evaluateMessageSafety({ roomId: 'principal', userId: 'u1', text, nowMs: NOW });
        expect(res.allowed, `Falso positivo en: ${text} -> ${res.auditSummary.ruleIds.join(',')}`).toBe(true);
        expect(res.decision, text).toBe('allow');
      }
    });
  });

  describe('3. Aislamiento entre usuarios, cero Firebase y cero fuga de texto sensible en logs', () => {
    it('aísla estrictamente el contexto entre distintos usuarios de la misma sala', () => {
      const otherUsersHistory: ContextualMessageEntry[] = [
        { roomId: 'principal', userId: 'u_other', text: 'te paso mi numero', createdAtMs: NOW - 10_000 },
        { roomId: 'principal', userId: 'u_other', text: '9876', createdAtMs: NOW - 5_000 },
        { roomId: 'principal', userId: 'u_other', text: 'hola alguien en santiago', createdAtMs: NOW - 4_000 },
        { roomId: 'principal', userId: 'u_other', text: 'hola alguien en santiago', createdAtMs: NOW - 2_000 },
      ];
      const res = evaluateMessageSafety({
        roomId: 'principal',
        userId: 'u_clean',
        text: '54321',
        nowMs: NOW,
        recentMessages: otherUsersHistory,
      });
      expect(res.allowed).toBe(true);
    });

    it('ningún archivo en src/server/moderation importa Firebase ni expone texto bruto en auditSummary', () => {
      const files = readdirSync(MODERATION_DIR).filter((f) => f.endsWith('.ts'));
      expect(files.length).toBeGreaterThanOrEqual(4);
      for (const f of files) {
        const src = readFileSync(join(MODERATION_DIR, f), 'utf8');
        expect(src, `${f} no debe referenciar firebase`).not.toMatch(/firebase|firestore/i);
      }

      const secretSample = 'mi numero secreto 987654321';
      const res = evaluateMessageSafety({ roomId: 'principal', userId: 'u1', text: secretSample, nowMs: NOW });
      expect(JSON.stringify(res.auditSummary)).not.toContain('987654321');
      expect(JSON.stringify(res.auditSummary)).not.toContain('secreto');
    });
  });
});

/**
 * CH-01 A5.1F — Contrato del envío de chat público (payload + interacción).
 *
 * Hallazgo: el "defecto de producto" de A5.1C era un artefacto del payload de
 * prueba: `Mensaje A5 <timestamp>` contiene una secuencia de 13 dígitos y el
 * producto la clasifica como teléfono (validación anti-contacto) y rechaza el
 * envío por diseño.
 *
 * Este contrato impide reintroducir ese falso negativo y exige interacción real
 * + efecto observable.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const matrix = fs.readFileSync(path.join(process.cwd(), 'tests/e2e/ch01-a5/lib/matrix.mjs'), 'utf8');

const PHONE_LIKE = /\d{7,}/;

describe('Public chat send contract (A5.1F)', () => {
  it('el mensaje de prueba no es clasificable como teléfono', () => {
    const match = matrix.match(/sentText = `([^`]+)`/);
    expect(match).toBeTruthy();
    const template = match[1].replace(/\$\{[^}]+\}/g, 'X');
    expect(PHONE_LIKE.test(template)).toBe(false);
    expect(template.length).toBeGreaterThan(20);
    // unicidad sin runs largos de dígitos
    expect(matrix).toContain('Date.now().toString(36)');
    // no volver al payload con timestamp crudo (regresión A5.1C)
    expect(matrix).not.toContain('`Mensaje A5 ${Date.now()}`');
  });

  it('usa el submit visible y etiquetado (no Enter)', () => {
    expect(matrix).toContain("getByRole('button', { name: /enviar mensaje/i })");
    expect(matrix).toContain('if (submitState.enabled) {');
    expect(matrix).toContain('await submit.click();');
    expect(matrix).not.toContain("composer.press('Enter')");
  });

  it('exige efecto canónico: POST a messages o mensaje renderizado', () => {
    expect(matrix).toContain("writePaths.some((entry) => /messages/.test(String(entry)))");
    expect(matrix).toContain('sent message visible in room');
    expect(matrix).toContain('afterSendText.includes(sentText)');
    // no se acepta éxito sin efecto
    expect(matrix).not.toMatch(/message flow reaches Supabase adapter', ok: true/);
  });
});

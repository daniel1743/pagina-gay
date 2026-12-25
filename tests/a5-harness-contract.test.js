/**
 * CH-01 A5.1C — Contrato del harness de la matriz A5.
 *
 * Este test NO certifica producto: certifica que el harness mide con
 * interacciones reales y selectores semánticos (A5.1B demostró que el harness
 * tenía tres falsos negativos). Las mutaciones M1-M4 del informe A5.1C deben
 * romper este contrato.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const matrix = fs.readFileSync(path.join(root, 'tests/e2e/ch01-a5/lib/matrix.mjs'), 'utf8');

describe('A5 matrix harness contract (A5.1C)', () => {
  it('localiza la campana sin clases SVG y exige visibilidad', () => {
    expect(matrix).not.toContain('lucide-bell');
    expect(matrix).toContain("getByRole('button', { name: /notific/i })");
    expect(matrix).toContain('header-icon-sin-etiqueta');
    expect(matrix).toContain('await button.isVisible()');
    expect(matrix).toContain('NOTIFICATION_PANEL_MARKER');
    expect(matrix).toContain('ok: opened.ok && NOTIFICATION_PANEL_MARKER.test(panelText)');
  });

  it('clica solo tarjetas visibles y nunca simula clicks sobre nodos ocultos', () => {
    expect(matrix).toContain('pickVisibleUserCard');
    expect(matrix).toContain("page.getByRole('button').filter({ hasText: 'A5 Otro' })");
    expect(matrix).toContain('if (await card.isVisible()) return card;');
    expect(matrix).toContain("getByRole('button', { name: /abrir menú/i })");
    expect(matrix).toContain('openChatSidebarIfNeeded(page, wait)');
    expect(matrix).toContain('ok: visibleInteraction');
    expect(matrix).not.toContain('evaluate((element) => element.click');
  });

  it('envía con el control visible etiquetado y exige efecto observable', () => {
    expect(matrix).toContain("getByRole('button', { name: /enviar mensaje/i })");
    expect(matrix).toContain('await submit.isEnabled()');
    expect(matrix).toContain('if (submitState.enabled) {');
    expect(matrix).toContain('await submit.click();');
    expect(matrix).toContain('submitState.clicked = true');
    expect(matrix).toContain('send control visible and enabled (real submit)');
    expect(matrix).toContain("writePaths.some((entry) => /messages/.test(String(entry)))");
    expect(matrix).not.toContain("composer.press('Enter')");
  });
});

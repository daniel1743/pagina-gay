import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

describe('CHACTIVO_V2_R17_MAGIC_PATTERNS_FIDELITY · tarjetas compactas y jerarquía visual', () => {
  it('personas_usa_cuadricula_compacta_progresiva_y_aspect_square_en_tarjetas', () => {
    const src = read('src/routes/_app/personas.tsx');
    expect(src).toContain('grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6');
    expect(src).toContain('aspect-square');
    expect(src).not.toContain('aspect-[4/5]');
    expect(src).toContain('aspect-[4/3] max-h-64');
  });

  it('chat_shell_muestra_panel_de_personas_desde_lg_y_conserva_xl_flex', () => {
    const src = read('src/components/v2/ChatShell.tsx');
    expect(src).toContain('lg:flex');
    expect(src).toContain('xl:flex');
    expect(src).toContain('data-chat-info');
  });

  it('chat_room_info_usa_tokens_semanticos_success_y_warning', () => {
    const src = read('src/components/v2/ChatRoomInfo.tsx');
    expect(src).toContain('bg-success');
    expect(src).toContain('bg-warning');
    expect(src).not.toContain('bg-emerald-500');
    expect(src).not.toContain('bg-amber-500');
  });

  it('perfil_y_perfil_publico_envuelven_el_encabezado_en_superficie_elevada', () => {
    const ownProfile = read('src/routes/_app/perfil.tsx');
    const publicProfile = read('src/routes/_app/u/$personId.tsx');
    expect(ownProfile).toContain('rounded-2xl border border-line bg-surface p-5 shadow-e1');
    expect(ownProfile).toContain('max-w-[240px]');
    expect(publicProfile).toContain('rounded-2xl border border-line bg-surface p-5 shadow-e1');
  });

  it('appshell_alinea_el_header_desktop_con_max_w_7xl', () => {
    const shell = read('src/components/v2/layout/AppShell.tsx');
    expect(shell).toContain('max-w-7xl');
  });
});

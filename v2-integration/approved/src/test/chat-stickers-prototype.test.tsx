import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { renderSettled } from './render-settled';
import {
  ChatStickerPicker,
  LocalStickerBubble,
  type ChatStickerEntry,
} from '@/components/v2/ChatStickerPicker';

afterEach(async () => {
  await act(async () => {});
  cleanup();
});

const SAMPLE_ENTRIES: ChatStickerEntry[] = [
  {
    id: 'chat_neutro_001',
    slug: 'neutro-001',
    category: 'neutral',
    assetPath: '/stickers/v1/chat/chat-neutro-001.png',
    previewPath: '/stickers/v1/chat/chat-neutro-001.png',
    status: 'approved',
    sortOrder: 1,
    altText: 'Sticker neutro para chat 1',
    version: 'v1',
    tier: 'free',
  },
  {
    id: 'chat_neutro_061',
    slug: 'neutro-061',
    category: 'neutral',
    assetPath: '/stickers/v1/chat/chat-neutro-061.png',
    previewPath: '/stickers/v1/chat/chat-neutro-061.png',
    status: 'approved',
    sortOrder: 61,
    altText: 'Sticker neutro para chat 61',
    version: 'v1',
    tier: 'plus',
  },
  // Confirma que la clasificación depende del campo `tier` en el manifest y NO del número de archivo
  {
    id: 'chat_neutro_002',
    slug: 'neutro-002',
    category: 'neutral',
    assetPath: '/stickers/v1/chat/chat-neutro-002.png',
    previewPath: '/stickers/v1/chat/chat-neutro-002.png',
    status: 'approved',
    sortOrder: 2,
    altText: 'Sticker neutro para chat 2',
    version: 'v1',
    tier: 'plus',
  },
];

describe('ChatStickerPicker · Prototipo visual local', () => {
  it('separa Gratis y Chactivo Plus según el campo editable tier del manifest (no por número de archivo)', async () => {
    const onPick = vi.fn();
    await renderSettled(<ChatStickerPicker onPickSticker={onPick} initialEntries={SAMPLE_ENTRIES} />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir stickers' }));

    expect(screen.getByRole('tab', { name: /Gratis \(1\)/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Chactivo Plus \(2\)/i })).toBeInTheDocument();

    // Elegir un sticker Gratis llama a onPickSticker
    fireEvent.click(screen.getByRole('button', { name: 'Sticker neutro para chat 1' }));
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(SAMPLE_ENTRIES[0]);
  });

  it('bloquea stickers Plus y muestra aviso elegante sin disparar envío', async () => {
    const onPick = vi.fn();
    await renderSettled(<ChatStickerPicker onPickSticker={onPick} initialEntries={SAMPLE_ENTRIES} />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir stickers' }));
    fireEvent.click(screen.getByRole('tab', { name: /Chactivo Plus/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Sticker neutro para chat 61 (Plan Plus)' }));

    expect(onPick).not.toHaveBeenCalled();
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain('Pack Chactivo Plus');
    expect(notice.textContent).toContain('plan superior');
  });

  it('renderiza la burbuja de sticker en tamaño WhatsApp (128px desktop / 112px móvil) y transparencia pura', async () => {
    const { container } = await renderSettled(
      <ul>
        <LocalStickerBubble sticker={SAMPLE_ENTRIES[0]!} createdAt="2026-12-31T19:30:00.000Z" />
      </ul>,
    );

    const img = screen.getByRole('img', { name: 'Sticker neutro para chat 1' });
    expect(img).toHaveAttribute('width', '128');
    expect(img).toHaveAttribute('height', '128');
    expect(img.className).toContain('bg-transparent');
    const wrapper = img.parentElement;
    expect(wrapper?.className).toContain('h-28');
    expect(wrapper?.className).toContain('w-28');
    expect(wrapper?.className).toContain('sm:h-32');
    expect(wrapper?.className).toContain('sm:w-32');
    expect(container.textContent).toContain('Vista previa local');
  });

  it('reconcilia el catálogo real chat-stickers-manifest.json: 122 activos (57 free + 65 plus), 0 eliminados referenciados y paridad 1:1 con archivos físicos', () => {
    const stickersDir = join(process.cwd(), 'public', 'stickers', 'v1', 'chat');
    const manifestPath = join(stickersDir, 'chat-stickers-manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as ChatStickerEntry[];
    const physicalPngs = readdirSync(stickersDir).filter((f) => /\.png$/i.test(f)).sort();

    expect(manifest).toHaveLength(122);
    expect(physicalPngs).toHaveLength(122);
    expect(manifest.filter((e) => e.tier === 'free')).toHaveLength(57);
    expect(manifest.filter((e) => e.tier === 'plus')).toHaveLength(65);

    const ids = new Set(manifest.map((e) => e.id));
    expect(ids.has('chat_neutro_049')).toBe(false);
    expect(ids.has('chat_neutro_050')).toBe(false);
    expect(ids.has('chat_neutro_051')).toBe(false);

    const manifestFiles = new Set<string>();
    for (const entry of manifest) {
      expect(entry.tier === 'free' || entry.tier === 'plus').toBe(true);
      const file = basename(entry.assetPath);
      manifestFiles.add(file);
      expect(existsSync(join(stickersDir, file))).toBe(true);
    }
    expect(manifestFiles.size).toBe(122);
    for (const png of physicalPngs) {
      expect(manifestFiles.has(png)).toBe(true);
    }
  });
});

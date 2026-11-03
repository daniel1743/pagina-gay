/**
 * CH-01 A5.2 — Contrato de esquema requerido por los flujos certificados (local).
 *
 * Codifica el contrato que el producto EXIGE (servicios + migraciones). No certifica
 * el remoto: A5.2 demostró que el proyecto desplegado está en una generación previa
 * del esquema (ver informe). Este test evita que el contrato local se degrade y deja
 * explícito qué objetos deben existir en el proyecto Supabase de destino.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const migration = (name) => fs.readFileSync(path.join(root, 'supabase', 'migrations', name), 'utf8');
const service = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');

const identity = migration('202608270001_identity_profiles.sql');
const chat = migration('202608270002_chat_private_moderation.sql');
const rpc = migration('202608270006_private_chat_rpc.sql');

describe('Supabase required schema contract (A5.2)', () => {
  it('profiles expone los campos consumidos por los flujos certificados', () => {
    expect(identity).toContain('create table if not exists public.profiles');
    expect(identity).toContain('is_premium boolean not null default false');
    for (const column of ['id', 'username', 'avatar_url', 'profile_role', 'comuna', 'verified']) {
      expect(identity).toContain(column);
    }
  });

  it('messages define las columnas de lectura/envío y su relación con profiles', () => {
    expect(chat).toContain('create table if not exists public.messages');
    expect(chat).toContain('deleted_at timestamptz');
    expect(chat).toContain('client_id text');
    expect(chat).toContain('author_id uuid not null references public.profiles(id)');
    for (const column of ['media_path', 'media_bucket', 'media_mime', 'media_size', 'edited_at']) {
      expect(chat).toContain(column);
    }
    expect(chat).toContain('messages_room_created_idx');
  });

  it('el chat privado define conversaciones, miembros, mensajes y receipts', () => {
    expect(chat).toContain('create table if not exists public.conversations');
    expect(chat).toContain('last_message_preview');
    expect(chat).toContain('last_message_sender_id');
    expect(chat).toContain('create table if not exists public.conversation_members');
    expect(chat).toContain('left_at timestamptz');
    expect(chat).toContain('create table if not exists public.private_messages');
    expect(chat).toContain('sender_id uuid not null references public.profiles(id)');
    expect(chat).toContain('client_id text not null');
    expect(chat).toContain('private_messages_conversation_created_idx');
    expect(rpc).toContain('create table if not exists public.private_message_receipts');
  });

  it('los RPC usados por los flujos certificados están definidos localmente', () => {
    const required = [
      'get_or_create_direct_conversation',
      'send_private_message',
      'mark_private_message_receipts',
      'mark_private_conversation_read',
    ];
    for (const fn of required) {
      expect(rpc).toContain(`function public.${fn}`);
    }
    expect(service('src/services/supabasePrivateChatService.js')).toContain("rpc('get_or_create_direct_conversation'");
    expect(service('src/services/supabasePrivateChatService.js')).toContain("rpc('send_private_message'");
    expect(service('src/services/supabasePrivateChatService.js')).toContain("rpc('mark_private_message_receipts'");
  });

  it('los servicios de chat certificados consultan sólo columnas del contrato', () => {
    const publicChat = service('src/services/supabaseChatService.js');
    expect(publicChat).toContain(".is('deleted_at', null)");
    expect(publicChat).toContain("author:profiles(id, username, avatar_url)");
    expect(publicChat).toContain(".eq('room_id'");
    const privateChat = service('src/services/supabasePrivateChatService.js');
    expect(privateChat).toContain(".eq('conversation_id', conversationId)");
    expect(privateChat).toContain('is_premium');
  });
});

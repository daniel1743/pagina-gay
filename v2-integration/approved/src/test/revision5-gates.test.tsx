import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { gatePorts, effectiveAvailability, type ManifestFeature } from '@/v2/availability';
import { createUnavailablePorts } from '@/contracts/runtime';
import { AppProvider } from '@/v2/runtime';
import { OperationalButton } from '@/components/v2/ui/OperationalButton';
import type { Operation, Stream } from '@/contracts/ports';

afterEach(async () => { await act(async () => {}); cleanup(); });
const certified = (operation: string): ManifestFeature => ({ operation, group: 'test', classification: 'CERTIFIED_AVAILABLE', available: true, evidence: 'isolated-test', reasonCode: null });

describe('Independent mode and stream certification', () => {
  it('opin_list_live_may_be_independent_from_historical', async () => {
    const lookup = (op: string) => op === 'opin.list' ? certified(op) : null;
    expect(effectiveAvailability('opin.list', { input: { mode: 'live' } }, lookup).allowed).toBe(true);
    expect(effectiveAvailability('opin.list', { input: { mode: 'historical' } }, lookup).allowed).toBe(false);
  });
  it('opin_list_historical_blocked_when_opin_historical_unavailable', async () => {
    const inner = createUnavailablePorts();
    const invoke = vi.spyOn(inner, 'invoke');
    const lookup = (op: string) => op === 'opin.list' ? certified(op) : null;
    const r = await gatePorts(inner, lookup).invoke('opin.list', { mode: 'historical', cursor: null, limit: 10 }, { scopeRevision: 'valid' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('BACKEND_NOT_READY');
    expect(invoke).not.toHaveBeenCalled();
  });
  it.each(['auth', 'opin', 'notifications', 'conversation', 'room', 'presence', 'requests', 'reveal'] as const)('unavailable_%s_stream_does_not_call_inner_adapter', async (kind) => {
    const inner = createUnavailablePorts();
    const subscribe = vi.spyOn(inner, 'subscribe');
    const onStatus = vi.fn();
    const stream: Stream = kind === 'conversation' ? { kind, conversationId: 'c' } : kind === 'room' || kind === 'presence' ? { kind, roomId: 'r' } : { kind };
    const r = gatePorts(inner).subscribe(stream, { onStatus, onError: vi.fn(), onEvent: vi.fn() }, { scopeRevision: 'valid' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('BACKEND_NOT_READY');
    expect(subscribe).not.toHaveBeenCalled();
    expect(onStatus).not.toHaveBeenCalled();
  });
  it('operation_available_does_not_imply_stream_available', async () => {
    const inner = createUnavailablePorts();
    const subscribe = vi.spyOn(inner, 'subscribe');
    const lookup = (op: string) => op === 'opin.list' ? certified(op) : null;
    gatePorts(inner, lookup).subscribe({ kind: 'opin' }, { onStatus: vi.fn(), onError: vi.fn(), onEvent: vi.fn() }, { scopeRevision: 'valid' });
    expect(subscribe).not.toHaveBeenCalled();
  });
  it('certified stream forwards once, invalid scope never forwards', async () => {
    const inner = createUnavailablePorts();
    const subscribe = vi.spyOn(inner, 'subscribe');
    const gated = gatePorts(inner, certified);
    const callbacks = { onStatus: vi.fn(), onError: vi.fn(), onEvent: vi.fn() };
    gated.subscribe({ kind: 'auth' }, callbacks, { scopeRevision: '' });
    expect(subscribe).not.toHaveBeenCalled();
    gated.subscribe({ kind: 'auth' }, callbacks, { scopeRevision: 'valid' });
    expect(subscribe).toHaveBeenCalledTimes(1);
  });
});

describe('Visual action certification before click', () => {
  it.each<Operation>([
    'auth.requestRecovery', 'auth.completeRecovery',
    'photo.requestReveal', 'photo.respondReveal', 'photo.cancelReveal', 'photo.revokeReveal',
    'requests.send', 'requests.respond', 'requests.cancel', 'privateChat.send',
    'notifications.markRead',
    'presence.join', 'presence.heartbeat', 'presence.leave', 'opin.create', 'opin.addComment',
  ])('%s disabled despite positive entity permission', async (operation) => {
    const click = vi.fn();
    await renderSettled(<AppProvider><OperationalButton operation={operation} entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
  });

  // `photo.readOriginal` es la única acción de byte certificada, y la certificación
  // del manifiesto no sustituye el permiso del recurso: sigue habiendo dos mitades.
  it('certified action without entity permission stays disabled', async () => {
    const click = vi.fn();
    await renderSettled(<AppProvider><OperationalButton operation="photo.readOriginal" entityAllows={false} onClick={click}>Action</OperationalButton></AppProvider>);
    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
  });

  it('certified action that the entity allows becomes operable', async () => {
    const click = vi.fn();
    await renderSettled(<AppProvider><OperationalButton operation="photo.readOriginal" entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(click).toHaveBeenCalledTimes(1);
  });

  // El ciclo de subida está certificado desde
  // `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`; con permiso de entidad,
  // los cuatro controles son operables. La autorización de servidor sigue
  // decidiendo en cada RPC.
  it.each<Operation>(['photo.beginUpload', 'photo.upload', 'photo.activate', 'photo.cancel'])(
    '%s operable when certified and the entity allows it',
    async (operation) => {
      const click = vi.fn();
      await renderSettled(<AppProvider><OperationalButton operation={operation} entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
      const button = screen.getByRole('button', { name: 'Action' });
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(click).toHaveBeenCalledTimes(1);
    },
  );

  // `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` certifica sesión, reglas y
  // onboarding: con permiso de entidad, sus controles vuelven a ser operables.
  it.each<Operation>([
    'auth.getState', 'auth.signIn', 'auth.signUp', 'auth.signOut', 'app.getRules',
    'onboarding.getState', 'onboarding.acceptPolicyAge', 'onboarding.complete',
  ])('%s operable when certified by the auth/rules gate', async (operation) => {
    const click = vi.fn();
    await renderSettled(<AppProvider><OperationalButton operation={operation} entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
    const button = screen.getByRole('button', { name: 'Action' });
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(click).toHaveBeenCalledTimes(1);
  });

  // `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` certifica perfil y
  // denuncia: con permiso de entidad, sus controles vuelven a ser operables.
  // La autorización de servidor (RLS/RPC) sigue decidiendo en cada llamada.
  it.each<Operation>(['profile.updateOwn', 'safety.report'])(
    '%s operable when certified by the profile/people/safety gate',
    async (operation) => {
      const click = vi.fn();
      await renderSettled(<AppProvider><OperationalButton operation={operation} entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
      const button = screen.getByRole('button', { name: 'Action' });
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(click).toHaveBeenCalledTimes(1);
    },
  );

  // `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` certifica las tres operaciones
  // de la sala Principal: con permiso de entidad, sus controles vuelven a ser
  // operables. La elegibilidad y la autorización de servidor siguen decidiendo
  // en cada llamada.
  it.each<Operation>(['rooms.list', 'rooms.listMessages', 'rooms.send'])(
    '%s operable when certified by the principal gate',
    async (operation) => {
      const click = vi.fn();
      await renderSettled(<AppProvider><OperationalButton operation={operation} entityAllows onClick={click}>Action</OperationalButton></AppProvider>);
      const button = screen.getByRole('button', { name: 'Action' });
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(click).toHaveBeenCalledTimes(1);
    },
  );
});
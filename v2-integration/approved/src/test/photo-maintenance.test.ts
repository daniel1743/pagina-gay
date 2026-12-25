import { describe, expect, it } from 'vitest';
import { DEC04_TEMP_FILE_MAX_AGE_MINUTES, planPhotoMaintenance } from '@/server/photo/derivative/maintenance';
import { scanPhotoOrphans, type PhotoObjectRef } from '@/server/photo/derivative/orphan-scan';
import type { PhotoVersionRow } from '@/server/photo/derivative/contract';

const OWNER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const FOLDER = '75f3909d-bee7-43f5-a3cc-6cc80470c02c';
const NOW = '2026-11-02T12:00:00.000Z';
const OLD = '2026-11-02T10:00:00.000Z';

function row(overrides: Partial<PhotoVersionRow> = {}): PhotoVersionRow {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    profile_id: OWNER,
    state: 'pending_upload',
    version_no: 1,
    original_bucket: 'profile-original',
    original_path: `${OWNER}/${FOLDER}/original.jpg`,
    original_mime: 'image/jpeg',
    original_bytes: 100,
    blurred_path: null,
    created_at: OLD,
    ...overrides,
  };
}

function object(bucket: string, path: string, updatedAt = OLD): PhotoObjectRef {
  return { bucket, path, bytes: 100, updatedAt };
}

function reportFor(versions: PhotoVersionRow[], objects: PhotoObjectRef[]) {
  return scanPhotoOrphans({
    versions,
    objects,
    scannedAt: NOW,
    staleProcessingMinutes: 15,
    objectListingComplete: true,
  });
}

describe('mantenimiento de foto — planificador puro', () => {
  it('una subida pendiente caducada se marca failed y su objeto se borra', () => {
    const versions = [row()];
    const objects = [object('profile-original', versions[0]!.original_path)];
    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 15, now: NOW,
    });

    expect(plan.actions).toContainEqual(expect.objectContaining({ kind: 'mark_failed', reason: 'upload_expired' }));
    expect(plan.actions).toContainEqual(expect.objectContaining({ kind: 'delete_object', bucket: 'profile-original' }));
  });

  it('nunca toca objetos de otro perfil, aunque el escaneo los declare huérfanos', () => {
    const versions: PhotoVersionRow[] = [];
    const foreign = `${OTHER}/${FOLDER}/original.jpg`;
    const objects = [object('profile-original', foreign)];
    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 0, now: NOW,
    });

    expect(plan.actions.filter((a) => a.kind === 'delete_object')).toHaveLength(0);
    expect(plan.skipped.some((s) => s.why.includes('otro perfil'))).toBe(true);
  });

  it('nunca borra una ruta reclamada por una versión viva', () => {
    const live = row({ state: 'ready', blurred_path: `${OWNER}/${FOLDER}/blurred.webp` });
    const versions = [live];
    const objects = [
      object('profile-original', live.original_path),
      object('profile-blurred', live.blurred_path!),
    ];
    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 0, now: NOW, purgeRetired: true,
    });

    expect(plan.actions.filter((a) => a.kind === 'delete_object')).toHaveLength(0);
  });

  it('retired no se purga salvo autorización explícita', () => {
    const retired = row({ state: 'retired', blurred_path: `${OWNER}/${FOLDER}/blurred.webp` });
    const versions = [retired];
    const objects = [
      object('profile-original', retired.original_path),
      object('profile-blurred', retired.blurred_path!),
    ];
    const report = reportFor(versions, objects);

    const conservative = planPhotoMaintenance(report, versions, objects, {
      profileId: OWNER, olderThanMinutes: 0, now: NOW,
    });
    expect(conservative.actions.filter((a) => a.kind === 'delete_object')).toHaveLength(0);

    const authorized = planPhotoMaintenance(report, versions, objects, {
      profileId: OWNER, olderThanMinutes: 0, now: NOW, purgeRetired: true,
    });
    const deletes = authorized.actions.filter((a) => a.kind === 'delete_object');
    expect(deletes).toHaveLength(2);
    expect(deletes).toContainEqual(expect.objectContaining({ bucket: 'profile-original', path: retired.original_path }));
    expect(deletes).toContainEqual(expect.objectContaining({ bucket: 'profile-blurred', path: retired.blurred_path }));
  });

  it('DEC-04: al sustituir foto, purga original y derivado retired pero jamás toca el original activo ready', () => {
    const retiredFolder = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const activeFolder = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const retired = row({
      id: '44444444-4444-4444-8444-444444444444',
      state: 'retired',
      version_no: 1,
      original_path: `${OWNER}/${retiredFolder}/original.jpg`,
      blurred_path: `${OWNER}/${retiredFolder}/blurred.webp`,
    });
    const active = row({
      id: '55555555-5555-4555-8555-555555555555',
      state: 'ready',
      version_no: 2,
      original_path: `${OWNER}/${activeFolder}/original.jpg`,
      blurred_path: `${OWNER}/${activeFolder}/blurred.webp`,
    });
    const versions = [retired, active];
    const objects = [
      object('profile-original', retired.original_path),
      object('profile-blurred', retired.blurred_path!),
      object('profile-original', active.original_path),
      object('profile-blurred', active.blurred_path!),
    ];

    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 0, now: NOW, purgeRetired: true,
    });
    const deletes = plan.actions.filter((a) => a.kind === 'delete_object');
    expect(deletes).toHaveLength(2);
    expect(deletes.every((d) => d.path.includes(retiredFolder))).toBe(true);
    expect(deletes.some((d) => d.path.includes(activeFolder))).toBe(false);
  });

  it('DEC-04: pending_upload caducado no purga un original si otra versión viva lo referencia', () => {
    const sharedPath = `${OWNER}/${FOLDER}/original.jpg`;
    const expiredPending = row({
      id: '66666666-6666-4666-8666-666666666666',
      state: 'pending_upload',
      original_path: sharedPath,
    });
    const activeReady = row({
      id: '77777777-7777-4777-8777-777777777777',
      state: 'ready',
      version_no: 2,
      original_path: sharedPath,
      blurred_path: `${OWNER}/${FOLDER}/blurred.webp`,
    });
    const versions = [expiredPending, activeReady];
    const objects = [
      object('profile-original', sharedPath),
      object('profile-blurred', activeReady.blurred_path!),
    ];

    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 15, now: NOW,
    });
    expect(plan.actions).toContainEqual(expect.objectContaining({ kind: 'mark_failed', versionId: expiredPending.id, reason: 'upload_expired' }));
    expect(plan.actions.filter((a) => a.kind === 'delete_object')).toHaveLength(0);
    expect(plan.skipped.some((s) => s.why.includes('versión viva'))).toBe(true);
  });

  it('DEC-04: el plazo por defecto para archivos temporales es de 24 horas (1440 min)', () => {
    expect(DEC04_TEMP_FILE_MAX_AGE_MINUTES).toBe(1440);
  });

  it('no actúa sobre un objeto que todavía no supera el umbral', () => {
    const fresh = row({ created_at: NOW });
    const versions = [fresh];
    const objects = [object('profile-original', fresh.original_path, NOW)];
    const plan = planPhotoMaintenance(reportFor(versions, objects), versions, objects, {
      profileId: OWNER, olderThanMinutes: 30, now: NOW,
    });
    expect(plan.actions).toHaveLength(0);
  });
});

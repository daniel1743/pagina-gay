import { describe, expect, it } from 'vitest';
import { planPhotoMaintenance } from '@/server/photo/derivative/maintenance';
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
    expect(authorized.actions.filter((a) => a.kind === 'delete_object')).toHaveLength(1);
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

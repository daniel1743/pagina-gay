/**
 * Escaneo de huérfanos — pruebas locales, sin red y sin Storage.
 *
 * El escaneo es una función pura sobre filas y objetos ficticios. Aquí no se
 * borra nada: se comprueba que encuentra lo que debe y que no tiene con qué
 * borrar.
 */

import { describe, expect, it } from 'vitest';
import type { PhotoVersionRow } from '@/server/photo/derivative/contract.ts';
import * as scanModule from '@/server/photo/derivative/orphan-scan.ts';
import {
  scanPhotoOrphans,
  type FindingKind,
  type OrphanScanReport,
  type PhotoObjectRef,
} from '@/server/photo/derivative/orphan-scan.ts';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const VERSION = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const FOLDER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ORIGINAL_PATH = `${PROFILE}/${FOLDER}/original.jpeg`;
const DERIVATIVE_PATH = `${PROFILE}/${FOLDER}/blurred.webp`;
const SCANNED_AT = '2026-10-30T12:00:00.000Z';

function makeRow(overrides: Partial<PhotoVersionRow> = {}): PhotoVersionRow {
  return {
    id: VERSION,
    profile_id: PROFILE,
    state: 'ready',
    version_no: 1,
    original_bucket: 'profile-original',
    original_path: ORIGINAL_PATH,
    original_mime: 'image/jpeg',
    original_bytes: 4096,
    blurred_path: DERIVATIVE_PATH,
    created_at: '2026-10-30T11:55:00.000Z',
    ...overrides,
  };
}

function makeObject(bucket: string, path: string): PhotoObjectRef {
  return { bucket, path, bytes: 4096, updatedAt: '2026-10-30T11:56:00.000Z' };
}

function kinds(report: OrphanScanReport): FindingKind[] {
  return report.findings.map((finding) => finding.kind);
}

describe('escaneo de huerfanos de foto', () => {
  it('estado sano: fila ready con original y derivado no produce hallazgos', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow()],
      objects: [
        makeObject('profile-original', ORIGINAL_PATH),
        makeObject('profile-blurred', DERIVATIVE_PATH),
      ],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(report.findings).toEqual([]);
    expect(report.complete).toBe(true);
    expect(report.versionsInspected).toBe(1);
    expect(report.objectsInspected).toBe(2);
  });

  it('db_row_without_object: fila en processing sin el original', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'processing', blurred_path: null, created_at: SCANNED_AT })],
      objects: [],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(kinds(report)).toContain('db_row_without_object');
  });

  it('db_row_without_object: pending_upload viejo sin objeto se reporta con severidad baja', () => {
    const report = scanPhotoOrphans({
      versions: [
        makeRow({
          state: 'pending_upload',
          blurred_path: null,
          created_at: '2026-10-30T08:00:00.000Z',
        }),
      ],
      objects: [],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    const finding = report.findings.find((f) => f.kind === 'db_row_without_object');
    expect(finding?.severity).toBe('low');
  });

  it('object_without_db_row: objetos que ninguna fila declara', () => {
    const report = scanPhotoOrphans({
      versions: [],
      objects: [
        makeObject('profile-original', ORIGINAL_PATH),
        makeObject('profile-blurred', DERIVATIVE_PATH),
      ],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(report.candidateCounts.object_without_db_row).toBe(2);
  });

  it('original_without_derivative: ready sin derivado en Storage', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow()],
      objects: [makeObject('profile-original', ORIGINAL_PATH)],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(kinds(report)).toContain('original_without_derivative');
  });

  it('derivative_without_live_version: derivado de una version ya retirada', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'retired' })],
      objects: [
        makeObject('profile-original', ORIGINAL_PATH),
        makeObject('profile-blurred', DERIVATIVE_PATH),
      ],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(kinds(report)).toContain('derivative_without_live_version');
    expect(kinds(report)).toContain('retired_with_objects');
  });

  it('stale_processing: processing que no avanza, con la cota declarada', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'processing', blurred_path: null, created_at: '2026-10-30T09:00:00.000Z' })],
      objects: [makeObject('profile-original', ORIGINAL_PATH)],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    const finding = report.findings.find((f) => f.kind === 'stale_processing');
    expect(finding?.detail).toContain('cota superior');
    expect(report.staleProcessingMinutes).toBe(30);
    expect(kinds(report)).toContain('original_without_derivative');
  });

  it('failed_with_residual_objects: failed que dejo el original', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'failed', blurred_path: null })],
      objects: [makeObject('profile-original', ORIGINAL_PATH)],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    const finding = report.findings.find((f) => f.kind === 'failed_with_residual_objects');
    expect(finding?.policy).toBe('UNKNOWN');
  });

  it('retired_with_objects: politica UNKNOWN, sin propuesta de borrado', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'retired' })],
      objects: [makeObject('profile-original', ORIGINAL_PATH)],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    const finding = report.findings.find((f) => f.kind === 'retired_with_objects');
    expect(finding?.policy).toBe('UNKNOWN');
    expect(finding?.detail).toContain('sin regla de purga');
  });

  it('inconsistent_path: un blurred_path de otra generacion no se corrige', () => {
    const drifted = `${PROFILE}/${VERSION}/blurred.webp`;
    const report = scanPhotoOrphans({
      versions: [makeRow({ blurred_path: drifted })],
      objects: [
        makeObject('profile-original', ORIGINAL_PATH),
        makeObject('profile-blurred', DERIVATIVE_PATH),
      ],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    const finding = report.findings.find(
      (f) => f.kind === 'inconsistent_path' && f.path === drifted,
    );
    expect(finding?.severity).toBe('medium');
  });

  it('inconsistent_path: ruta de original con prefijo de otro perfil', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ original_path: `${FOLDER}/${FOLDER}/original.jpeg` })],
      objects: [],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(kinds(report)).toContain('inconsistent_path');
  });

  it('NO_AUTODELETE: modo READ_ONLY y el modulo no exporta nada que borre', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow({ state: 'retired' })],
      objects: [makeObject('profile-original', ORIGINAL_PATH)],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(report.mode).toBe('READ_ONLY');
    expect(report.autoDelete).toBe(false);
    expect(report.autoRepair).toBe(false);
    expect(report.findings.every((f) => f.policy === 'REPORT_ONLY' || f.policy === 'UNKNOWN')).toBe(true);
    // Garantía estructural: el namespace sólo expone la función de escaneo.
    expect(Object.keys(scanModule)).toEqual(['scanPhotoOrphans']);
  });

  it('recorrido truncado: el informe no puede declarar que no hay huerfanos', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow()],
      objects: [],
      scannedAt: SCANNED_AT,
      objectListingComplete: false,
    });

    expect(report.complete).toBe(false);
    expect(report.limitations.join(' ')).toContain('truncado');
  });

  it('un objeto de otro bucket no se cuenta como huerfano de foto', () => {
    const report = scanPhotoOrphans({
      versions: [makeRow()],
      objects: [
        makeObject('profile-original', ORIGINAL_PATH),
        makeObject('profile-blurred', DERIVATIVE_PATH),
        makeObject('user-media', 'avatar.png'),
      ],
      scannedAt: SCANNED_AT,
      objectListingComplete: true,
    });

    expect(report.findings).toEqual([]);
    expect(report.limitations.join(' ')).toContain('solo se inspeccionan');
  });
});

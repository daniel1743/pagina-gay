import { useState } from 'react';
import { cn } from '@/lib/utils';

export type CanonicalRoleStickerKey =
  | 'activo'
  | 'pasivo'
  | 'versatil'
  | 'versatil_activo'
  | 'versatil_pasivo';

export type RoleStickerSpec = Readonly<{
  key: CanonicalRoleStickerKey;
  slug: string;
  displayName: string;
  assetPath: string;
  altText: string;
}>;

/**
 * Catálogo cerrado de los 5 stickers de rol separados por Codex (`public/stickers/v1/roles/`).
 * No inventa roles adicionales ni altera los archivos PNG originales.
 */
export const ROLE_STICKERS: Readonly<Record<CanonicalRoleStickerKey, RoleStickerSpec>> = Object.freeze({
  activo: {
    key: 'activo',
    slug: 'activo',
    displayName: 'Activo',
    assetPath: '/stickers/v1/roles/role-activo.png',
    altText: 'Insignia de rol Activo',
  },
  pasivo: {
    key: 'pasivo',
    slug: 'pasivo',
    displayName: 'Pasivo',
    assetPath: '/stickers/v1/roles/role-pasivo.png',
    altText: 'Insignia de rol Pasivo',
  },
  versatil: {
    key: 'versatil',
    slug: 'versatil',
    displayName: 'Versátil',
    assetPath: '/stickers/v1/roles/role-versatil.png',
    altText: 'Insignia de rol Versátil',
  },
  versatil_activo: {
    key: 'versatil_activo',
    slug: 'versatil-activo',
    displayName: 'Versátil activo',
    assetPath: '/stickers/v1/roles/role-versatil-activo.png',
    altText: 'Insignia de rol Versátil activo',
  },
  versatil_pasivo: {
    key: 'versatil_pasivo',
    slug: 'versatil-pasivo',
    displayName: 'Versátil pasivo',
    assetPath: '/stickers/v1/roles/role-versatil-pasivo.png',
    altText: 'Insignia de rol Versátil pasivo',
  },
});

const ROLE_LOOKUP: Readonly<Record<string, CanonicalRoleStickerKey>> = Object.freeze({
  activo: 'activo',
  pasivo: 'pasivo',
  versatil: 'versatil',
  'versatil activo': 'versatil_activo',
  'versatil act': 'versatil_activo',
  'vers activo': 'versatil_activo',
  versatil_activo: 'versatil_activo',
  'versatil-activo': 'versatil_activo',
  'versatil pasivo': 'versatil_pasivo',
  'versatil pas': 'versatil_pasivo',
  'vers pasivo': 'versatil_pasivo',
  versatil_pasivo: 'versatil_pasivo',
  'versatil-pasivo': 'versatil_pasivo',
});

export function resolveRoleSticker(rawRole: string | null | undefined): RoleStickerSpec | null {
  if (typeof rawRole !== 'string') return null;
  const normalized = rawRole
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!normalized) return null;
  const key = ROLE_LOOKUP[normalized];
  return key ? ROLE_STICKERS[key] : null;
}

/**
 * Distintivo visual pequeño de rol para encabezados de perfil (propio y "Ver como otros").
 * - Desktop: 24px (sm:h-6 sm:w-6) inmediatamente a la derecha del nombre (gap 8px).
 * - Móvil: 22px (h-[22px] w-[22px]) a la derecha del nombre o debajo si no hay espacio.
 * - Transparencia pura: sin fondo blanco ni marco cuadrado.
 * - Si no existe rol autorizado, no renderiza nada.
 */
export function RoleStickerBadge({
  role,
  className,
}: {
  role: string | null | undefined;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const sticker = resolveRoleSticker(role);
  if (!sticker || failedSrc === sticker.assetPath) return null;

  return (
    <img
      src={sticker.assetPath}
      alt={sticker.altText}
      title={sticker.displayName}
      width={24}
      height={24}
      loading="lazy"
      decoding="async"
      draggable={false}
      data-role-sticker={sticker.key}
      onError={() => setFailedSrc(sticker.assetPath)}
      className={cn(
        'inline-block h-[22px] w-[22px] shrink-0 select-none border-0 bg-transparent object-contain align-middle sm:h-6 sm:w-6',
        className,
      )}
    />
  );
}

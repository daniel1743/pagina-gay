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
 * Distintivo visual de rol para encabezados de perfil (propio y "Ver como otros").
 * - Desktop: 36px (sm:h-9 sm:w-9) inmediatamente a la derecha del nombre (gap 8px).
 * - Móvil: 32px (h-8 w-8) a la derecha del nombre o debajo si no hay espacio.
 * - Incluye etiqueta textual discreta junto al sticker (Activo, Pasivo, Versátil, Versátil activo, Versátil pasivo).
 * - Transparencia pura: sin fondo blanco ni marco cuadrado.
 * - Si no existe rol autorizado, no renderiza nada.
 */
export function RoleStickerBadge({
  role,
  size = 'default',
  className,
}: {
  role: string | null | undefined;
  size?: 'default' | 'quickView';
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const sticker = resolveRoleSticker(role);
  if (!sticker || failedSrc === sticker.assetPath) return null;

  const isQuickView = size === 'quickView';
  const dim = isQuickView ? 54 : 36;

  return (
    <span
      tabIndex={0}
      aria-label={sticker.altText}
      data-role-sticker-badge={sticker.key}
      data-role-sticker-size={size}
      className={cn(
        'group inline-flex shrink-0 cursor-pointer items-center rounded-md bg-transparent align-middle focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40',
        isQuickView ? 'gap-2.5' : 'gap-1.5',
        className,
      )}
    >
      <img
        src={sticker.assetPath}
        alt={sticker.altText}
        width={dim}
        height={dim}
        loading="lazy"
        decoding="async"
        draggable={false}
        data-role-sticker={sticker.key}
        onError={() => setFailedSrc(sticker.assetPath)}
        className={cn(
          'inline-block shrink-0 origin-center select-none border-0 bg-transparent object-contain transition-transform duration-150 ease-out will-change-transform',
          isQuickView
            ? 'h-12 w-12 group-hover:scale-[1.15] group-focus:scale-[1.15] group-active:scale-[1.15] sm:h-[54px] sm:w-[54px]'
            : 'h-8 w-8 group-hover:scale-[1.4] group-focus:scale-[1.4] group-active:scale-[1.4] sm:h-9 sm:w-9',
        )}
      />
      <span
        data-role-sticker-label
        className={cn(
          'whitespace-nowrap leading-none',
          isQuickView
            ? 'text-[14.5px] font-bold text-fg'
            : 'text-[12.5px] font-medium text-fg-muted sm:text-[13px]',
        )}
      >
        {sticker.displayName}
      </span>
    </span>
  );
}

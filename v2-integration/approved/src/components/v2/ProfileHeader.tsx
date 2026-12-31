import type { ReactNode } from 'react';
import { MapPinIcon } from 'lucide-react';
import type { ProfileVM } from '@/contracts/models';
import { PhotoAvatar } from './views';
import { RoleStickerBadge } from './RoleStickerBadge';
import { ProfileDiscreteTags } from './ProfileDetailsSections';
import { displayComunaName } from '@/v2/comunas-chile';

export function ProfileHeader({ p, actions }: { p: ProfileVM; actions?: ReactNode }) {
  const comuna = displayComunaName(p.city);
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
        <div className="relative shrink-0 self-center sm:self-start">
          <PhotoAvatar photo={p.photo} name={p.displayName} size="xl" />
          {p.presence === 'online' && (
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-surface bg-success" aria-label="En línea" />
          )}
        </div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start" data-profile-name-row>
            <h1 className="text-[28px] font-extrabold leading-9 tracking-[-0.7px] text-fg sm:text-[30px]">{p.displayName}</h1>
            <RoleStickerBadge role={p.roleBadge} />
          </div>
          {comuna && <p className="mt-1.5 flex items-center justify-center gap-1.5 text-sm text-fg-muted sm:justify-start"><MapPinIcon className="h-4 w-4" aria-hidden />{comuna}</p>}
          <ProfileDiscreteTags presence={p.presence} isNew={p.isNew} align="responsive-center" />
        </div>
      </div>
      {actions && <div className="flex flex-wrap justify-center gap-2 sm:justify-start">{actions}</div>}
    </div>
  );
}

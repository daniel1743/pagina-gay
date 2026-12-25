import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import type { OwnProfileVM } from '@/contracts/models';
import { useApp, useMutation } from '@/v2/runtime';
import { OperationalButton } from './ui/OperationalButton';
import { Input } from './ui/Input';
import { Textarea } from './ui/Textarea';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { EntryProfileForm } from './EntryProfileForm';

export function ProfileEditor({ profile, refresh, variant = 'secondary' }: { profile: OwnProfileVM; refresh: () => void; variant?: 'primary' | 'secondary' }) {
  const { bumpScope } = useApp();
  const [open, setOpen] = useState(false);
  const [displayName, setName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? '');
  const update = useMutation('profile.updateOwn');
  if (!profile.canEdit) return null;
  return (
    <>
      <OperationalButton operation="profile.updateOwn" variant={variant} leftIcon={<PencilIcon className="h-4 w-4" aria-hidden />} onClick={() => setOpen(true)}>
        Editar perfil
      </OperationalButton>
      <Modal open={open} onClose={() => setOpen(false)} title="Editar mi perfil">
        <div className="space-y-6">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await update.run({ patch: { displayName, bio: bio || null } });
              if (r.ok) { bumpScope(); setOpen(false); }
            }}
          >
            <Input label="Nombre visible" value={displayName} onChange={(e) => setName(e.target.value)} />
            <Textarea label="Biografía" value={bio} onChange={(e) => setBio(e.target.value)} />
            {update.error && <FormAlert tone="error" title={update.error.message} />}
            <OperationalButton operation="profile.updateOwn" type="submit" loading={update.pending} disabled={!displayName.trim()}>
              Guardar nombre y bio
            </OperationalButton>
          </form>
          <div className="border-t border-line pt-5">
            <h3 className="mb-3 text-sm font-bold text-fg">Comuna, rol y preferencias</h3>
            <EntryProfileForm
              profileId={profile.id}
              initialCity={profile.city}
              displayName={displayName}
              serverValues={profile.entryProfile}
              submitLabel="Guardar comuna, rol y preferencias"
              compact
              onSaved={() => { setOpen(false); }}
            />
          </div>
        </div>
      </Modal>
    </>
  );
}

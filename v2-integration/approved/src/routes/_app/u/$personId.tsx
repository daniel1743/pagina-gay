import { createFileRoute } from '@tanstack/react-router';
import { ResourceView } from '@/components/v2/ResourceView';
import { ProfileHeader } from '@/components/v2/ProfileHeader';
import { ProfileDetailsSections, ProfilePublicActions } from '@/components/v2/ProfileDetailsSections';
import { PageContainer } from '@/components/v2/views';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/u/$personId')({ head: () => privateHead('Perfil'), component: PublicProfile });

function PublicProfile() {
  const { personId } = Route.useParams();
  const profile = useOp('profile.get', { profileId: personId }, [personId]);
  return (
    <PageContainer className="max-w-4xl">
      <ResourceView resource={profile} empty={{ title: 'Perfil no disponible' }}>
        {(p) => (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-6">
              <ProfileHeader p={p} actions={<ProfilePublicActions />} />
            </div>
            <ProfileDetailsSections
              bio={p.bio}
              city={p.city}
              presence={p.presence}
              isNew={p.isNew}
            />
          </div>
        )}
      </ResourceView>
    </PageContainer>
  );
}

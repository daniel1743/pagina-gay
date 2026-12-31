import { createFileRoute } from '@tanstack/react-router';
import { ResourceView } from '@/components/v2/ResourceView';
import { ProfileHeader } from '@/components/v2/ProfileHeader';
import { ProfileDetailsSections } from '@/components/v2/ProfileDetailsSections';
import { PageContainer } from '@/components/v2/views';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { BlockAction, ReportAction } from '@/components/v2/SafetyActions';

export const Route = createFileRoute('/_app/u/$personId')({ head: () => privateHead('Perfil'), component: PublicProfile });

function PublicProfile() {
  const { personId } = Route.useParams();
  const profile = useOp('profile.get', { profileId: personId }, [personId]);
  return (
    <PageContainer className="max-w-5xl">
      <ResourceView resource={profile} empty={{ title: 'Perfil no disponible' }}>
        {(p) => (
          <div className="space-y-5">
            <div className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-e1 sm:p-6">
              <ProfileHeader p={p} />
              {(p.canBlock || p.canReport) && (
                <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                  {p.canBlock && <BlockAction profileId={p.id} refresh={profile.retry} />}
                  {p.canReport && <ReportAction targetType="profile" targetId={p.id} />}
                </div>
              )}
            </div>
            <ProfileDetailsSections bio={p.bio} />
          </div>
        )}
      </ResourceView>
    </PageContainer>
  );
}

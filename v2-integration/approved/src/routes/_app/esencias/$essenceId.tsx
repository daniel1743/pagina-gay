import { createFileRoute } from '@tanstack/react-router';
import { EssenceCard } from '@/components/v2/Essences';
import { ResourceView } from '@/components/v2/ResourceView';
import { PageContainer } from '@/components/v2/views';
import { essencesPorts } from '@/proposals/essences';
import { useProposalResource } from '@/v2/proposal';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/esencias/$essenceId')({
  head: () => privateHead('Esencia'),
  component: EssenceDetailPage,
});

function EssenceDetailPage() {
  const { essenceId } = Route.useParams();
  const essence = useProposalResource(() => essencesPorts.getEssence({ essenceId }), [essenceId]);
  return (
    <PageContainer className="max-w-3xl space-y-4">
      <ResourceView resource={essence} empty={{ title: 'Esencia no disponible', description: 'No existe o no tienes acceso.' }}>
        {(item) => (
          <>
            <EssenceCard essence={item} />
          </>
        )}
      </ResourceView>
    </PageContainer>
  );
}

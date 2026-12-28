import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { EssenceComposerSection, EssenceFeed } from '@/components/v2/Essences';
import { PageContainer, WithRules } from '@/components/v2/views';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/esencias/')({
  head: () => privateHead('Esencias'),
  component: EssencesPage,
});

function EssencesPage() {
  const [revision, setRevision] = useState(0);
  return (
    <PageContainer className="max-w-4xl">
      <header className="mb-6">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-fg sm:text-[32px]">Esencias</h1>
        <p className="mt-1 text-[15px] text-fg-muted">Publicaciones breves para contar qué estás pensando ahora.</p>
      </header>
      <WithRules>
        {(rules) => (
          <>
            <EssenceComposerSection onPublished={() => setRevision((n) => n + 1)} />
            <EssenceFeed limit={rules.pageLimitMax} revision={revision} />
          </>
        )}
      </WithRules>
    </PageContainer>
  );
}

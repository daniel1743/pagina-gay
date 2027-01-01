import { useMemo } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import {
  OpinVisualMediaExploration,
  OPIN_VISUAL_PAGE_SIZE,
  createOpinVisualQaPosts,
} from '@/components/v2/OpinVisualExploration';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/opin/')({
  head: () => privateHead('OPIN'),
  component: OpinVisualLocalReviewRoute,
});

/**
 * Vista visual local de OPIN (`CHACTIVO_OPIN_CARD_FOOTER_AND_PAGINATION_R1`).
 * Usa exclusivamente datos QA visuales locales (`QA_VISUAL_ONLY`, 45 OPIN -> 3 páginas de 20)
 * sin SQL, sin persistencia y sin abrir capabilities.
 */
function OpinVisualLocalReviewRoute() {
  const qa = useMemo(() => createOpinVisualQaPosts(45), []);
  return (
    <OpinVisualMediaExploration
      posts={qa.posts}
      postMetaById={qa.metaById}
      pageSize={OPIN_VISUAL_PAGE_SIZE}
      qaVisualMode
    />
  );
}

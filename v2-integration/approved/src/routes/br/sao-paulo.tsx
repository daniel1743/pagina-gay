import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

export const Route = createFileRoute('/br/sao-paulo')({
  head: () => publicLandingHead('/br/sao-paulo'),
  component: () => <PreservedPage content={preservedLandings['/br/sao-paulo']!} />,
});

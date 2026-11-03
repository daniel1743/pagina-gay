import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

export const Route = createFileRoute('/ar/')({
  head: () => publicLandingHead('/ar'),
  component: () => <PreservedPage content={preservedLandings['/ar']!} />,
});

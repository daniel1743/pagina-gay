import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

export const Route = createFileRoute('/ar/buenos-aires')({
  head: () => publicLandingHead('/ar/buenos-aires'),
  component: () => <PreservedPage content={preservedLandings['/ar/buenos-aires']!} />,
});

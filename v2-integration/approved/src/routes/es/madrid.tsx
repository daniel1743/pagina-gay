import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

export const Route = createFileRoute('/es/madrid')({
  head: () => publicLandingHead('/es/madrid'),
  component: () => <PreservedPage content={preservedLandings['/es/madrid']!} />,
});

import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

/** Superficie pública preservada de V1 (ver V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_AUDIT_R1). */
export const Route = createFileRoute('/mas-30')({
  head: () => publicLandingHead('/mas-30'),
  component: () => <PreservedPage content={preservedLandings['/mas-30']!} />,
});

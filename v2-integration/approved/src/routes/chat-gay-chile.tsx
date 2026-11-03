import { createFileRoute } from '@tanstack/react-router';
import { PreservedPage } from '@/components/v2/PreservedPage';
import { preservedLandings } from '@/v2/preserved-content';
import { publicLandingHead } from '@/v2/seo';

/** Superficie pública preservada de V1 (ver V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_AUDIT_R1). */
export const Route = createFileRoute('/chat-gay-chile')({
  head: () => publicLandingHead('/chat-gay-chile'),
  component: () => <PreservedPage content={preservedLandings['/chat-gay-chile']!} />,
});

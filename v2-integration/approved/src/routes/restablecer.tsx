import { createFileRoute } from '@tanstack/react-router';
import { ResetForm } from '@/components/v2/AuthForms';
import { privateHead } from '@/v2/seo';
export const Route = createFileRoute('/restablecer')({
  head: () => privateHead('Nueva contraseña'),
  component: ResetForm,
});

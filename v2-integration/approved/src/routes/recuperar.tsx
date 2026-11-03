import { createFileRoute } from '@tanstack/react-router';
import { RecoverForm } from '@/components/v2/AuthForms';
import { publicHead } from '@/v2/seo';
export const Route = createFileRoute('/recuperar')({
  head: () => publicHead('Recuperar acceso', 'Recupera el acceso a tu cuenta de Chactivo.', '/recuperar', false),
  component: RecoverForm,
});

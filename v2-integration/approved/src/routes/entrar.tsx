import { createFileRoute } from '@tanstack/react-router';
import { LoginForm } from '@/components/v2/AuthForms';
import { publicHead } from '@/v2/seo';
export const Route = createFileRoute('/entrar')({
  // Superficie de acceso: canónica, pero nunca indexable (paridad con V1 /auth).
  head: () => publicHead('Entrar', 'Entra en Chactivo para acceder a la conversación en vivo y a las personas.', '/entrar', false),
  component: LoginForm,
});

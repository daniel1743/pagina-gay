import { createFileRoute } from '@tanstack/react-router';
import { RegisterForm } from '@/components/v2/AuthForms';
import { publicHead } from '@/v2/seo';
export const Route = createFileRoute('/crear-cuenta')({
  // Registro: canónica, pero nunca indexable (es una superficie de autenticación).
  head: () => publicHead('Crear cuenta', 'Crea tu cuenta gratuita en Chactivo. Sólo para mayores de 18 años.', '/crear-cuenta', false),
  component: RegisterForm,
});

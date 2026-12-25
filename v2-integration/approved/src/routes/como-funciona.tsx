import { createFileRoute, Link } from '@tanstack/react-router';
import {
  CameraIcon,
  CheckCircle2Icon,
  ClockIcon,
  MessagesSquareIcon,
  ShieldCheckIcon,
  UserPlusIcon,
  UsersIcon,
} from 'lucide-react';
import { EditorialShell } from '@/components/v2/EditorialShell';
import { publicHead } from '@/v2/seo';

export const Route = createFileRoute('/como-funciona')({
  head: () =>
    publicHead(
      'Cómo funciona',
      'Guía clara de cómo funciona Chactivo V2: registro 18+, perfil con comuna sin GPS, Sala Principal, Personas, fotografías difuminadas y funciones realmente disponibles.',
      '/como-funciona',
      true,
    ),
  component: ComoFuncionaPage,
});

const steps = [
  {
    number: '01',
    icon: UserPlusIcon,
    title: 'Registro y perfil de entrada',
    body: 'Crea tu cuenta gratuita con nombre visible, correo electrónico y contraseña. Debes ser mayor de 18 años: no hay acceso de invitado. Luego completas tu perfil eligiendo tu comuna en Chile (sin GPS) y, si deseas, tus preferencias y si quieres mostrar tu insignia de rol.',
  },
  {
    number: '02',
    icon: CameraIcon,
    title: 'Subir tu fotografía o elegir avatar temporal',
    body: 'Subir tu fotografía personal es la opción principal: tu imagen original permanece privada en el servidor mientras la comunidad ve una versión difuminada. Como segunda opción en tu primera visita puedes usar un avatar temporal (retrato temporal difuminado, nunca un perfil real) por hasta 24 horas en esa sesión; recargar no cuenta como nueva visita.',
  },
  {
    number: '03',
    icon: MessagesSquareIcon,
    title: 'Sala Principal en vivo',
    body: 'Entras a la Sala Principal para conversar en tiempo real con personas reales de Chile y Santiago. Si la sala está tranquila, se muestra tal cual: nunca simulamos usuarios ni conversaciones automáticas.',
  },
  {
    number: '04',
    icon: UsersIcon,
    title: 'Personas y presencia',
    body: 'Desde Personas puedes explorar perfiles de la comunidad con nombre, comuna y foto difuminada. El panel avanzado de presencia en tiempo real está en preparación y sólo se habilitará cuando esté certificado.',
  },
];

const featureStatus: readonly {
  feature: string;
  status: 'disponible' | 'preparacion';
  detail: string;
}[] = [
  {
    feature: 'Registro e inicio de sesión (18+)',
    status: 'disponible',
    detail: 'Cuenta registrada obligatoria con correo y contraseña. Sin modo invitado.',
  },
  {
    feature: 'Perfil con comuna de Chile y control de rol',
    status: 'disponible',
    detail: 'Comuna desde catálogo oficial sin GPS; rol y preferencias opcionales con visibilidad controlada por ti.',
  },
  {
    feature: 'Sala Principal en tiempo real',
    status: 'disponible',
    detail: 'Conversación pública en vivo con personas reales, sin bots ni relleno artificial.',
  },
  {
    feature: 'Directorio de Personas',
    status: 'disponible',
    detail: 'Exploración de perfiles reales con foto difuminada y acceso a controles de seguridad.',
  },
  {
    feature: 'Protección de fotografías y avatar temporal 24h',
    status: 'disponible',
    detail: 'Opción principal: foto personal con original privada y blur público. Segunda opción: retratos temporales difuminados en primera visita (máx. 24 h; recargar no reinicia la visita).',
  },
  {
    feature: 'Bloqueo y denuncia de usuarios',
    status: 'disponible',
    detail: 'Herramientas activas para bloquear interacciones y enviar reportes con comprobante de estado.',
  },
  {
    feature: 'Chat privado y solicitudes de mensaje',
    status: 'preparacion',
    detail: 'Se habilitará progresivamente cuando complete su certificación de extremo a extremo.',
  },
  {
    feature: 'Revelación selectiva de foto original y galería multi-foto',
    status: 'preparacion',
    detail: 'Mientras no esté certificada, tu foto original sigue privada y sólo se muestra la versión difuminada principal.',
  },
  {
    feature: 'OPIN y Esencias',
    status: 'preparacion',
    detail: 'Ocultos hasta contar con disponibilidad certificada. No anunciamos funciones que aún no operan.',
  },
  {
    feature: 'Recuperación de contraseña, notificaciones y preferencias avanzadas',
    status: 'preparacion',
    detail: 'Las pantallas informativas existen, pero su escritura/envío en backend permanece en certificación antes de habilitarse.',
  },
  {
    feature: 'Eliminación autogestionada y exportación de datos',
    status: 'preparacion',
    detail: 'En desarrollo junto con el borrado verificado de archivos en almacenamiento y la política de retención.',
  },
];

function ComoFuncionaPage() {
  return (
    <EditorialShell
      currentPath="/como-funciona"
      badge="Guía de uso"
      title="Cómo funciona Chactivo V2"
      lead="Un recorrido claro y honesto por el registro, la Sala Principal, Personas, la protección de fotografías y las funciones realmente disponibles hoy."
      metaNote="Actualizado conforme a las capacidades certificadas de Chactivo V2"
    >
      <section aria-labelledby="pasos-funcionamiento">
        <h2 id="pasos-funcionamiento" className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">
          De tu registro a la conversación
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-2">
          {steps.map((step) => (
            <li key={step.number} className="rounded-2xl border border-line bg-surface p-6 shadow-e1">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                  <step.icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="text-[13px] font-extrabold tracking-widest text-brand-strong">{step.number}</span>
              </div>
              <h3 className="mt-4 text-[18px] font-bold text-fg">{step.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-fg-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fotos-privacidad" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-strong">
            <ShieldCheckIcon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 id="fotos-privacidad" className="text-[22px] font-extrabold tracking-tight text-fg">
              Fotografías, comuna y control de visibilidad
            </h2>
            <p className="mt-2 text-[15px] leading-7 text-fg-muted">
              Chactivo V2 separa lo que te ayuda a conectar de lo que debe permanecer privado:
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <h3 className="text-[15px] font-bold text-fg">Foto original privada</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-fg-muted">
              Tu imagen original no se muestra públicamente en la sala ni en listados. Los demás ven la versión difuminada.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <h3 className="text-[15px] font-bold text-fg">Comuna sin GPS</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-fg-muted">
              Seleccionas tu comuna de Chile manualmente. Nunca pedimos coordenadas exactas ni mostramos a cuántos metros estás.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <h3 className="text-[15px] font-bold text-fg">Visibilidad de rol opcional</h3>
            <p className="mt-1.5 text-[13px] leading-6 text-fg-muted">
              Puedes indicar tu rol y preferencias de entrada, y activar o desactivar la insignia visible de rol cuando quieras.
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="disponibilidad-real" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <h2 id="disponibilidad-real" className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">
          Funciones realmente disponibles hoy
        </h2>
        <p className="mt-2 text-[15px] leading-7 text-fg-muted">
          No prometemos herramientas que todavía no operan. Este es el estado real de cada función en la versión actual
          de Chactivo V2:
        </p>
        <ul className="mt-6 divide-y divide-line">
          {featureStatus.map((item) => (
            <li key={item.feature} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div>
                <h3 className="text-[15px] font-bold text-fg">{item.feature}</h3>
                <p className="mt-1 text-[14px] leading-6 text-fg-muted">{item.detail}</p>
              </div>
              {item.status === 'disponible' ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-success-soft px-3 py-1 text-[12px] font-bold text-success-strong">
                  <CheckCircle2Icon className="h-3.5 w-3.5" aria-hidden />
                  Disponible hoy
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface-muted px-3 py-1 text-[12px] font-bold text-fg-muted">
                  <ClockIcon className="h-3.5 w-3.5" aria-hidden />
                  En preparación
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-brand/25 bg-brand-soft/60 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-[20px] font-extrabold text-fg">¿Quieres empezar ahora?</h2>
          <p className="mt-1 text-[14px] leading-6 text-fg-muted">
            Crea tu cuenta gratuita o revisa primero el Centro de seguridad y las Preguntas frecuentes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/crear-cuenta"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-accent-strong px-5 text-sm font-bold text-white transition-all hover:brightness-95"
          >
            Crear cuenta gratis
          </Link>
          <Link
            to="/legal/$slug"
            params={{ slug: 'seguridad' }}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-5 text-sm font-bold text-fg hover:bg-surface-muted"
          >
            Centro de seguridad
          </Link>
        </div>
      </section>
    </EditorialShell>
  );
}

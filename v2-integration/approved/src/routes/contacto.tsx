import { createFileRoute, Link } from '@tanstack/react-router';
import { AlertTriangleIcon, HelpCircleIcon, LockIcon, ShieldAlertIcon, UserCheckIcon } from 'lucide-react';
import { EditorialShell } from '@/components/v2/EditorialShell';
import { publicHead } from '@/v2/seo';

export const Route = createFileRoute('/contacto')({
  head: () =>
    publicHead(
      'Contacto',
      'Canales de atención al usuario, consultas de privacidad, reportes de seguridad y datos de contacto confirmados de Chactivo V2.',
      '/contacto',
      true,
    ),
  component: ContactoPage,
});

const channels = [
  {
    icon: HelpCircleIcon,
    title: 'Atención al usuario',
    description:
      'Para dudas sobre creación de cuenta, funcionamiento de la Sala Principal, avatares temporales o cuentas de la versión anterior.',
    actionLabel: 'Revisar preguntas frecuentes',
    link: { to: '/faq' as const },
    note: 'Canal oficial actual: chactivo@outlook.com.',
  },
  {
    icon: LockIcon,
    title: 'Consultas de privacidad',
    description:
      'Para dudas sobre datos recopilados, protección de fotografías originales, visibilidad de roles o derechos sobre tu información personal.',
    actionLabel: 'Leer borrador de privacidad',
    link: { to: '/legal/$slug' as const, params: { slug: 'privacidad' } },
    note: 'Para consultas de privacidad: chactivo@outlook.com. La política definitiva sigue pendiente de aprobación jurídica.',
  },
  {
    icon: ShieldAlertIcon,
    title: 'Reportes de seguridad',
    description:
      'Para acoso, suplantación, estafa, difusión no consentida de imágenes o sospecha de menores dentro de Chactivo.',
    actionLabel: 'Ir al Centro de seguridad',
    link: { to: '/legal/$slug' as const, params: { slug: 'seguridad' } },
    note: 'Usa las herramientas de Bloquear y Denunciar o escribe a chactivo@outlook.com. Ante peligro físico inmediato en Chile, llama a Carabineros (133), PDI (134) o SAMU (131).',
  },
];

function ContactoPage() {
  return (
    <EditorialShell
      currentPath="/contacto"
      badge="Atención y transparencia"
      title="Contacto"
      lead="Información transparente sobre atención al usuario, consultas de privacidad, reportes de seguridad y datos confirmados del titular de Chactivo V2."
      metaNote="No inventamos correos ni formularios inactivos: publicamos únicamente canales verificados."
    >
      <section aria-labelledby="canales-contacto" className="grid gap-4 md:grid-cols-3">
        <h2 id="canales-contacto" className="sr-only">
          Áreas de contacto
        </h2>
        {channels.map((item) => (
          <article key={item.title} className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-e1">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-[18px] font-bold text-fg">{item.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-fg-muted">{item.description}</p>
              <p className="mt-3 rounded-xl border border-line bg-surface-muted/60 p-3 text-[13px] leading-5 text-fg-muted">
                {item.note}
              </p>
            </div>
            <div className="mt-5">
              {'params' in item.link ? (
                <Link
                  to={item.link.to}
                  params={item.link.params}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-fg transition-colors hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-strong"
                >
                  {item.actionLabel}
                </Link>
              ) : (
                <Link
                  to={item.link.to}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-fg transition-colors hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-strong"
                >
                  {item.actionLabel}
                </Link>
              )}
            </div>
          </article>
        ))}
      </section>

      <section aria-labelledby="datos-confirmados" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <UserCheckIcon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h2 id="datos-confirmados" className="text-[22px] font-extrabold tracking-tight text-fg">
              Datos de contacto confirmados por el titular
            </h2>
            <p className="mt-1 text-[14px] leading-6 text-fg-muted">
              Registramos únicamente la información declarada y confirmada por Daniel Falcón, separando con claridad
              los datos que siguen pendientes de confirmación antes del lanzamiento público.
            </p>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <dt className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Responsable humano declarado</dt>
            <dd className="mt-1 text-[15px] font-bold text-fg">Daniel Falcón</dd>
            <p className="mt-1 text-[13px] text-fg-muted">Persona natural, según declaración autorizada por el titular.</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <dt className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Ubicación declarada</dt>
            <dd className="mt-1 text-[15px] font-bold text-fg">Santiago, Región Metropolitana, Chile</dd>
            <p className="mt-1 text-[13px] text-fg-muted">Referencia territorial declarada; no es una dirección legal completa.</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-muted/50 p-4">
            <dt className="text-[12px] font-bold uppercase tracking-wider text-fg-subtle">Correo oficial actual</dt>
            <dd className="mt-1 text-[15px] font-bold text-fg">
              <a className="text-brand-strong underline-offset-2 hover:underline" href="mailto:chactivo@outlook.com">
                chactivo@outlook.com
              </a>
            </dd>
            <p className="mt-1 text-[13px] text-fg-muted">Único canal oficial actual para consultas y contacto.</p>
          </div>
        </dl>

        <div className="mt-5 rounded-2xl border border-warning/30 bg-warning-soft p-5">
          <div className="flex items-start gap-3">
            <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning-strong" aria-hidden />
            <div>
              <h3 className="text-[15px] font-bold text-warning-strong">Datos pendientes de confirmación</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-fg">
                <li>
                  <strong>Identificación tributaria y domicilio legal completo:</strong> pendientes de definición si la
                  revisión jurídica determina que deben publicarse.
                </li>
                <li>
                  <strong>Teléfono público:</strong> no disponible y no se publica.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </EditorialShell>
  );
}

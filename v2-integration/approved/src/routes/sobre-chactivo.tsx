import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRightIcon, CheckCircle2Icon, CompassIcon, HeartHandshakeIcon, ShieldIcon, UsersIcon } from 'lucide-react';
import { EditorialShell } from '@/components/v2/EditorialShell';
import { publicHead } from '@/v2/seo';

export const Route = createFileRoute('/sobre-chactivo')({
  head: () =>
    publicHead(
      'Sobre Chactivo',
      'Conoce qué es Chactivo, el chat gay en Chile para mayores de 18 años enfocado en conversación en vivo, privacidad real y personas reales.',
      '/sobre-chactivo',
      true,
    ),
  component: SobreChactivoPage,
});

const pillars = [
  {
    icon: UsersIcon,
    title: 'Conversación real primero',
    body: 'Chactivo nace como un espacio de chat gay en vivo en Chile para conversar sin presión, lejos del desgaste de los catálogos interminables y los perfiles vacíos.',
  },
  {
    icon: ShieldIcon,
    title: 'Privacidad sin exageraciones',
    body: 'Tu foto original es privada, la comunidad ve una versión difuminada y tu comuna funciona sólo como contexto general, sin GPS ni mapas de proximidad.',
  },
  {
    icon: HeartHandshakeIcon,
    title: 'Transparencia sobre la actividad',
    body: 'No rellenamos la sala con bots, contadores inflados ni mensajes simulados. Si la comunidad está activa o tranquila, lo ves tal cual es.',
  },
  {
    icon: CompassIcon,
    title: 'Comunidad pensada desde Chile',
    body: 'Con foco principal en Santiago y todo Chile, y abierta a personas adultas hispanohablantes que buscan conversar con respeto y reglas claras.',
  },
];

const comparison = [
  {
    aspect: 'Dinámica principal',
    chactivo: 'Sala Principal en vivo y directorio de Personas orientados a conversar primero.',
    others: 'Suelen centrarse en cuadrículas de proximidad o descarte rápido por foto.',
  },
  {
    aspect: 'Ubicación',
    chactivo: 'Comuna de Chile elegida manualmente, sin GPS ni distancias exactas.',
    others: 'Rastreo de distancia en metros o mapas de ubicación cercanos.',
  },
  {
    aspect: 'Fotografías',
    chactivo: 'Imagen original privada en el servidor y versión difuminada para la comunidad.',
    others: 'Exposición pública directa de fotos o álbumes sin control claro.',
  },
  {
    aspect: 'Actividad y anuncios',
    chactivo: 'Sin bots, sin perfiles inventados y sin anuncios intrusivos.',
    others: 'Publicidad frecuente, alertas artificiales o funciones bloqueadas tras pagos.',
  },
];

function SobreChactivoPage() {
  return (
    <EditorialShell
      currentPath="/sobre-chactivo"
      badge="Institucional"
      title="Sobre Chactivo"
      lead="Un espacio de chat gay en Chile pensado para conversar en vivo con personas reales, cuidando tu privacidad desde el primer minuto."
      metaNote="Sólo para mayores de 18 años · Acceso con cuenta registrada · Enfoque principal en Chile y Santiago"
    >
      <section aria-labelledby="que-es" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <h2 id="que-es" className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">
          Qué es Chactivo
        </h2>
        <div className="mt-4 space-y-4 text-[15px] leading-7 text-fg-muted">
          <p>
            Chactivo es una plataforma web de conversación en vivo creada para la comunidad gay en Chile. Permite entrar
            desde computadora o móvil directamente en el navegador, sin descargas obligatorias, para conversar en tiempo
            real en la Sala Principal y conocer personas reales.
          </p>
          <p>
            En su versión V2, Chactivo se reconstruyó desde cero con un foco claro: ofrecer un gay chat moderno,
            limpio, rápido y honesto, donde las reglas de privacidad y el alcance real de cada función se explican sin
            letra chica ni promesas que el producto no cumple.
          </p>
        </div>
      </section>

      <section aria-labelledby="a-quien" className="grid gap-6 md:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
          <h2 id="a-quien" className="text-[20px] font-extrabold tracking-tight text-fg sm:text-[22px]">
            A quién está dirigido
          </h2>
          <p className="mt-3 text-[15px] leading-7 text-fg-muted">
            Está dirigido exclusivamente a personas adultas mayores de 18 años —hombres gays, bisexuales y miembros de
            la comunidad— que buscan conversar en un entorno directo y respetuoso en Santiago, regiones de Chile y la
            comunidad hispanohablante.
          </p>
          <ul className="mt-4 space-y-2 text-[14px] leading-6 text-fg-muted">
            <li className="flex items-start gap-2">
              <CheckCircle2Icon className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <span>Quienes prefieren conversar en tiempo real antes de compartir datos personales.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2Icon className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <span>Quienes valoran privacidad en sus fotografías y eligen su comuna sin activar GPS.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2Icon className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <span>Personas que buscan comunidad en chat gay Santiago y chat gay Chile sin bots ni relleno.</span>
            </li>
          </ul>
        </article>

        <article className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
          <h2 className="text-[20px] font-extrabold tracking-tight text-fg sm:text-[22px]">
            Propósito de la comunidad
          </h2>
          <p className="mt-3 text-[15px] leading-7 text-fg-muted">
            Nuestro propósito es construir una comunidad donde conversar vuelva a sentirse humano: menos ruido, menos
            exposición innecesaria y más claridad sobre el consentimiento y el respeto mutuo.
          </p>
          <p className="mt-3 text-[15px] leading-7 text-fg-muted">
            Creemos que la confianza se gana siendo transparentes: explicando qué datos se recogen, qué funciones están
            realmente activas hoy y qué herramientas de bloqueo y denuncia tienes a mano si algo te incomoda.
          </p>
        </article>
      </section>

      <section aria-labelledby="pilares">
        <h2 id="pilares" className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">
          Lo que sostiene a Chactivo V2
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {pillars.map((item) => (
            <article key={item.title} className="rounded-2xl border border-line bg-surface p-5 shadow-e1">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 text-[17px] font-bold text-fg">{item.title}</h3>
              <p className="mt-2 text-[14px] leading-6 text-fg-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="diferenciacion" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <h2 id="diferenciacion" className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">
          Diferenciación frente a otras plataformas
        </h2>
        <p className="mt-2 text-[15px] leading-7 text-fg-muted">
          Muchas aplicaciones se diseñan alrededor de la urgencia, la geolocalización exacta y el consumo pasivo de
          perfiles. Chactivo toma un camino distinto:
        </p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-line text-[12px] uppercase tracking-wider text-fg-subtle">
                <th className="py-3 pr-4 font-bold">Aspecto</th>
                <th className="py-3 pr-4 font-bold text-brand-strong">Chactivo V2</th>
                <th className="py-3 font-bold">Otras plataformas habituales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.map((row) => (
                <tr key={row.aspect}>
                  <td className="py-3.5 pr-4 font-bold text-fg">{row.aspect}</td>
                  <td className="py-3.5 pr-4 text-fg">{row.chactivo}</td>
                  <td className="py-3.5 text-fg-muted">{row.others}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="enlaces-sobre" className="rounded-3xl border border-line bg-surface p-6 shadow-e1 sm:p-8">
        <h2 id="enlaces-sobre" className="text-[20px] font-extrabold tracking-tight text-fg">
          Sigue explorando Chactivo
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/como-funciona', title: 'Cómo funciona', desc: 'Registro, Sala Principal, fotos y funciones reales.' },
            { to: '/legal/seguridad', title: 'Centro de seguridad', desc: 'Privacidad de perfiles, fotos y consejos prácticos.' },
            { to: '/santiago', title: 'Chat gay Santiago', desc: 'Entrada local para Santiago y la Región Metropolitana.' },
            { to: '/global', title: 'Chat gay Chile', desc: 'Entrada general a la comunidad gay en Chile.' },
            { to: '/faq', title: 'Preguntas frecuentes', desc: 'Respuestas claras sobre cuentas, fotos y OPIN.' },
            { to: '/contacto', title: 'Contacto', desc: 'Atención, privacidad, seguridad y datos confirmados.' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex flex-col justify-between rounded-2xl border border-line bg-surface-muted/50 p-4 transition-colors hover:border-brand/40 hover:bg-brand-soft/40"
            >
              <div>
                <span className="text-[15px] font-bold text-fg group-hover:text-brand-strong">{item.title}</span>
                <p className="mt-1 text-[13px] leading-5 text-fg-muted">{item.desc}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand-strong">
                Abrir <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </EditorialShell>
  );
}

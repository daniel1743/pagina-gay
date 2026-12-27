import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon, MessagesSquareIcon, ShieldCheckIcon, UsersIcon } from 'lucide-react';
import { Logo } from '../brand/Logo';

const values = [
  { icon: MessagesSquareIcon, title: 'Salas en vivo', text: 'Conversaciones en tiempo real por tema.' },
  { icon: UsersIcon, title: 'Personas', text: 'Aquí se conversa con personas, no con perfiles inventados.' },
  { icon: ShieldCheckIcon, title: 'Tu privacidad', text: 'Tú decides qué compartir y con quién.' },
];

export function AuthLayout({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <div className="grid min-h-dvh w-full bg-canvas lg:h-dvh lg:overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,620px)]">
      <aside className="relative isolate hidden overflow-hidden bg-chrome lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:p-10">
        <img src="/hero.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 -z-10 bg-scrim" aria-hidden />
        <Link to="/" aria-label="Chactivo, inicio" className="self-start">
          <Logo tone="light" size="lg" />
        </Link>
        <div className="max-w-md">
          {/* Eslogan del panel decorativo, no un encabezado de sección: como `h2`
              aparecía antes del `h1` del formulario y rompía el orden del outline. */}
          <p className="text-4xl font-extrabold leading-[1.05] tracking-tight text-white">Conversa, conoce, comparte.</p>
          <p className="mt-3 text-lg text-white/75">Salas en vivo, chat privado y personas reales.</p>
          <ul className="mt-8 space-y-4">
            {values.map((v) => (
              <li key={v.title} className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white backdrop-blur">
                  <v.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-white">{v.title}</p>
                  <p className="text-sm text-white/65">{v.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/50">Sólo para mayores de 18 años.</p>
      </aside>

      <div className="min-h-0 overflow-visible lg:h-dvh lg:overflow-y-auto lg:overscroll-contain">
        <div className={`relative isolate overflow-hidden bg-chrome px-4 lg:hidden ${compact ? 'py-3' : 'pb-6 pt-4'}`}>
          <img src="/hero.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
          <div className="flex items-center justify-between">
            <Link to="/" aria-label="Chactivo, inicio">
              <Logo tone="light" size="sm" />
            </Link>
            <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-white/80">
              <ArrowLeftIcon className="h-4 w-4" aria-hidden /> Inicio
            </Link>
          </div>
        </div>
        <div className={`hidden justify-end lg:flex ${compact ? 'px-6 pb-1 pt-4' : 'p-6'}`}>
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-fg-muted hover:text-fg">
            <ArrowLeftIcon className="h-4 w-4" aria-hidden /> Volver al inicio
          </Link>
        </div>
        <main className={`flex flex-none items-start justify-center px-4 pb-8 sm:px-8 lg:items-start ${compact ? 'py-4 lg:py-2' : 'py-8 lg:py-4'}`}>
          <div className="w-full max-w-[420px] xl:max-w-[460px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function AuthTitle({ title, subtitle, compact = false }: { title: string; subtitle?: string; compact?: boolean }) {
  return (
    <div className={compact ? 'mb-4' : 'mb-6'}>
      <h1 className={`font-extrabold leading-tight tracking-tight text-fg ${compact ? 'text-[24px] sm:text-[26px]' : 'text-[28px]'}`}>{title}</h1>
      {subtitle && <p className={compact ? 'mt-1 text-[14px] text-fg-muted' : 'mt-1.5 text-[15px] text-fg-muted'}>{subtitle}</p>}
    </div>
  );
}

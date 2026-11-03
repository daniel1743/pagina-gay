import React from 'react';
import { Link } from 'react-router-dom';

const Logo = () => (
  <div className="flex items-center gap-2">
    <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-white font-bold">
      C
    </div>
    <span className="font-extrabold text-xl tracking-tight text-ink">Chactivo</span>
  </div>
);

const ChactivoSymbol = ({ size = 44 }) => (
  <div
    style={{ width: size, height: size }}
    className="rounded-2xl bg-gradient-to-tr from-primary to-secondary shadow-sm flex items-center justify-center text-white"
  >
    <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21a9 9 0 0 1-9-9c0-4.5 3-8.2 7-9 2 0 4 1 5 3 1-2 3-3 5-3 4 .8 7 4.5 7 9a9 9 0 0 1-9 9Z"/>
    </svg>
  </div>
);

export function AuthLayout({ title, subtitle, children, footer, mark }) {
  // Fallback for photos to match the vibe
  const placeholderImages = [
    "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=400"
  ];

  return (
    <div className="min-h-screen w-full bg-surface lg:grid lg:grid-cols-[minmax(0,1fr)_560px] xl:grid-cols-[minmax(0,1fr)_620px]">
      <aside className="relative hidden bg-canvas p-8 lg:flex lg:flex-col" aria-hidden>
        <div className="grid flex-1 grid-cols-2 grid-rows-2 gap-4">
          {placeholderImages.map((src, i) => (
            <div key={i} className={`overflow-hidden rounded-[28px] bg-line ${i === 0 ? 'row-span-1' : ''}`}>
              <img src={src} alt="" className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
        <div className="absolute bottom-14 left-14 right-14 flex items-center gap-4 rounded-[24px] bg-surface p-5 shadow-pop xl:right-auto xl:max-w-md">
          <div className="flex -space-x-2.5">
            {placeholderImages.map((src, i) => (
              <div key={i} className="h-8 w-8 rounded-full ring-2 ring-white overflow-hidden">
                 <img src={src} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
          <div>
            <p className="text-[15px] font-bold text-ink">Personas reales, conversaciones reales</p>
            <p className="text-[13px] text-ink-muted">OPIN, chat y mensajes en un solo lugar.</p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col px-5 py-5 sm:px-10 lg:px-14">
        <div className="flex h-12 items-center justify-between">
          <Logo />
          <Link to="/home" className="rounded-lg px-2 py-2 text-sm font-semibold text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            Explorar OPIN
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10">
          <div className="mb-6">{mark ?? <ChactivoSymbol size={44} />}</div>
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-[15px] text-ink-muted">{footer}</div>}
        </div>
        <p className="text-center text-xs text-ink-subtle">Chactivo es solo para mayores de 18 años.</p>
      </main>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeftIcon, BanIcon, BellIcon, ChevronRightIcon, Clock3Icon, EyeIcon, LockIcon, MapPinIcon, PaletteIcon, PencilIcon,
  ShieldCheckIcon, StarIcon, Trash2Icon, UserCogIcon,
} from 'lucide-react';
import { Card, OpinCard, PageContainer } from '@/components/v2/views';
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs';
import { Tag } from '@/components/v2/ui/Chip';
type ReviewNowDemo = import('./fixtures').ReviewNowDemo;

type ReviewProfileTab = 'fotos' | 'comentarios' | 'opin' | 'relaciones';

/**
 * Perfil propio en modo revisión. Recupera la composición visual que el
 * producto tenía (avatar grande, edad, disponibilidad, intereses, galería,
 * comentarios, Mis OPIN y relaciones) usando el dataset visual del harness.
 * Sólo se carga desde el puente dev-only; no altera la lógica ni el contrato.
 */
export function ReviewProfile() {
  const [demo, setDemo] = useState<ReviewNowDemo | null>(null);
  const [tab, setTab] = useState<ReviewProfileTab>('fotos');
  const [notice, setNotice] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    void import('./fixtures').then(({ makeFixtures, readReviewState }) => {
      if (alive) setDemo(makeFixtures(readReviewState(window.location.search)).demo);
    });
    return () => { alive = false; };
  }, []);

  if (!demo) {
    return <PageContainer className="max-w-6xl"><p className="text-sm text-fg-muted">Cargando perfil…</p></PageContainer>;
  }

  const p = demo.profile;
  const tabs = [
    { id: 'fotos' as const, label: 'Fotos', badge: p.gallery.length },
    { id: 'comentarios' as const, label: 'Comentarios', badge: p.comments.length },
    { id: 'opin' as const, label: 'Mis OPIN', badge: p.opinions.length },
    { id: 'relaciones' as const, label: 'Relaciones', badge: p.relations.length },
  ];

  const settings = [
    { label: 'Privacidad', hint: 'Quién ve tu perfil, fotos y presencia', icon: <LockIcon className="h-5 w-5" />, section: 'privacidad' as const },
    { label: 'Notificaciones', hint: 'Push, correo y qué te avisamos', icon: <BellIcon className="h-5 w-5" />, section: 'notificaciones' as const },
    { label: 'Apariencia', hint: 'Tema claro, oscuro o el del sistema', icon: <PaletteIcon className="h-5 w-5" />, section: 'apariencia' as const },
    { label: 'Personas bloqueadas', hint: 'Revisa o desbloquea', icon: <BanIcon className="h-5 w-5" />, section: 'bloqueos' as const },
    { label: 'Seguridad y verificación', hint: 'Contraseña, sesiones y verificación', icon: <ShieldCheckIcon className="h-5 w-5" />, section: 'seguridad' as const },
    { label: 'Eliminar cuenta', hint: 'Cerrar la cuenta y qué ocurre con tus datos', icon: <Trash2Icon className="h-5 w-5" />, section: 'cuenta' as const },
  ] as const;

  return (
    <PageContainer className="max-w-6xl">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <header className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="relative shrink-0 self-center sm:self-start">
              <img src={p.own.demoAvatar} alt="" className="h-28 w-28 rounded-full object-cover ring-4 ring-surface shadow-e1" />
              <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-surface bg-success" aria-label="En línea" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-fg">{p.own.displayName}, {p.age}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-fg-muted">
                <span className="inline-flex items-center gap-1"><MapPinIcon className="h-4 w-4" aria-hidden />{p.own.city}</span>
                <span className="inline-flex items-center gap-1"><Clock3Icon className="h-4 w-4" aria-hidden />{p.availability}</span>
              </p>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-fg">{p.own.bio}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{p.interests.map((interest) => <Tag key={interest}>{interest}</Tag>)}</div>
            </div>
          </header>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => setNotice('La edición de perfil se mantiene en el flujo real; aquí sólo se revisa la presentación.')}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2">
              <PencilIcon className="h-4 w-4" aria-hidden />Editar perfil
            </button>
            <Link to="/u/$personId" params={{ personId: 'me' }}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-fg hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              <EyeIcon className="h-4 w-4" aria-hidden />Ver como otros
            </Link>
          </div>

          <div className="no-scrollbar -mx-4 mt-8 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <SegmentedTabs ariaLabel="Secciones de tu perfil" value={tab} onChange={setTab} items={tabs} />
          </div>

          {notice && <p role="status" className="mt-4 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2.5 text-sm text-brand-strong">{notice}</p>}

          <div className="mt-5">
            {tab === 'fotos' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {p.gallery.map((photo) => (
                  <figure key={photo.id} className="relative overflow-hidden rounded-2xl bg-surface-muted">
                    <img src={photo.src} alt={photo.label} className={`aspect-[4/5] w-full object-cover ${photo.principal ? '' : 'blur-[6px] scale-105'}`} />
                    {photo.principal && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-chrome/80 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                        <StarIcon className="h-3 w-3" aria-hidden />Principal
                      </span>
                    )}
                    {!photo.principal && (
                      <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-chrome/75 px-2 py-1 text-[11px] font-semibold text-white">
                        <LockIcon className="h-3 w-3" aria-hidden />Foto privada
                      </span>
                    )}
                    <figcaption className="sr-only">{photo.label}</figcaption>
                  </figure>
                ))}
              </div>
            )}

            {tab === 'comentarios' && (
              <ul className="space-y-3">
                {p.comments.map((comment) => (
                  <li key={comment.id}>
                    <Card className="flex items-start gap-3 p-4">
                      <img src={comment.author.demoAvatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-fg">{comment.author.displayName} <span className="font-normal text-fg-subtle">· {comment.time}</span></p>
                        <p className="mt-1 text-[14px] leading-relaxed text-fg-muted">{comment.text}</p>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}

            {tab === 'opin' && (
              p.opinions.length === 0
                ? <p className="rounded-2xl bg-surface-muted px-4 py-4 text-sm text-fg-muted">Aún no publicas OPIN.</p>
                : <div className="grid gap-4 md:grid-cols-2">{p.opinions.map((post) => <OpinCard key={post.id} post={post} />)}</div>
            )}

            {tab === 'relaciones' && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {p.relations.map((relation) => (
                  <li key={relation.id}>
                    <Link to="/u/$personId" params={{ personId: relation.person.id }}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-line-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      <img src={relation.person.demoAvatar} alt="" className="h-11 w-11 rounded-full object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-fg">{relation.person.displayName}</span>
                        <span className="block text-[13px] text-fg-muted">{relation.relation} · {relation.person.city}</span>
                      </span>
                      <ChevronRightIcon className="ml-auto h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside aria-label="Ajustes" className="lg:pt-1">
          <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold text-fg"><UserCogIcon className="h-5 w-5 text-fg-muted" aria-hidden />Ajustes</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-e1">
            {settings.map((s) => (
              <li key={s.label}>
                <Link to="/ajustes/$section" params={{ section: s.section }} className="flex min-h-[70px] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-muted">
                  <span className="shrink-0 text-fg-muted" aria-hidden>{s.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold text-fg">{s.label}</span>
                    <span className="block text-[12.5px] text-fg-muted">{s.hint}</span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void navigate({ to: '/ahora' })} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />Volver a Ahora
          </button>
        </aside>
      </div>
    </PageContainer>
  );
}

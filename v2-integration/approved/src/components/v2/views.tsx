import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArchiveIcon, HeartIcon, MessageCircleIcon, BookmarkIcon } from 'lucide-react';
import type { AuthorVM, OpinCommentVM, OpinPostVM, PersonVM, PhotoPresentation, ProductRules } from '@/contracts/models';
import { useOp } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { Badge } from './ui/Badge';
import { cn } from '@/lib/utils';
import { BlurredAvatar } from './PhotoPresentation';
import { displayComunaName } from '@/v2/comunas-chile';

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8', className)}>{children}</div>;
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-fg sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-fg-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-line bg-surface shadow-e1', className)}>{children}</section>;
}

/** Real product rules gate any paginated read; no invented page sizes. */
export function WithRules({ children }: { children: (rules: ProductRules) => ReactNode }) {
  const rules = useOp('app.getRules', undefined as never);
  return (
    <ResourceView resource={rules} empty={{ title: 'Sin reglas publicadas' }}>
      {(r) => children(r)}
    </ResourceView>
  );
}

/** Photos render only via opaque handles; never an original URL. Blurred bytes come through the photo port. */
export function PhotoAvatar({ photo, name, size = 'md', fallback }: { photo: PhotoPresentation; name: string; size?: 'sm' | 'md' | 'lg' | 'xl'; fallback?: ReactNode }) {
  return <BlurredAvatar photo={photo} name={name} size={size} fallback={fallback} />;
}

export function AuthorLine({ a, createdAt }: { a: AuthorVM; createdAt: string }) {
  const historical = a.attribution === 'historical_snapshot';
  const date = new Date(createdAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  const name = <span className="truncate font-semibold text-fg">{a.authorDisplayName}</span>;
  return (
    <div className="flex items-center gap-3">
      <PhotoAvatar photo={a.authorAvatarPresentation} name={a.authorDisplayName} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {!historical && a.canOpenAuthorProfile && a.authorProfileId ? (
            <Link to="/u/$personId" params={{ personId: a.authorProfileId }} className="hover:underline">{name}</Link>
          ) : name}
          {historical && <Badge tone="neutral" icon={<ArchiveIcon className="h-3 w-3" />}>Publicación histórica</Badge>}
        </div>
        <p className="text-[13px] text-fg-muted">{date}</p>
      </div>
    </div>
  );
}

export function OpinCard({ post }: { post: OpinPostVM }) {
  return (
    <Card className="p-4 sm:p-5">
      <AuthorLine a={post} createdAt={post.createdAt} />
      <Link to="/opin/$opinId" params={{ opinId: post.id }} className="mt-3 block whitespace-pre-line text-[15px] leading-relaxed text-fg hover:text-fg-muted">
        {post.content}
      </Link>
      <div className="mt-3 flex items-center gap-4 text-[13px] text-fg-muted">
        <span className="inline-flex items-center gap-1"><HeartIcon className={cn('h-4 w-4', post.myLike && 'fill-accent text-accent')} aria-hidden />{post.likeSummary.currentCount}</span>
        <span className="inline-flex items-center gap-1"><MessageCircleIcon className="h-4 w-4" aria-hidden />{post.commentSummary.visibleCount}</span>
        {post.isFavorited && <span className="inline-flex items-center gap-1"><BookmarkIcon className="h-4 w-4 fill-brand text-brand" aria-hidden />Guardado</span>}
      </div>
    </Card>
  );
}

export function CommentItem({ c, children }: { c: OpinCommentVM; children?: ReactNode }) {
  return (
    <li className={cn('border-t border-line py-4 first:border-t-0', c.replyToCommentId && 'pl-8')}>
      <AuthorLine a={c} createdAt={c.createdAt} />
      <p className="mt-2 whitespace-pre-line text-sm text-fg">{c.content}</p>
      {children}
    </li>
  );
}

/**
 * `avatar` lets a caller supply its own person mark. The chat uses the
 * chat-local blurred/initials avatar so a failed photo read never renders an
 * error panel (with its own link) inside the navigable row.
 */
export function PersonRow({ p, trailing, avatar }: { p: PersonVM; trailing?: ReactNode; avatar?: ReactNode }) {
  const comuna = displayComunaName(p.city);
  const inner = (
    <>
      {avatar ?? <PhotoAvatar photo={p.photo} name={p.displayName} />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-fg">{p.displayName}</p>
        {comuna && <p className="truncate text-[13px] text-fg-muted">{comuna}</p>}
      </div>
      {trailing}
    </>
  );
  return p.canOpenProfile ? (
    <Link to="/u/$personId" params={{ personId: p.id }} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted">{inner}</Link>
  ) : (
    <div className="flex items-center gap-3 px-4 py-3">{inner}</div>
  );
}

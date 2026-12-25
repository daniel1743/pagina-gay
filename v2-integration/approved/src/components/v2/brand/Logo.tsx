import { cn } from '@/lib/utils';
import { BrandFire } from './BrandFire';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light';
  showTagline?: boolean;
  className?: string;
}

const fire = { sm: 22, md: 28, lg: 36 };
const word = { sm: 'text-lg', md: 'text-xl', lg: 'text-2xl' };

export function Logo({ size = 'md', tone = 'auto', showTagline = true, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandFire size={fire[size]} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-extrabold tracking-tight', word[size], tone === 'light' ? 'text-white' : 'text-fg')}>Chactivo</span>
        {showTagline &&
        <span className={cn('mt-1 text-[11px] font-medium', tone === 'light' ? 'text-white/60' : 'text-fg-muted')}>Conecta a tu manera</span>
        }
      </span>
    </span>);

}
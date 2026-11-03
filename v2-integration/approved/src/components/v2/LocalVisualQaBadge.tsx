import { useNavigate } from '@tanstack/react-router';
import { FlaskConicalIcon } from 'lucide-react';
import { useApp } from '@/v2/runtime';
import { QA_LABEL, QA_PROFILE, localVisualQa } from '@/qa/session';
import { useLocalVisualQa } from '@/qa/use-local-visual-qa';

/**
 * Discreet marker shown only while `LOCAL VISUAL QA` is on, so nobody mistakes
 * the fictive session for a real one. "Salir" resets the flag and returns the
 * app to its normal fail-closed state. Renders nothing in every other case.
 */
export function LocalVisualQaBadge() {
  const qa = useLocalVisualQa();
  const { bumpScope } = useApp();
  const navigate = useNavigate();
  if (!qa.active) return null;
  const leave = () => {
    localVisualQa.reset();
    bumpScope();
    void navigate({ to: '/entrar', replace: true });
  };
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-toast flex justify-center px-3 md:bottom-4 md:left-4 md:right-auto md:justify-start">
      <div
        role="status"
        aria-live="polite"
        title={`${QA_PROFILE.displayName} · ${QA_PROFILE.username} · ${QA_PROFILE.age} años · datos ficticios`}
        className="pointer-events-auto flex items-center gap-2 rounded-full border border-warning/40 bg-warning-soft py-1 pl-2.5 pr-1.5 text-[11px] font-bold uppercase tracking-wide text-fg shadow-e2"
      >
        <FlaskConicalIcon className="h-3.5 w-3.5" aria-hidden />
        <span>{QA_LABEL}</span>
        <button
          type="button"
          onClick={leave}
          className="rounded-full px-2 py-0.5 text-[11px] font-bold normal-case tracking-normal text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Salir
        </button>
      </div>
    </div>
  );
}

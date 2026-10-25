import React from 'react';
import { ChactivoSymbol } from './ChactivoSymbol';

export function ConnectionState({ state, label }) {
  const offline = state === 'offline';
  return (
    <div role="status" className="flex flex-col items-center gap-3 text-center">
      <ChactivoSymbol size={40} variant={offline ? 'muted' : 'primary'} motion={offline ? 'reconnecting' : 'connecting'} />
      <div>
        <p className="text-sm font-semibold text-ink">{label ?? (offline ? 'Sin conexión' : 'Conectando…')}</p>
        {offline && <p className="mt-0.5 text-[13px] text-ink-subtle">Intentando reconectar</p>}
      </div>
    </div>);
}

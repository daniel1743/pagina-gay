/**
 * Runs the actual provider function with a deterministic React 18 hook dispatcher.
 * This is NOT a DOM renderer or second product provider. Only the no-session
 * effect is exercised; no account/credentials are supplied and SDK is unchanged.
 */
export function probeProvider(React, Provider) {
  const slots = [], effects = [], cleanups = [];
  let cursor = 0;
  const dispatcher = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], (value) => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ??= { current: initial }; },
    useCallback(callback) { cursor++; return callback; },
    useMemo(factory) { cursor++; return factory(); },
    useEffect(effect) { const index = cursor++; if (!(index in slots)) { slots[index] = true; effects.push(effect); } },
  };
  return {
    read() {
      cursor = 0;
      const current = React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
      const previous = current.current;
      try { current.current = dispatcher; return Provider({ children: null }).props.value; }
      finally { current.current = previous; }
    },
    startEffects() { for (const effect of effects.splice(0)) { const cleanup = effect(); if (typeof cleanup === 'function') cleanups.push(cleanup); } },
    dispose() { for (const cleanup of cleanups.splice(0).reverse()) cleanup(); },
  };
}

# V2_CHAT_QUICK_PROFILE_AND_CONTEXT_RESTORATION_RUNTIME_CERT_R2

## Resultado de preflight

- Fuente canónica inspeccionada: `v2-integration/approved`.
- Archivos esperados del gate anterior: `src/components/v2/ChatParts.tsx` y `src/review/ReviewRoomThread.tsx`.
- `src/components/v2/ui/Modal.tsx`: sin cambios en este gate.
- `src/components/v2/ChatShell.tsx`: sin cambios en este gate.
- No se modificaron archivos de producto adicionales durante esta certificación.

Hashes actuales:

```text
src/components/v2/ChatParts.tsx       0B7D1C2F2691F852D2C9063DC54D628DE3FCB41A5F4A6C3CE6F79B17F0C10A62
src/review/ReviewRoomThread.tsx       1BB957F98000E7AE7572BDA255999E42972748A3F3B9E97045406B5686ED25E6
src/components/v2/ui/Modal.tsx        8A595F59FAD6C7FC00A5553B827D72CA1824AC2537670AA4C677ADD8D597DD55
src/components/v2/ChatShell.tsx       8B3CAC0C14916D04BD23484EEE22E9B8D65E273E10DEE65D679E9B089588AB39
```

## Runtime attempt

Command attempted from the canonical frontend:

```text
npm run dev -- --port 8082
```

The server did not start. Vite failed while loading `vite.config.ts` with repeated `child_process.spawn -> EPERM`; startup also reported the unavailable native Tailwind binding `@tailwindcss/oxide-win32-x64-msvc`. No browser URL was served, so no screenshot or interaction measurement could be produced.

## Runtime evidence status

```text
RUNTIME_STARTED = NO
CANONICAL_RUNTIME_CONFIRMED = NO (startup blocked before serving)

AVATAR_TRIGGER_RUNTIME = FAIL (ENVIRONMENT_BLOCKED; not evaluated)
NAME_TRIGGER_RUNTIME = FAIL (ENVIRONMENT_BLOCKED; not evaluated)

QUICK_PROFILE_MOBILE_360 = FAIL (ENVIRONMENT_BLOCKED)
QUICK_PROFILE_MOBILE_390 = FAIL (ENVIRONMENT_BLOCKED)
QUICK_PROFILE_MOBILE_430 = FAIL (ENVIRONMENT_BLOCKED)
QUICK_PROFILE_DESKTOP_1440 = FAIL (ENVIRONMENT_BLOCKED)

SAME_ROOM_AFTER_CLOSE = FAIL (not evaluated)
SAME_SCROLL_AFTER_CLOSE = FAIL (not evaluated)
DRAFT_PRESERVED = FAIL (not evaluated)
REPLY_STATE_PRESERVED = FAIL (not evaluated)
FOCUS_RESTORED_DESKTOP = FAIL (not evaluated)

THREAD_UNMOUNTED = NO (source-level overlay; runtime unverified)
HORIZONTAL_OVERFLOW = NO (source-level; runtime unverified)
REAL_DEVICE_BACK_GESTURE = NOT_TESTABLE
FULL_PROFILE_CONTEXT_RETURN = BLOCKED_FOR_FUTURE_GATE
FAKE_PRODUCT_CAPABILITY_VISIBLE = NO (source inspection)

FROZEN_ELEMENTS_PRESERVED = 19/19
FROZEN_REGRESSIONS = 0 (no runtime regression evidence; runtime unavailable)
UNRELATED_FILES_CHANGED = 0 (scoped certification)

CODE_CHANGED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

No source, CSS, contract, backend, Supabase, production or deploy change was made by R2. The four required viewport screenshots and all scroll/draft/reply measurements remain pending an external runner that can start Vite.

## Verdict

`V2_CHAT_QUICK_PROFILE_AND_CONTEXT_RESTORATION_RUNTIME_CERT_R2_BLOCKED`

The implementation is not marked runtime PASS because the canonical review harness could not be served.

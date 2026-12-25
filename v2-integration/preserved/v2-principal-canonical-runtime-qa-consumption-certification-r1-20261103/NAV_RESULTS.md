# NAV RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Source of truth:** canonical V2 only (`approved/src`)

## 1. Result

```text
PRIVATE_CHAT_TAB_VISIBLE   = NO
REQUESTS_TAB_VISIBLE       = NO
PRIVATE_REQUEST_BADGE_READS = REMOVED
DEEP_ROUTES_FAIL_CLOSED    = YES
```

## 2. Tabs

`approved/src/components/v2/ChatParts.tsx` defines:

```ts
const TABS = [
  { to: '/chat/salas', label: 'Salas', key: 'salas' },
];
```

The `privados` and `solicitudes` entries are commented out. `ChatShell` renders
`<ChatTabs />` with no `badges` prop, so the badge slot is always `undefined`.

## 3. Badges

```text
<UnreadChatsBadge> mounts      = 0
<PendingRequestsBadge> mounts  = 0
```

Both are local, unmounted V2.1 leftovers inside `ChatShell.tsx`. They are never
rendered, so they perform no reads. `ChatShell` renders `<ChatTabs />` with no
props at line 83.

## 4. Private/request reads in the mounted path

The only `privateChat.list` / `requests.list` calls live inside `InboxList` and
`RequestsPane`, which render only when `section === 'privados'` or
`section === 'solicitudes'`. Production chat routes use only:

```text
src/routes/_app/chat/salas/index.tsx    -> <ChatShell section="salas" ...>
src/routes/_app/chat/salas/$threadId.tsx -> <ChatShell section="salas" ...>
```

The targeted test `v2-1-entrypoint-isolation-regression.test.tsx` mounts the
Salas shell and asserts no private-chat or request read occurs. It passed.

## 5. Deep routes

All three deep routes render `HiddenSurface` directly, never `ChatShell`:

```text
/chat/privados           -> HiddenSurface("El chat privado todavía no está disponible.")
/chat/privados/$threadId -> HiddenSurface(...)
/chat/solicitudes        -> HiddenSurface("Las solicitudes de chat todavía no están disponibles.")
```

No inbox, no request list, no badge read, no fallback to a private view.

## 6. Test evidence

```text
bunx vitest run \
  src/test/principal-consumption-nav-repair.test.tsx \
  src/test/v2-1-entrypoint-isolation-regression.test.tsx \
  src/test/hidden-surfaces.test.tsx \
  src/test/chat-magic-fidelity-recovery.test.tsx

Test Files  4 passed (4)
Tests       41 passed (41)
```

Raw evidence: `NAV_AND_REACTIONS_SOURCE_AUDIT_RAW.txt`,
`TARGETED_SUITE_RAW.txt`.

# NAVIGATION CERTIFICATION

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Scope:** V2.0 Principal navigation only. No V2.1 capability is promoted.

## 1. Required assertions

```text
PRIVATE_CHAT_TAB_VISIBLE = NO
REQUESTS_TAB_VISIBLE = NO
PRIVATE_REQUEST_BADGE_READS = REMOVED
DEEP_LINKS_FAIL_CLOSED = YES
```

## 2. Evidence

### 2.1 Only `Salas` is mounted

File: `v2-integration/approved/src/components/v2/ChatParts.tsx`

```text
TABS = [
  { to: '/chat/salas', label: 'Salas', key: 'salas' },
]
```

The Privados and Solicitudes entries are preserved only as comments under the
`V2.1 / DEFERRED TO POST-MVP` note. `ChatTabs` renders one link.

Test: `principal-consumption-nav-repair.test.tsx`

```text
nav links = 1
Salas link present
Privados link absent
Solicitudes link absent
```

### 2.2 No badge reads in the mounted V2.0 shell

File: `v2-integration/approved/src/components/v2/ChatShell.tsx`

- Production routes mount `ChatShell` only with `section="salas"`.
- `ChatShell` calls `<ChatTabs />` with no `badges` prop.
- `UnreadChatsBadge` and `PendingRequestsBadge` remain in the file as dead V2.1
  code. They are not mounted, imported, or referenced by any production route.
- The test spies on `ports.invoke` while rendering `ChatShell section="salas"`
  and asserts that neither `privateChat.list` nor `requests.list` is invoked.

```text
PRIVATE_REQUEST_BADGE_READS = REMOVED (from the mounted V2.0 path)
RESIDUAL_DEAD_CODE = UnreadChatsBadge, PendingRequestsBadge (unmounted)
```

The residual components do not perform reads unless mounted. No mounted path
mounts them.

### 2.3 Deep links remain fail-closed

| Route | Rendered surface | Result |
|---|---|---|
| `/chat/privados` | `HiddenSurface` — "El chat privado todavía no está disponible." | Fail-closed |
| `/chat/privados/$threadId` | `HiddenSurface` — same | Fail-closed |
| `/chat/solicitudes` | `HiddenSurface` — "Las solicitudes de chat todavía no están disponibles." | Fail-closed |

Files:

```text
approved/src/routes/_app/chat/privados/index.tsx
approved/src/routes/_app/chat/privados/$threadId.tsx
approved/src/routes/_app/chat/solicitudes.tsx
```

The routes import `HiddenSurface` directly; they do not render `ChatShell`, do
not read private conversations, and do not read requests.

## 3. Tests executed

```text
bunx vitest run \
  src/test/principal-consumption-nav-repair.test.tsx \
  src/test/chat-magic-fidelity-recovery.test.tsx \
  src/test/v2-1-entrypoint-isolation-regression.test.tsx \
  src/test/hidden-surfaces.test.tsx

Test Files  4 passed (4)
Tests       41 passed (41)
```

The full suite also passes (see `REGRESSION_RESULTS.md`).

## 4. Limit of this certification

This certifies navigation isolation in the canonical V2 source. It does not
certify the Anti Gravity consumption repair, which is bound to legacy source.
The navigation repair is genuinely in the V2 runtime; the four consumption
repairs are not.

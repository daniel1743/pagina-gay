# DEFERRED V2.1 CAPABILITIES

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · `STRICT_READ_ONLY` · 2026-11-03

```text
DEFERRED_V2_1 (manifest operations) = 46
NON-MANIFEST DEFERRED SURFACES      =  3   (Esencias, Premium, Temporary avatars)

CLASSIFICATION = DEFERRED / MUST_NOT_BLOCK_G0_IF_ISOLATED
EXCEPTION      = privateChat.* (6), requests.* (4), /ahora related
                 → PENDING_RECONCILIATION_FROM_ACTIVE_WRITER
```

Nothing was deleted, removed from the manifest, or hidden from this report. Deferral here means **declared unavailable and not reachable as a working surface**, not erased.

## 1 · Composition of the 46

| block | operations | manifest state | isolation |
|---|---:|---|---|
| `privateChat` | 6 | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | routes `→ HiddenSurface`; **tabs still visible** (see §3) |
| `requests` | 4 | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | routes `→ HiddenSurface`; **tabs still visible** (see §3) |
| `photo` reveal (album reveal / private original requests) | 5 | `NOT_IMPLEMENTED_YET` | no working entrypoint; link gated by `canOpen` |
| `opinLive` + `opinReplies` + `opin.historical` | 16 | `AVAILABLE_AFTER_BOUNDED_FIX` / `NOT_IMPLEMENTED_YET` | `_app/opin/*` `→ HiddenSurface`; `PreservedPage` `HIDDEN_SURFACES` |
| `album` (`socialAlbum` — Album Pass) | 1 | `NOT_IMPLEMENTED_YET` | `AlbumPanel.tsx` never mounted by an active route |
| `notificationPreferences` (advanced notifications) | 2 | `NOT_IMPLEMENTED_YET` | settings switches render disabled |
| `push` | 4 | `NOT_IMPLEMENTED_YET` | no client subscriber, no VAPID delivery |
| `realtime` streams | 8 | `AVAILABLE_AFTER_BOUNDED_FIX` / `NOT_IMPLEMENTED_YET` | `subscribe` gate → `BACKEND_NOT_READY`, zero adapter calls |
| **total** | **46** | | |

Non-manifest deferred surfaces:

| surface | state | evidence |
|---|---|---|
| **Esencias** | `_app/esencias/index.tsx` and `_app/esencias/$essenceId.tsx` render `HiddenSurface`; `Essences.tsx` is not mounted by an active route | source read in this gate |
| **Premium** | no manifest operation; assistant product truth blocks premium claims | `productTruth.ts` |
| **Temporary avatars (24 h)** | `src/v2/temporary-avatar.ts` + `TemporaryAvatar.tsx`; only feeds `READ_ONLY` presentation (`participationOf`) | source read in this gate |

## 2 · Source-level isolation state (verified in this gate)

```text
_app/chat/privados/index.tsx ......... HiddenSurface("El chat privado todavía no está disponible.")
_app/chat/privados/$threadId.tsx ..... HiddenSurface(same)
_app/chat/solicitudes.tsx ............ HiddenSurface("Las solicitudes de chat todavía no están disponibles.")
_app/opin/index.tsx .................. HiddenSurface
_app/esencias/index.tsx .............. HiddenSurface
_app/ahora.tsx ....................... ContinueSection REMOVED; PeopleSection + RoomsList kept
_app/personas.tsx .................... no "Abrir chat" / "Solicitar chat" / "Chat no disponible" controls
_app/perfil.tsx ...................... AddPhotoTile excised; MainPhotoTile preserved
```

`V2_LAUNCH_V2_1_ENTRYPOINT_ISOLATION_R1` is recorded as **`REOPENED_BY_REGRESSION_EVIDENCE`**. A repair package exists — `preserved/v2-v2-1-entrypoint-isolation-regression-repair-r1-20261103/`, verdict `V2_1_ENTRYPOINT_ISOLATION_REPAIRED`, 6/7 findings reproduced, 31/31 targeted tests, 3/3 deep-link tests — but this gate does **not** treat that closure as final, because no writer declaration (`WRITER_CLOSED`) exists for the surfaces it touched.

## 3 · Residual exposure that keeps this block open (GAP-05)

`ChatTabs` is rendered **inside the certified Principal chat**, not inside a hidden route:

```text
src/components/v2/ChatShell.tsx:83
  <ChatTabs badges={{ privados: <UnreadChatsBadge />, solicitudes: <PendingRequestsBadge /> }} />

src/components/v2/ChatParts.tsx:42-45
  const TABS = [
    { to: '/chat/salas',       label: 'Salas' },
    { to: '/chat/privados',    label: 'Privados' },
    { to: '/chat/solicitudes', label: 'Solicitudes' },
  ]

mounted by:
  src/routes/_app/chat/salas/index.tsx:8       <ChatShell section="salas" pageTitle="Salas" />
  src/routes/_app/chat/salas/$threadId.tsx:99  <ChatShell section="salas" activeThreadId={threadId} …>
```

Stated precisely:

- The **destination** fails closed (`HiddenSurface`, exits to `/chat/salas` and `/`). No deferred data is read: `privateChat.list` and `requests.list` are `available:false`, so both badges resolve to `BACKEND_NOT_READY` and render nothing.
- The **entrypoint** is still visible and clickable from a shipped screen. A user in the Principal room sees *Privados* and *Solicitudes* in the tab bar.
- So the V2.1 isolation claim is provable at the **destination** layer, **not** at the navigation layer.
- Therefore `privateChat.*` and `requests.*` are **`PENDING_RECONCILIATION_FROM_ACTIVE_WRITER`** until the active writer removes those two tabs from `TABS` (or gates them behind certified capabilities) and re-runs the isolation regression.

## 4 · Why the rest still must not block `G0`

| reason | argument |
|---|---|
| Nothing deferred is `available:true` | the manifest is the single authority; 46 of 46 are `available:false` |
| The runtime gate is central, not per-screen | `gatePorts.invoke` refuses any operation not `CERTIFIED_AVAILABLE` with evidence and valid scope (`src/v2/availability.ts`), so no screen can succeed by accident |
| Hidden routes carry honest copy and both exits | `HiddenSurface` says the feature is unavailable and routes to `/chat/salas` or `/` |
| The freeze seals a tree; it does not ship a promise | `G0_FREEZE != PUBLIC_SWITCH`; the switch is gated separately by DEP-1…DEP-6 |
| Deleting them would be worse | they are the V2.1 backlog; the manifest already declares them unavailable |

`G0_STATE` for the 46: **`DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED`**, with the two explicit exceptions of §3 held as `PENDING_RECONCILIATION_FROM_ACTIVE_WRITER`.

## 5 · ANTI GRAVITY dependency (explicit)

```text
ANTI_GRAVITY_DEPENDENCIES = privateChat, requests, /ahora

WRITE EVENTS AFTER 2026-11-02T22:22:00Z (13 events / 12 distinct files):
  14:40:37  src/server/photo/derivative/engine.ts          (SCOTTX: type safety apply)
  14:40:37  src/server/photo/derivative/processor.ts       (SCOTTX: type safety apply)
  14:58:05  src/routes/_app/chat/privados/index.tsx        (isolation repair)
  14:58:20  src/routes/_app/chat/privados/$threadId.tsx    (isolation repair)
  14:58:29  src/routes/_app/chat/solicitudes.tsx           (isolation repair)
  14:59:15  src/routes/_app/ahora.tsx                      (isolation repair)
  14:59:57  src/routes/_app/personas.tsx                   (isolation repair)
  15:00:40  src/routes/_app/perfil.tsx                     (isolation repair)
  15:01:39  src/test/hidden-surfaces.test.tsx              (isolation repair)
  15:04:37  src/test/residual-quick-wins.test.tsx          (isolation repair)
  15:10:46  src/test/v2-1-entrypoint-isolation-regression.test.tsx
  16:01:36  src/routes/_app/personas.tsx                   (2nd write — control cleanup)
  16:07:26  src/test/nonfunctional-control-cleanup.test.tsx (new, cleanup suite)

WRITER_CLOSED              = NOT DECLARED
LAST WRITE                 = 2026-11-03T16:07:26Z   (6 min before this snapshot)
CAPABILITIES_CLOSEABLE     = NO  for privateChat.*, requests.*, /ahora-related
SHORT_FINAL_REFRESH_NEEDED = YES, once the closure line exists
```

The `nonfunctional-control-cleanup.test.tsx` suite that appeared at `16:07:26Z` covers “no dead/unexplained disabled controls” on `/perfil`, `/personas`, the mandatory photo pipeline and the Principal room composer. That is a **third** concurrent writer stream on the same surfaces this packet classifies, which is the concrete reason `PENDING_RECONCILIATION_FROM_ACTIVE_WRITER` is assigned rather than `CLOSED`.


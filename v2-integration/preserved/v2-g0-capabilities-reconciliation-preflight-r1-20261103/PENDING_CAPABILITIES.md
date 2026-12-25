# PENDING CAPABILITIES — V2.0

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · `STRICT_READ_ONLY` · 2026-11-03

```text
PENDING_V2_0 = 15
  of which PENDING_RECONCILIATION_FROM_ACTIVE_WRITER = 4   (ahora.getSummary, presence.join/heartbeat/leave)
  of which plain PENDING_V2_0                        = 11
```

None of these is exposed as working. All are fail-closed by `src/v2/availability.ts` → `BACKEND_NOT_READY`, and none of them is on the mandatory V2.0 launch list except `ahora.getSummary` / `presence.*` (which is why `/ahora` is named).

## 1 · Table

| operation | manifest state | surface that calls it | why it is not certified | what closes it | blocking G0? |
|---|---|---|---|---|---|
| `app.getAvailability` | `NOT_IMPLEMENTED_YET` | — (no consumer) | no certified availability endpoint ever existed in this contract | publish a versioned availability endpoint **or** formally delete the operation from the contract | NO |
| `auth.requestRecovery` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `src/routes/recuperar.tsx` | no authorized callback in the QA project; gate left it in `stillBlocked` | owner authorizes a recovery callback + the same live run as AUTH-01…10 | NO |
| `auth.completeRecovery` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `src/routes/restablecer.tsx` | same as above | same | NO |
| `safety.listBlocked` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `_app/ajustes/$section.tsx:68` | no gate certified the list projection (only block/unblock/report) | read-only QA gate over `blocks` list + hidden/blocked filter parity | NO |
| `safety.listOwnReports` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `_app/ajustes/$section.tsx` | no gate certified own-report listing | read-only QA gate over `safety_reports` own projection | NO |
| `ahora.getSummary` | `NOT_IMPLEMENTED_YET` | `_app/ahora.tsx:140` | the summary RPC was never implemented; `/ahora` composes `people.list` + `rooms.list` at surface level | either implement a summary RPC **or** delete the call and keep the composed panels (already the working path) | NO (page degrades honestly) |
| `presence.join` | `NOT_IMPLEMENTED_YET` | `_app/ahora.tsx:138`, `PresenceControls.tsx` | no presence lease table/RPC certified | presence table + lease RPC + QA gate | NO |
| `presence.heartbeat` | `NOT_IMPLEMENTED_YET` | `PresenceControls.tsx` | same | same | NO |
| `presence.leave` | `NOT_IMPLEMENTED_YET` | `PresenceControls.tsx` | same | same | NO |
| `notifications.list` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `_app/notificaciones.tsx:23` | notification substrate never certified | notifications table/RPC + QA gate | NO |
| `notifications.markRead` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | bell + inbox | same | same | NO |
| `notifications.markAllRead` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | inbox | same | same | NO |
| `preferences.get` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | `_app/ajustes/$section.tsx:34` | `profile_private_settings` read never certified as a V2 capability | read gate + privacy matrix | NO |
| `preferences.updatePrivacy` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | settings switches | same | write gate + privacy matrix | NO |
| `preferences.updateTheme` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | settings switches | theme is stored locally today; server persistence not certified | either keep local-only (and say so) or certify persistence | NO |

## 2 · The four that must NOT be closed yet

`ahora.getSummary`, `presence.join`, `presence.heartbeat`, `presence.leave` → **`PENDING_RECONCILIATION_FROM_ACTIVE_WRITER`**.

Reason: `_app/ahora.tsx` was rewritten during the Anti Gravity isolation repair (`LastWriteTimeUtc = 2026-11-03T14:59:15Z`), and that writer has not declared closure. Any capability statement about `/ahora` before that declaration would be measuring a live file. The same rule applies to `privateChat.*`, `requests.*` and the `/ahora` page itself (see `DEFERRED_V2_1_CAPABILITIES.md` §4).

## 3 · Honest note about `/ahora`

The page is **not** broken and it is **not** falsely advertising: `people.list` and `rooms.list` are certified, and `ahora.getSummary` returning `NOT_IMPLEMENTED_YET` lands on `SummarySection`'s `unavailable` state with an honest empty/retry panel. What is wrong is only the **document**: `ROUTE_SURFACE_MATRIX.md` §1 lists `/ahora` as `ACTIVE` with capability `presence.join`, and `presence.join` is `NOT_IMPLEMENTED_YET`. That mismatch is GAP-07 in the master matrix, and it is a documentation defect, not a source defect.

## 4 · Not pending (for the avoidance of doubt)

These were checked and are **not** in this bucket, even though older documents call them pending:

```text
onboarding.complete ....... CERTIFIED_AVAILABLE since r9 (product-flow gate = DEP-1 norms, a dependency, not a capability gap)
photo.*  (pipeline) ....... CERTIFIED_AVAILABLE since r8/r9
photo.readBlurred/Original  CERTIFIED_AVAILABLE (privacy+reveal runtime gate)
safety.block/unblock/report CERTIFIED_AVAILABLE
rooms.* ................... CERTIFIED_AVAILABLE since r11
```

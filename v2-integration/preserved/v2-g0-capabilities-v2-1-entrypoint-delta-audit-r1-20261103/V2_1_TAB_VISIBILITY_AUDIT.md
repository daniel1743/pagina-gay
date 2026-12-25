# V2.1 Principal tab visibility audit

## Current source result

The MVP Principal route mounts `ChatShell`:

- `v2-integration/approved/src/routes/_app/chat/salas/index.tsx:5-8`
- `v2-integration/approved/src/routes/_app/chat/salas/$threadId.tsx:99`

`ChatShell` unconditionally renders `ChatTabs`:

- `v2-integration/approved/src/components/v2/ChatShell.tsx:81-88`
- line 83 passes `UnreadChatsBadge` and `PendingRequestsBadge`.

`ChatParts` defines and maps visible links for all three sections:

- `v2-integration/approved/src/components/v2/ChatParts.tsx:42-46` defines `/chat/salas`, `/chat/privados`, `/chat/solicitudes`.
- `v2-integration/approved/src/components/v2/ChatParts.tsx:55-80` renders every entry as a link.

Therefore:

- `PRIVATE_CHAT_TAB_VISIBLE = YES`
- `REQUESTS_TAB_VISIBLE = YES`
- `DESTINATIONS_FAIL_CLOSED = YES`
- `BACKEND_AVAILABLE = NO` for `privateChat.*` and `requests.*` in the canonical manifest.
- `DATA_LEAK = NO_REPRODUCED`: direct destinations render `HiddenSurface` and the availability gate denies uncertified operations. Visible navigation is still an isolation defect.

## Why this is a real omission

The preserved isolation gate claims zero deferred entrypoint exposure, but its `SOURCE_CHANGES.md` changes deferred route components, `/ahora`, People, Profile, and tests; it does not change `ChatParts.tsx` or `ChatShell.tsx`. Its route matrix marks destinations isolated, but that does not remove navigation links from the live Principal shell.

This is content-level evidence, not a timestamp-only inference. The prior gate's preserved files are compared with current source.

## Minimal repair scope — not performed

| FILE | LINE | CONTROL | WHY_VISIBLE | EXPECTED_MVP_STATE | MINIMAL_FIX_SCOPE | TEST THAT SHOULD FAIL BEFORE FIX |
|---|---:|---|---|---|---|---|
| `approved/src/components/v2/ChatParts.tsx` | 42-46, 55-80 | `TABS` + unconditional link mapping | Array contains private/request routes and maps every entry | Principal shows only `/chat/salas` | Remove deferred entries from MVP tab set or gate tab set to certified MVP surface; preserve isolated direct routes | Render Principal `ChatShell section="salas"` and assert no `Privados`/`Solicitudes` links or hrefs |
| `approved/src/components/v2/ChatShell.tsx` | 83 | Unconditional `ChatTabs` with private/request badges | Shell is mounted by Principal routes, so tabs appear even when destinations fail closed | No private/request tabs or badge hooks in MVP shell | Render only MVP tab set; do not call private/request badge reads from that surface | Mount `/chat/salas` and assert no private/request navigation or operation read |


<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Chactivo V2 rules
- Contracts in `src/contracts/` (models/ports/runtime) are the client design contract `2.0.0-design.2`; do not change their semantics — engineering owns them.
- All data goes through `ports` in `src/v2/runtime.tsx`; production composition is `createUnavailablePorts()` until a vertical is CERTIFIED_AVAILABLE. Why: no fake success, fixtures, or direct backend calls.
- Error is never empty: render reads with `ResourceView`; paginated reads take limits from `app.getRules` (`WithRules`), never hardcoded.
- Mutations keep a stable `clientMutationId` per payload across retries (`useMutation`, chat `Composer`); drafts are preserved on failure.
- Business routes live under the pathless `_app` layout and use `privateHead` (noindex); landing/auth/legal use `publicHead`.
- Visual tokens come from the approved Magic prototype and live only in `src/styles.css`; prototype UI pieces live in `src/components/v2/`.
- EligibilityGate owns presentation access for business/onboarding routes; every adapter remains responsible for independent server authorization.
- A reference-counted stream registry owns one subscription per host scope/resource and clears listeners on scope changes to prevent cross-actor updates.
- A reference-counted resource registry shares reads and aborts/discards scoped data; React consumes it via useSyncExternalStore to avoid duplicated read stores.
- Chat replies send only received message IDs; composers reset on scope/thread changes and preserve payload identity on retry to avoid cross-conversation leakage.
- Photo components own opaque-handle Blob URLs and revoke them on unmount/version changes; originals mount only after explicit permitted actions.
- Presentation-only rule helpers document missing contract conventions without altering models; engineering must confirm onboarding requirement keys before certification.
- Public SEO is noindex by default; only a verified production release may opt in through VITE_PUBLIC_INDEXABLE and generate a public-only sitemap locally.
- Bun is the delivery package manager; keep the pinned packageManager, matching lockfile and documented install commands synchronized.
- Feature gating goes through `src/v2/capability.ts` (fail-closed over `capabilities.json`): an action renders as operable only when the manifest marks it CERTIFIED_AVAILABLE with evidence, entity permission and scope; OperationalButton preserves approved styling for disabled actions. Modes require independent subresource certification and subscribe requires its explicit realtime capability; invoke certification never enables streams.
- Stream wiring is explicit in `streamForOperation` (`src/v2/streams.ts`): only `photo.listRevealRequests` opens the reveal stream; pipeline/blur/original photo operations subscribe to nothing.
- Proposed features not in the canonical contract (Esencias, album/pass, assistant) live under `src/proposals/` with their own typed ports and unavailable production adapters; they must never import from or modify `src/contracts/`.
- PWA scope is manifest-only installability. The `2.0.0-design.2` contract declares `push.subscribe`, `push.unsubscribe` and `push.subscriptionStatus` as `NOT_IMPLEMENTED_YET` (`available: false`); there is no app-shell service worker, no push delivery backend, and no VAPID key material — VAPID stays a server-only secret.

- Album proposal DTOs model grants and pass use per viewer relationship; the owner surface alone mutates them, with unavailable certified-action adapters in production. Why: entitlement never substitutes for authorization.
- Tests await asynchronous provider bootstrap with renderSettled/act and never filter console diagnostics. Why: green logs must represent real warning integrity.
- The Visual Review Harness lives only in `src/review/` and is served at `/__review` by a dev-only Vite plugin (`scripts/review-harness-plugin.ts`, apply: serve); it swaps ports via an import map in its own HTML. Why: it renders the real router/components with visual fixtures without any production import, route or auth bypass.

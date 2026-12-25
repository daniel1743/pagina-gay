# PROTECTION_SCOPE — `FILES_REQUIRING_PROTECTION_BEFORE_GIT_CHECKPOINT`

Snapshot: `2026-11-03T15:27:30Z` · HEAD `f2d9d7d` · branch `integrar-cambios`

**This is a SCOPE DEFINITION ONLY. No backup was executed. No copy, no archive, no zip, no commit.
No file was read for content. No secret value appears in this document.**

## 1. What is in the list

| Block | Definition | Count |
|---|---|---:|
| **A** | `tracked modified product files` — `git status` ` M` entries (data at risk: uncommitted work) | `26` |
| **B** | `untracked canonical product files` — `PRODUCT_CANONICAL` from `UNTRACKED_CLASSIFICATION.md` (data at risk: never in git) | `490` |
| **C** | `critical accidentally-ignored files` — the 6 `approved/tools/photo-worker` product files (data at risk: invisible to git) | `6` |
| | **`FILES_REQUIRING_PROTECTION`** | **`522`** |

## 2. What is explicitly EXCLUDED (and why)

| Excluded | Count | Reason |
|---|---:|---|
| `node_modules/**` | 93 054 | reproducible via package manifests / lockfiles |
| `v2-integration/preserved/**` | 5 041 | local evidence only; already outside git by design, and being written to right now (5 024 -> 5 047 during this gate) |
| `v2-integration/approved/.output` + `.wrangler` + `.lovable` | 248 | reproducible build output |
| root `dist/` | 133 | reproducible build output |
| `v2-integration/approved/{evidence,delivery/evidence}/**` | 472 | evidence, reproducible by re-running the gate |
| `_local_cert_qa_foundation/pgdata/**` | 3 396 | local QA database cluster; **must never be backed up into the repo, must never be committed** |
| `v2-integration/.{chat-before-codex-r1,magic-reference-codex-r1}/**` | 1 734 | vendored third-party reference trees, re-derivable from their own manifests |
| repo-root `TEMP` probes (`_*.cjs`, `_*.json`, `_*.sql`, `_*.err`) | 33 | scratch; API response dumps should be discarded, not preserved |
| `.env*`, `functions/.env`, `qa-gay-page-firebase-adminsdk.json` | 7 | **secrets** — protected by being outside the scope, never copied |
| `nuevo estilo magic patterns/` | 128 | design prototype, deliberately local-only (original versioned in `6bedcb3d`) |
| `documentacion_md/**` ignored notes, `firestore.rules.bak/.backup`, `src/**/*.backup` | 23 | historical/sensitive residue; see `CANONICAL_PRODUCT_RISK.md` RISK-2/3/4 |
| evidence dirs at repo root (`*_EVIDENCE`, `R2_*`, `V1_*`, `V2_*`, `.visual-qa`) | 659 | gate evidence, reproducible; see `UNTRACKED_CLASSIFICATION.md` §4 |

## 3. Block A — tracked modified files (26)

```text
.gitignore
package.json
public/version.json
src/components/PerformanceDashboard.jsx
src/components/admin/ChangeIdentityModal.jsx
src/components/chat/CompanionWidget.jsx
src/components/chat/GuestBanner.jsx
src/components/chat/LoginGate.jsx
src/components/chat/PrivateChatWindow.jsx
src/components/chat/PrivateChatsQuickAccess.jsx
src/components/chat/TarjetaPromoBanner.jsx
src/components/eventos/EventReminderPopup.jsx
src/components/eventos/EventoBanner.jsx
src/components/landing/LandingCaptureToast.jsx
src/components/landing/NotificationPrompt.jsx
src/components/landing/PremiumCTA.jsx
src/components/landing/PremiumLandingHero.jsx
src/components/lobby/RoomCard.jsx
src/components/lobby/RoomPreviewCard.jsx
src/components/notifications/NotificationInterestsMenu.jsx
src/components/opin/OpinDiscoveryBanner.jsx
src/pages/AnonymousForumPage.jsx
src/pages/GamingLandingPage.jsx
src/pages/LandingPage.jsx
src/pages/LobbyPage.new.jsx
src/pages/SpainLandingPage.jsx
```

## 4. Block B — untracked canonical product files (490)

Sorted. Grouped for readability; the flat list is the authoritative one.

```text
docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md
docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md
safe-adapter.mjs
safe-adapter.test.mjs
scripts/ch01-a52-build-pre-manifest.mjs
scripts/ch01-a52-classify-delta.mjs
scripts/ch01-a52-compare-manifest.mjs
scripts/ch01-a52-freeze-local-test.mjs
scripts/ch01-a52-legacy-preflight.mjs
scripts/ch01-a52-post-verify.mjs
scripts/ch01-a52-prod-apply.mjs
scripts/ch01-a52-prod-freeze.mjs
scripts/ch01-a52-prod-window.mjs
scripts/ch01-a52-reconciliation-delta.mjs
scripts/ch01-a52-rollback-plan.mjs
scripts/ch01-a52-step2-rehearsal.mjs
scripts/ch01-a52-step2-run.mjs
scripts/ch01-a52-window-local-test.mjs
scripts/chat2-runtime-cert/providerProbe.mjs
scripts/chat2-runtime-cert/runtimeHarness.mjs
scripts/r25-b4-freeze-candidate.mjs
scripts/v2-chat-opin-migration-runner.mjs
scripts/verify-chactivo-environments.mjs
src/adapters/chat2/index.js
src/adapters/chat2/ports.js
src/bridges/chat2/authBridge.js
src/bridges/chat2/pwaBridge.js
src/bridges/chat2/themeBridge.js
src/components/auth/AuthLayout.jsx
src/components/brand/BrandAvatar.jsx
src/components/brand/SplashScreen.jsx
src/components/brand/TypingIndicator.jsx
src/config/chactivoBrandTokens.js
src/contracts/chat2/catalog.js
src/contracts/chat2/result.js
src/controllers/chat2/resources.js
src/integration/chat2/createHostBindings.js
src/integration/chat2/index.js
src/integration/chat2/realServices.js
src/viewmodels/chat2/models.js
supabase/migrations/202608270036_opin_media_read_policies.sql
supabase/migrations/202608270037_opin_posts_align_columns.sql
supabase/migrations/202608270038_opin_posts_status_pausado.sql
supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql
supabase/preflight/ch01_a52_pre_state_clone.sql
supabase/preflight/ch01_a52_pre_state_manifest.sql
tests/a5-harness-contract.test.js
tests/ch01-a52-profile-privilege.test.js
tests/ch01-a52-reconciliation-migration.test.js
tests/ch01-a52-remote-compat.test.js
tests/ch01-a52-rollback-delta-safety.test.js
tests/ch01-a52-transactional-truth.test.js
tests/chat2/contracts/architecture.test.js
tests/chat2/contracts/fixtures.js
tests/chat2/contracts/models.test.js
tests/chat2/contracts/ports.test.js
tests/chat2/contracts/resources.test.js
tests/chat2/integration/architecture.test.js
tests/chat2/integration/authReady.test.js
tests/chat2/integration/bindings.test.js
tests/chat2/integration/bridges.test.js
tests/chat2/integration/fixtures.js
tests/chat2/integration/lifecycle.test.js
tests/chat2/integration/realServices.test.js
tests/chat2/runtime/realGraph.test.mjs
tests/e2e/ch01-a5/debug-dev.mjs
tests/e2e/ch01-a5/debug-fixture.mjs
tests/e2e/ch01-a5/debug-prod-evidence.mjs
tests/e2e/ch01-a5/debug-realtime-supabase.mjs
tests/e2e/ch01-a5/debug-realtime.mjs
tests/e2e/ch01-a5/debug-session.mjs
tests/e2e/ch01-a5/fixture-selftest.mjs
tests/e2e/ch01-a5/lib/fixture-store.mjs
tests/e2e/ch01-a5/lib/fixture-supabase.mjs
tests/e2e/ch01-a5/lib/matrix.mjs
tests/e2e/ch01-a5/lib/static-server.mjs
tests/e2e/ch01-a5/lib/toolchain.mjs
tests/e2e/ch01-a5/README.md
tests/e2e/ch01-a5/run-a5.mjs
tests/fixtures/ch01-a52-remote-schema.json
tests/realtime-notification-registry.test.js
tests/supabase-schema-contract.test.js
v2-integration/approved/.gitignore
v2-integration/approved/.gitkeep
v2-integration/approved/.prettierignore
v2-integration/approved/.prettierrc
v2-integration/approved/AGENTS.md
v2-integration/approved/bun.lock
v2-integration/approved/bunfig.toml
v2-integration/approved/components.json
v2-integration/approved/delivery/ASSETS.md
v2-integration/approved/delivery/CAPABILITY_GATE_AUDIT.md
v2-integration/approved/delivery/CHANGES.md
v2-integration/approved/delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md
v2-integration/approved/delivery/CONTRACTS.sha256
v2-integration/approved/delivery/FROZEN_FILES_REV6.sha256
v2-integration/approved/delivery/FROZEN_FILES.sha256
v2-integration/approved/delivery/licenses/framer-motion.txt
v2-integration/approved/delivery/licenses/lucide.txt
v2-integration/approved/delivery/MICROINTERACTION_PARITY.md
v2-integration/approved/delivery/PENDING_CAPABILITIES.json
v2-integration/approved/delivery/PENDING_OPS.md
v2-integration/approved/delivery/REVIEW.md
v2-integration/approved/delivery/REVISION6.md
v2-integration/approved/delivery/SOURCE_DIFF_REV6.json
v2-integration/approved/delivery/SOURCE_DIFF.json
v2-integration/approved/docs/proposals/album-pass.md
v2-integration/approved/docs/proposals/assistant.md
v2-integration/approved/docs/proposals/essences-contract.md
v2-integration/approved/docs/proposals/notifications-pwa.md
v2-integration/approved/eslint.config.js
v2-integration/approved/package.json
v2-integration/approved/public/apple-touch-icon.png
v2-integration/approved/public/favicon-chactivo.svg
v2-integration/approved/public/fonts/inter-latin-ext-var.woff2
v2-integration/approved/public/fonts/inter-latin-var.woff2
v2-integration/approved/public/hero.jpg
v2-integration/approved/public/icon-192.png
v2-integration/approved/public/icon-512.png
v2-integration/approved/public/manifest.webmanifest
v2-integration/approved/public/robots.txt
v2-integration/approved/public/sitemap.xml
v2-integration/approved/README.md
v2-integration/approved/roadmap.md
v2-integration/approved/scripts/prepare-public-sitemap.mjs
v2-integration/approved/scripts/qa-v2-auth-rules-eligibility.ts
v2-integration/approved/scripts/qa-v2-principal.ts
v2-integration/approved/scripts/qa-v2-profile-people-safety.ts
v2-integration/approved/scripts/review-harness-plugin.ts
v2-integration/approved/scripts/verify-release-indexability.mjs
v2-integration/approved/src/components/ui/accordion.tsx
v2-integration/approved/src/components/ui/alert-dialog.tsx
v2-integration/approved/src/components/ui/alert.tsx
v2-integration/approved/src/components/ui/aspect-ratio.tsx
v2-integration/approved/src/components/ui/avatar.tsx
v2-integration/approved/src/components/ui/badge.tsx
v2-integration/approved/src/components/ui/breadcrumb.tsx
v2-integration/approved/src/components/ui/button.tsx
v2-integration/approved/src/components/ui/calendar.tsx
v2-integration/approved/src/components/ui/card.tsx
v2-integration/approved/src/components/ui/carousel.tsx
v2-integration/approved/src/components/ui/chart.tsx
v2-integration/approved/src/components/ui/checkbox.tsx
v2-integration/approved/src/components/ui/collapsible.tsx
v2-integration/approved/src/components/ui/command.tsx
v2-integration/approved/src/components/ui/context-menu.tsx
v2-integration/approved/src/components/ui/dialog.tsx
v2-integration/approved/src/components/ui/drawer.tsx
v2-integration/approved/src/components/ui/dropdown-menu.tsx
v2-integration/approved/src/components/ui/form.tsx
v2-integration/approved/src/components/ui/hover-card.tsx
v2-integration/approved/src/components/ui/input-otp.tsx
v2-integration/approved/src/components/ui/input.tsx
v2-integration/approved/src/components/ui/label.tsx
v2-integration/approved/src/components/ui/menubar.tsx
v2-integration/approved/src/components/ui/navigation-menu.tsx
v2-integration/approved/src/components/ui/pagination.tsx
v2-integration/approved/src/components/ui/popover.tsx
v2-integration/approved/src/components/ui/progress.tsx
v2-integration/approved/src/components/ui/radio-group.tsx
v2-integration/approved/src/components/ui/resizable.tsx
v2-integration/approved/src/components/ui/scroll-area.tsx
v2-integration/approved/src/components/ui/select.tsx
v2-integration/approved/src/components/ui/separator.tsx
v2-integration/approved/src/components/ui/sheet.tsx
v2-integration/approved/src/components/ui/sidebar.tsx
v2-integration/approved/src/components/ui/skeleton.tsx
v2-integration/approved/src/components/ui/slider.tsx
v2-integration/approved/src/components/ui/sonner.tsx
v2-integration/approved/src/components/ui/switch.tsx
v2-integration/approved/src/components/ui/table.tsx
v2-integration/approved/src/components/ui/tabs.tsx
v2-integration/approved/src/components/ui/textarea.tsx
v2-integration/approved/src/components/ui/toggle-group.tsx
v2-integration/approved/src/components/ui/toggle.tsx
v2-integration/approved/src/components/ui/tooltip.tsx
v2-integration/approved/src/components/v2/AlbumPanel.tsx
v2-integration/approved/src/components/v2/Assistant.tsx
v2-integration/approved/src/components/v2/AuthForms.tsx
v2-integration/approved/src/components/v2/brand/BrandFire.tsx
v2-integration/approved/src/components/v2/brand/FireLoader.tsx
v2-integration/approved/src/components/v2/brand/Logo.tsx
v2-integration/approved/src/components/v2/chat-format.ts
v2-integration/approved/src/components/v2/chat-grouping.ts
v2-integration/approved/src/components/v2/chat-notices.ts
v2-integration/approved/src/components/v2/chat-reply-selection.ts
v2-integration/approved/src/components/v2/chat-room-mark.tsx
v2-integration/approved/src/components/v2/chat-scroll.ts
v2-integration/approved/src/components/v2/chat-swipe.ts
v2-integration/approved/src/components/v2/chat-viewport.ts
v2-integration/approved/src/components/v2/ChatParts.tsx
v2-integration/approved/src/components/v2/ChatRoomInfo.tsx
v2-integration/approved/src/components/v2/ChatShell.tsx
v2-integration/approved/src/components/v2/EligibilityGate.tsx
v2-integration/approved/src/components/v2/EmojiPicker.tsx
v2-integration/approved/src/components/v2/Essences.tsx
v2-integration/approved/src/components/v2/HelpExit.tsx
v2-integration/approved/src/components/v2/HiddenSurface.tsx
v2-integration/approved/src/components/v2/layout/AppShell.tsx
v2-integration/approved/src/components/v2/layout/AuthLayout.tsx
v2-integration/approved/src/components/v2/layout/FormAlert.tsx
v2-integration/approved/src/components/v2/layout/InformationalSupportLayout.tsx
v2-integration/approved/src/components/v2/layout/PageHeader.tsx
v2-integration/approved/src/components/v2/LocalVisualQaBadge.tsx
v2-integration/approved/src/components/v2/MessageReceipts.tsx
v2-integration/approved/src/components/v2/notifications/NotificationFeed.tsx
v2-integration/approved/src/components/v2/notifications/NotificationOptIn.tsx
v2-integration/approved/src/components/v2/notifications/taxonomy.ts
v2-integration/approved/src/components/v2/OpinActions.tsx
v2-integration/approved/src/components/v2/ParticipantsDrawer.tsx
v2-integration/approved/src/components/v2/PhotoPipeline.tsx
v2-integration/approved/src/components/v2/PhotoPresentation.tsx
v2-integration/approved/src/components/v2/PresenceControls.tsx
v2-integration/approved/src/components/v2/PreservedPage.tsx
v2-integration/approved/src/components/v2/ProfileEditor.tsx
v2-integration/approved/src/components/v2/ProfileHeader.tsx
v2-integration/approved/src/components/v2/RequestActions.tsx
v2-integration/approved/src/components/v2/RequestsPane.tsx
v2-integration/approved/src/components/v2/ResourceView.tsx
v2-integration/approved/src/components/v2/reveal-state.ts
v2-integration/approved/src/components/v2/RevealRequests.tsx
v2-integration/approved/src/components/v2/RoomsPane.tsx
v2-integration/approved/src/components/v2/SafetyActions.tsx
v2-integration/approved/src/components/v2/support-styles.ts
v2-integration/approved/src/components/v2/support-time.ts
v2-integration/approved/src/components/v2/Support.tsx
v2-integration/approved/src/components/v2/SupportNew.tsx
v2-integration/approved/src/components/v2/SupportThread.tsx
v2-integration/approved/src/components/v2/SupportUnavailable.tsx
v2-integration/approved/src/components/v2/TemporaryAvatar.tsx
v2-integration/approved/src/components/v2/ui/Avatar.tsx
v2-integration/approved/src/components/v2/ui/Badge.tsx
v2-integration/approved/src/components/v2/ui/Button.tsx
v2-integration/approved/src/components/v2/ui/Chip.tsx
v2-integration/approved/src/components/v2/ui/ConfirmDialog.tsx
v2-integration/approved/src/components/v2/ui/FormControls.tsx
v2-integration/approved/src/components/v2/ui/IconButton.tsx
v2-integration/approved/src/components/v2/ui/Input.tsx
v2-integration/approved/src/components/v2/ui/Menu.tsx
v2-integration/approved/src/components/v2/ui/Modal.tsx
v2-integration/approved/src/components/v2/ui/OperationalButton.tsx
v2-integration/approved/src/components/v2/ui/SegmentedTabs.tsx
v2-integration/approved/src/components/v2/ui/Skeleton.tsx
v2-integration/approved/src/components/v2/ui/StatePanel.tsx
v2-integration/approved/src/components/v2/ui/Textarea.tsx
v2-integration/approved/src/components/v2/ui/types.ts
v2-integration/approved/src/components/v2/views.tsx
v2-integration/approved/src/contracts/capabilities.json
v2-integration/approved/src/contracts/environment-manifest.json
v2-integration/approved/src/contracts/models.ts
v2-integration/approved/src/contracts/ports.ts
v2-integration/approved/src/contracts/runtime.ts
v2-integration/approved/src/forensics/v1-norms-2026-04-12.ts
v2-integration/approved/src/hooks/use-mobile.tsx
v2-integration/approved/src/hooks/useMediaQuery.ts
v2-integration/approved/src/lib/error-capture.ts
v2-integration/approved/src/lib/error-page.ts
v2-integration/approved/src/lib/lovable-error-reporting.ts
v2-integration/approved/src/lib/utils.ts
v2-integration/approved/src/proposals/album.ts
v2-integration/approved/src/proposals/assistant.ts
v2-integration/approved/src/proposals/assistantAvailability.ts
v2-integration/approved/src/proposals/assistantContract.ts
v2-integration/approved/src/proposals/assistantKb.ts
v2-integration/approved/src/proposals/essences.ts
v2-integration/approved/src/proposals/support.ts
v2-integration/approved/src/qa/fixtures.ts
v2-integration/approved/src/qa/overlay.ts
v2-integration/approved/src/qa/session.ts
v2-integration/approved/src/qa/use-local-visual-qa.ts
v2-integration/approved/src/review/demo-data.ts
v2-integration/approved/src/review/fixtures.ts
v2-integration/approved/src/review/HiddenSurfacesReview.tsx
v2-integration/approved/src/review/importmap.ts
v2-integration/approved/src/review/index.html
v2-integration/approved/src/review/main.tsx
v2-integration/approved/src/review/ReviewApp.tsx
v2-integration/approved/src/review/ReviewRoomsPane.tsx
v2-integration/approved/src/review/ReviewRoomThread.tsx
v2-integration/approved/src/review/screens.ts
v2-integration/approved/src/review/shims/album.ts
v2-integration/approved/src/review/shims/assistant.ts
v2-integration/approved/src/review/shims/auth-ports.ts
v2-integration/approved/src/review/shims/capabilities.ts
v2-integration/approved/src/review/shims/contracts-runtime.ts
v2-integration/approved/src/review/shims/essences.ts
v2-integration/approved/src/review/shims/support.ts
v2-integration/approved/src/review/stickers.tsx
v2-integration/approved/src/review/theme.ts
v2-integration/approved/src/review/virtual-review.d.ts
v2-integration/approved/src/router.tsx
v2-integration/approved/src/routes/__root.tsx
v2-integration/approved/src/routes/_app.tsx
v2-integration/approved/src/routes/_app/ahora.tsx
v2-integration/approved/src/routes/_app/ajustes/$section.tsx
v2-integration/approved/src/routes/_app/chat/index.tsx
v2-integration/approved/src/routes/_app/chat/privados/$threadId.tsx
v2-integration/approved/src/routes/_app/chat/privados/index.tsx
v2-integration/approved/src/routes/_app/chat/salas/$threadId.tsx
v2-integration/approved/src/routes/_app/chat/salas/index.tsx
v2-integration/approved/src/routes/_app/chat/solicitudes.tsx
v2-integration/approved/src/routes/_app/esencias/$essenceId.tsx
v2-integration/approved/src/routes/_app/esencias/index.tsx
v2-integration/approved/src/routes/_app/notificaciones.tsx
v2-integration/approved/src/routes/_app/opin/$opinId.tsx
v2-integration/approved/src/routes/_app/opin/index.tsx
v2-integration/approved/src/routes/_app/opin/new.tsx
v2-integration/approved/src/routes/_app/perfil.tsx
v2-integration/approved/src/routes/_app/personas.tsx
v2-integration/approved/src/routes/_app/soporte/$ticketId.tsx
v2-integration/approved/src/routes/_app/soporte/index.tsx
v2-integration/approved/src/routes/_app/soporte/nuevo.tsx
v2-integration/approved/src/routes/_app/u/$personId.tsx
v2-integration/approved/src/routes/ar/buenos-aires.tsx
v2-integration/approved/src/routes/ar/index.tsx
v2-integration/approved/src/routes/ar/route.tsx
v2-integration/approved/src/routes/auth/callback.tsx
v2-integration/approved/src/routes/br/index.tsx
v2-integration/approved/src/routes/br/route.tsx
v2-integration/approved/src/routes/br/sao-paulo.tsx
v2-integration/approved/src/routes/chat-gay-chile.tsx
v2-integration/approved/src/routes/crear-cuenta.tsx
v2-integration/approved/src/routes/entrar.tsx
v2-integration/approved/src/routes/es/index.tsx
v2-integration/approved/src/routes/es/madrid.tsx
v2-integration/approved/src/routes/es/route.tsx
v2-integration/approved/src/routes/faq.tsx
v2-integration/approved/src/routes/global.tsx
v2-integration/approved/src/routes/incorporacion/foto.tsx
v2-integration/approved/src/routes/incorporacion/index.tsx
v2-integration/approved/src/routes/index.tsx
v2-integration/approved/src/routes/legal/$slug.tsx
v2-integration/approved/src/routes/mas-30.tsx
v2-integration/approved/src/routes/mx/cdmx.tsx
v2-integration/approved/src/routes/mx/index.tsx
v2-integration/approved/src/routes/mx/route.tsx
v2-integration/approved/src/routes/normas-comunidad.tsx
v2-integration/approved/src/routes/README.md
v2-integration/approved/src/routes/recuperar.tsx
v2-integration/approved/src/routes/restablecer.tsx
v2-integration/approved/src/routes/santiago.tsx
v2-integration/approved/src/routeTree.gen.ts
v2-integration/approved/src/server.ts
v2-integration/approved/src/server/assistant/handler.ts
v2-integration/approved/src/server/assistant/observability.ts
v2-integration/approved/src/server/assistant/path.ts
v2-integration/approved/src/server/assistant/policy.ts
v2-integration/approved/src/server/assistant/productTruth.ts
v2-integration/approved/src/server/assistant/provider.ts
v2-integration/approved/src/server/assistant/route.ts
v2-integration/approved/src/server/assistant/safety.ts
v2-integration/approved/src/server/assistant/validation.ts
v2-integration/approved/src/server/people/handler.ts
v2-integration/approved/src/server/people/route.ts
v2-integration/approved/src/server/photo/derivative/contract.ts
v2-integration/approved/src/server/photo/derivative/engine.ts
v2-integration/approved/src/server/photo/derivative/maintenance.ts
v2-integration/approved/src/server/photo/derivative/orphan-scan.ts
v2-integration/approved/src/server/photo/derivative/processor.ts
v2-integration/approved/src/server/photo/derivative/supabase-io.ts
v2-integration/approved/src/server/photo/handler.ts
v2-integration/approved/src/server/photo/route.ts
v2-integration/approved/src/server/profile/handler.ts
v2-integration/approved/src/server/profile/route.ts
v2-integration/approved/src/server/profile/update-handler.ts
v2-integration/approved/src/shared/people-list-path.ts
v2-integration/approved/src/shared/photo-endpoint-paths.ts
v2-integration/approved/src/shared/profile-bootstrap-path.ts
v2-integration/approved/src/shared/profile-update-path.ts
v2-integration/approved/src/shared/runtime-environment.ts
v2-integration/approved/src/start.ts
v2-integration/approved/src/styles.css
v2-integration/approved/src/test/a11y-primitives.test.tsx
v2-integration/approved/src/test/age-policy.test.ts
v2-integration/approved/src/test/album-fixture.ts
v2-integration/approved/src/test/album-pass-ui.test.tsx
v2-integration/approved/src/test/album.test.ts
v2-integration/approved/src/test/app-routing.test.tsx
v2-integration/approved/src/test/assistant-conformance.test.ts
v2-integration/approved/src/test/assistant-endpoint-fuzz.test.ts
v2-integration/approved/src/test/assistant-endpoint-scaffold.test.ts
v2-integration/approved/src/test/assistant-eval-corpus.test.ts
v2-integration/approved/src/test/assistant-g1.test.tsx
v2-integration/approved/src/test/assistant-g2.test.tsx
v2-integration/approved/src/test/assistant-g3-kb.test.ts
v2-integration/approved/src/test/assistant-kb-v2-patch.test.ts
v2-integration/approved/src/test/assistant-policy-kb-v2-alignment.test.ts
v2-integration/approved/src/test/assistant-product-truth-capability-alignment.test.ts
v2-integration/approved/src/test/assistant-server-truth-guards.test.ts
v2-integration/approved/src/test/auth-rules-eligibility.test.ts
v2-integration/approved/src/test/auth-session-adapter.test.ts
v2-integration/approved/src/test/capability.test.ts
v2-integration/approved/src/test/chat-capability-states.test.tsx
v2-integration/approved/src/test/chat-composer-emoji.test.tsx
v2-integration/approved/src/test/chat-grouping.test.ts
v2-integration/approved/src/test/chat-magic-fidelity-recovery.test.tsx
v2-integration/approved/src/test/chat-magic-visual-port.test.tsx
v2-integration/approved/src/test/chat-message-actions.test.tsx
v2-integration/approved/src/test/chat-notices.test.tsx
v2-integration/approved/src/test/chat-reply-selection.test.ts
v2-integration/approved/src/test/chat-reply.test.tsx
v2-integration/approved/src/test/chat-scroll.test.tsx
v2-integration/approved/src/test/chat-swipe.test.ts
v2-integration/approved/src/test/chat-viewport.test.ts
v2-integration/approved/src/test/client-server-boundary.test.ts
v2-integration/approved/src/test/contracts.test.ts
v2-integration/approved/src/test/design2-contract.test.ts
v2-integration/approved/src/test/esencias-composer.test.tsx
v2-integration/approved/src/test/essences.test.tsx
v2-integration/approved/src/test/fixtures/assistant-conformance-matrix.ts
v2-integration/approved/src/test/fixtures/assistant-eval-corpus.ts
v2-integration/approved/src/test/hidden-surfaces.test.tsx
v2-integration/approved/src/test/legal-routes-onboarding.test.tsx
v2-integration/approved/src/test/local-visual-qa.test.tsx
v2-integration/approved/src/test/notifications-model-reconciliation.test.tsx
v2-integration/approved/src/test/notifications.test.tsx
v2-integration/approved/src/test/participants-drawer.test.tsx
v2-integration/approved/src/test/personas-pagination.test.tsx
v2-integration/approved/src/test/photo-derivative-processor.test.ts
v2-integration/approved/src/test/photo-derivative-supabase-io.test.ts
v2-integration/approved/src/test/photo-endpoint.test.ts
v2-integration/approved/src/test/photo-maintenance.test.ts
v2-integration/approved/src/test/photo-mutation-ports.test.ts
v2-integration/approved/src/test/photo-orphan-scan.test.ts
v2-integration/approved/src/test/photo-ports.test.ts
v2-integration/approved/src/test/photo-reveal-ui.test.tsx
v2-integration/approved/src/test/presentation-flows.test.tsx
v2-integration/approved/src/test/presentation-rules.test.ts
v2-integration/approved/src/test/profile-people-safety.test.ts
v2-integration/approved/src/test/release-guard.test.ts
v2-integration/approved/src/test/render-settled.tsx
v2-integration/approved/src/test/request-actions.test.tsx
v2-integration/approved/src/test/residual-quick-wins.test.tsx
v2-integration/approved/src/test/resource-state-integrity.test.tsx
v2-integration/approved/src/test/resources.test.ts
v2-integration/approved/src/test/review-harness-theme.test.tsx
v2-integration/approved/src/test/revision4.test.tsx
v2-integration/approved/src/test/revision5-gates.test.tsx
v2-integration/approved/src/test/revision6.test.tsx
v2-integration/approved/src/test/rooms-ports.test.ts
v2-integration/approved/src/test/route-coverage.test.tsx
v2-integration/approved/src/test/runtime-environment.test.ts
v2-integration/approved/src/test/seo-baseline.test.ts
v2-integration/approved/src/test/seo-redirect-preservation.test.ts
v2-integration/approved/src/test/settings-legal-reconciliation.test.tsx
v2-integration/approved/src/test/setup.ts
v2-integration/approved/src/test/stream-mapping.test.ts
v2-integration/approved/src/test/streams.test.ts
v2-integration/approved/src/test/support-preonboarding.test.tsx
v2-integration/approved/src/test/support-tickets.test.tsx
v2-integration/approved/src/test/temporary-avatar-integration.test.tsx
v2-integration/approved/src/test/v2-1-entrypoint-isolation-regression.test.tsx
v2-integration/approved/src/v2/auth/auth-ports.ts
v2-integration/approved/src/v2/auth/session-vault.ts
v2-integration/approved/src/v2/auth/supabase-auth-session.ts
v2-integration/approved/src/v2/availability.ts
v2-integration/approved/src/v2/capability.ts
v2-integration/approved/src/v2/legacy-routes.json
v2-integration/approved/src/v2/legacy-routes.ts
v2-integration/approved/src/v2/onboarding-ports.ts
v2-integration/approved/src/v2/photo-ports.ts
v2-integration/approved/src/v2/presentation-rules.ts
v2-integration/approved/src/v2/preserved-content.ts
v2-integration/approved/src/v2/profile-bootstrap.ts
v2-integration/approved/src/v2/profile-people-safety-ports.ts
v2-integration/approved/src/v2/proposal.ts
v2-integration/approved/src/v2/public-routes.json
v2-integration/approved/src/v2/resources.ts
v2-integration/approved/src/v2/rooms-ports.ts
v2-integration/approved/src/v2/runtime.tsx
v2-integration/approved/src/v2/seo.ts
v2-integration/approved/src/v2/streams.ts
v2-integration/approved/src/v2/supabase-rest.ts
v2-integration/approved/src/v2/temporary-avatar.ts
v2-integration/approved/tsconfig.json
v2-integration/approved/V2_FRONTEND_BROWSER_E2E_SMOKE.md
v2-integration/approved/V2_FRONTEND_DARK_MODE_HARNESS_DIAGNOSIS_R1.md
v2-integration/approved/V2_FRONTEND_EVIDENCE_REFRESH.md
v2-integration/approved/V2_FRONTEND_FINAL_STABILITY_AUDIT_R1.md
v2-integration/approved/V2_FRONTEND_PWA_MANIFEST_EVIDENCE.md
v2-integration/approved/V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_CLOSEOUT_R1.md
v2-integration/approved/V2_MAGIC_PATTERNS_PHASE1_VISUAL_RECOVERY_R1.md
v2-integration/approved/V2_QA_ENVIRONMENT_PIN_DECISION_R1.md
v2-integration/approved/vite.config.ts
v2-integration/approved/vitest.config.ts
v2-integration/src/models.ts
v2-integration/src/ports.ts
v2-integration/src/runtime.ts
v2-integration/tests/ports.typecheck.ts
v2-integration/tests/runtime.test.mjs
```

## 5. Block C — accidentally ignored critical product files (6)

```text
v2-integration/approved/tools/photo-worker/worker.ts
v2-integration/approved/tools/photo-worker/e2e.ts
v2-integration/approved/tools/photo-worker/secret-scan.ts
v2-integration/approved/tools/photo-worker/package.json
v2-integration/approved/tools/photo-worker/bun.lock
v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md
```

## 6. Preservation note for the out-of-scope preserved zone

`v2-integration/preserved/**` (**5 024 files at first measurement, 5 047 at gate close, of which 7 are
this packet's own files**) is **not** in `FILES_REQUIRING_PROTECTION`, because it is evidence and is
being rewritten live. But it is also **not recoverable from git** (the whole zone is ignored by the
`preserved/` rule). It requires a *separate, later* offline snapshot decision, taken when writers stop.
Recorded here so the omission is explicit and intentional, not an oversight.


## 7. Execution status

```text
BACKUP_EXECUTED        = NO
ARCHIVE_CREATED        = NO
FILE_COPIED            = NO
FILE_MOVED             = NO
GIT_ADD                = NO
COMMIT                 = NO
PUSH                   = NO
G0                     = NO
FREEZE_HASH_RECALC     = NO
DESTRUCTIVE_ACTIONS    = 0
```

The list above is the input for the **next** gate. Nothing in this gate touched the files.

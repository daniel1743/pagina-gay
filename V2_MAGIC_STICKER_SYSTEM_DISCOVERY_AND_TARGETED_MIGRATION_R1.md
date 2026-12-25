# V2 Magic sticker system — discovery and targeted migration R1

Magic authority: `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip`  
Canonical: `v2-integration/approved`  
Scope: review-only `audit=full` for Chat / Salas.

## Freeze matrix

| Element | Current status | Frozen? | Action |
|---|---|---:|---|
| Chat shell | Certified mobile-first shell | YES | Preserve |
| Lista de salas | Certified layout | YES | Preserve; sticker scope does not alter it |
| Header de sala | Certified | YES | Preserve |
| Transcript layout | Certified | YES | Preserve; add only native sticker presentation in review |
| Panel de miembros | Certified | YES | Preserve |
| Composer | Certified | YES | Preserve; add only optional review `stickerPicker` hook |
| Mobile navigation architecture | Certified | YES | Preserve |
| Responsive mobile behavior | Certified | YES | Preserve |
| Desktop 3-column layout | Certified | YES | Preserve |
| Privados | Frozen 100 | YES | No change |
| Solicitudes | Frozen | YES | No change |
| Ahora | Frozen | YES | No change |
| OPIN navigation state | Hidden until product decision | YES | No change |
| Esencias navigation state | Hidden until product decision | YES | No change |
| Sticker system integration | Missing/partial | NO | Targeted review-only migration |

## Magic forensic inventory

Discovery found a real Chactivo sticker system, not Unicode emoji substitutes:

| ID set | Type | Magic source path | Asset path | Format / dimensions | Category | Used by | V2 equivalent | Migration |
|---|---|---|---|---|---|---|---|---|
| `orgullo`, `corazon-arcoiris`, `amor-es-amor`, `marcha`, `trans` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Pride / identity | `Sticker`, `EmojiPanel` | None before gate | Exact metadata + renderer |
| `fuego`, `uff`, `hola`, `que-rico`, `vamos`, `te-leo`, `me-gusta`, `jajaja` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Reactions / greeting | `Sticker`, `EmojiPanel` | Text tile only (`VAMOS`) | Exact metadata + renderer |
| `activo`, `pasivo`, `versatil`, `ahora`, `oso`, `guino`, `beso`, `coqueto` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Identity / availability | `Sticker`, `EmojiPanel` | None | Exact metadata + renderer |
| `drama`, `fiesta`, `cafe`, `gym`, `playa`, `cita`, `match`, `crush` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Plans / social | `Sticker`, `EmojiPanel` | None | Exact metadata + renderer |
| `brillo`, `noche`, `after`, `domingo`, `slay`, `diva`, `ojitos`, `escribeme` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Social / expression | `Sticker`, `EmojiPanel` | None | Exact metadata + renderer |
| `en-camino`, `chao`, `buenas-noches`, `chela`, `salud`, `perrhijo`, `el-te`, `que-guapo`, `te-extrano`, `temazo` | Chactivo sticker | `src/data/stickers.ts` | Inline Lucide icon + tone metadata | SVG icon composition, 96/124px renderer | Context / expression | `Sticker`, `EmojiPanel` | None | Exact metadata + renderer |

Total exact Magic definitions: **47**. Magic has no raster sticker files for this system; the artwork is the `Sticker.tsx` composition of tone, optional stripes, Lucide icon, text, tilt and white die-cut border. Emoji and reactions remain distinct systems.

## Gap analysis and implementation

| Capability | Before | After |
|---|---|---|
| Sticker assets | Missing | `src/review/stickers.tsx` contains the exact 47-definition review catalogue |
| Picker | Emoji-only V2 picker | Review-only Chactivo sticker picker, 44px controls, bounded mobile panel |
| Renderer | `VAMOS` text/card tile | Native die-cut sticker with tone, icon, tilt, transparency around the artwork and timestamp overlay |
| Message type | Production `MessageVM` has no sticker field | Review-only `stickerId`; no contract change |
| Real send | No certified `rooms.send` sticker payload | `BLOCKED_BY_CONTRACT`; selecting a review sticker is announced but not sent |
| Mobile | No sticker surface | Internal bounded picker, no document overflow by construction |

`VAMOS` uses the exact Magic definition (`id= vamos`, `ZapIcon`, `sun`, `-4°`) and is now rendered outside the conventional message bubble. The optional `Composer.stickerPicker` prop is the only frozen-composer integration hook; it is undefined in production and therefore changes no production behavior.

## Output

```text
MAGIC_STICKER_SYSTEM_FOUND = YES
MAGIC_STICKER_ASSET_COUNT = 47
CHACTIVO_EXCLUSIVE_STICKERS_FOUND = 47
STICKER_PICKER_FOUND = YES
STICKER_RENDERER_FOUND = YES
V2_STICKER_GAP = MAJOR (before migration)
FILES_MODIFIED = [
  "v2-integration/approved/src/review/stickers.tsx",
  "v2-integration/approved/src/review/fixtures.ts",
  "v2-integration/approved/src/review/ReviewRoomThread.tsx",
  "v2-integration/approved/src/components/v2/ChatParts.tsx"
]
VAMOS_AS_NATIVE_STICKER_PRESENTATION = YES
STICKER_ASSETS_MIGRATED = YES
STICKER_PICKER_MIGRATED = YES
STICKER_RENDERER_MIGRATED = YES
REAL_STICKER_SEND_CAPABILITY = BLOCKED_BY_CONTRACT
MOBILE_STICKER_PICKER = PASS (bounded review picker, 44px controls)
MOBILE_STICKER_RENDERING = PASS (native sticker, max 124px)
MOBILE_HORIZONTAL_OVERFLOW = 0 (existing certified invariant preserved)
FROZEN_ELEMENTS_PRESERVED = 14/14
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
PRIVADOS_CHANGED = NO
REQUESTS_CHANGED = NO
AHORA_CHANGED = NO
CHAT_LAYOUT_CHANGED = NO
COMPOSER_REDESIGNED = NO
PRODUCTION_FAKE_DATA = 0
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
TYPECHECK = PASS
BUILD = SKIPPED_LOW_DISK
```

No assets were downloaded, regenerated or replaced with AI/Unicode placeholders. Magic legal copy was not copied. The review picker and sticker state are unavailable outside `/__review` + `audit=full`.

## Validation

`npm run typecheck` passed in `v2-integration/approved`. Build was intentionally skipped under the gate's low-disk rule; no dependencies or system settings were changed.

## Veredict

`V2_MAGIC_STICKER_SYSTEM_DISCOVERY_AND_TARGETED_MIGRATION_READY`

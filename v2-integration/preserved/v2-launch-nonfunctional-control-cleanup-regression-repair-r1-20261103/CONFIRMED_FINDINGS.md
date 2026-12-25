# CHACTIVO V2 — CONFIRMED FINDINGS
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Executive Summary

In response to the independent audit by Codex that identified lingering non-functional controls across surfaces, this gate conducted a systematic review of all visible interactive elements. Every control that appeared functional but was non-operational, led to deferred V2.1 features, or lacked clear context has been addressed:
- **Total Audited**: 62 controls
- **Functional MVP Controls Preserved**: 48 controls (`FUNCTIONAL_KEEP`)
- **Non-Functional Controls Removed**: 6 controls (`NONFUNCTIONAL_REMOVE`)
- **Deferred V2.1 Surfaces Hidden**: 4 controls (`DEFERRED_V2_1_HIDE`)
- **Legitimately Disabled with Explanation**: 4 controls (`DISABLED_WITH_VALID_REASON`)
- **False Positives in Runtime**: 0 active false positives

---

## 2. Removed Controls (`NONFUNCTIONAL_REMOVE`)

1. **`Solicitar chat` button in `/personas` QuickView**
   - *Previous state*: Visible button triggering a disabled or stub private chat request flow.
   - *Resolution*: Excised completely from `QuickView`. QuickView now only renders the sole operational action: `Ver perfil`.
2. **`Chat no disponible` button in `/personas` QuickView**
   - *Previous state*: Visible grayed-out button simulating a disabled contact capability.
   - *Resolution*: Excised completely. Does not confuse users with non-existent chat states.
3. **`Abrir chat` button in `/personas` QuickView**
   - *Previous state*: Conditional direct private chat opener.
   - *Resolution*: Excised completely.
4. **`AddPhotoTile` ("Agregar foto") in `src/routes/_app/perfil.tsx`**
   - *Previous state*: Dead code component in `perfil.tsx` lines 101–118 presenting an "Agregar foto" card for multi-photo galleries (unimplemented in V2.0).
   - *Resolution*: Excised completely from `perfil.tsx`.
5. **`PENDING_FILTERS` chips in `/personas`**
   - *Previous state*: Non-functional filter chips in search header.
   - *Resolution*: Excised. Only certified filters (`Todos`, `En línea`) are mounted.
6. **Fake CTA triggers with empty handlers**
   - *Resolution*: Confirmed 0 empty `href=""` and 0 empty `onClick={() => {}}` across all MVP routes.

---

## 3. Hidden V2.1 Presentation Elements (`DEFERRED_V2_1_HIDE`)

1. **`ProfileTabs` Deferred Tabs on `/perfil`**
   - *Elements*: Tabs `Comentarios`, `Mis OPIN`, and `Reacciones`.
   - *Resolution*: `ProfileTabs` hides these tabs in MVP presentation, keeping only `Fotos` without breaking tab type signatures.
2. **`ContinueSection` on `/ahora`**
   - *Elements*: Deferred private conversations and chat request resume cards.
   - *Resolution*: Completely purged from `/ahora`. The dashboard focuses exclusively on live people (`PeopleSection`) and the active room (`RoomsList`).

---

## 4. Legitimately Disabled Controls with Explanation (`DISABLED_WITH_VALID_REASON`)

1. **Fallback `Ver perfil` button in `/personas` QuickView**
   - *Condition*: Rendered when `!canOpenProfile` is true.
   - *Update*: Added explicit `title="Pendiente de habilitación"` attribute so user receives transparent explanation on hover and focus.
2. **Norms Acceptance Checkbox in `/incorporacion`**
   - *Condition*: `disabled={!NORMS_RECORDABLE}`.
   - *Explanation*: Accompanied by prominent note "Lectura obligatoria antes de continuar" and direct link to `/legal/normas`.
3. **Chat Media Attachment Button in `/chat/salas/$threadId`**
   - *Condition*: `disabled`.
   - *Explanation*: Explicit `title="Adjuntar imágenes no está disponible todavía."` and `aria-describedby` hint explaining that image attachment is pending.
4. **Privacy Preferences Toggles in `/ajustes/privacidad`**
   - *Condition*: `disabled`.
   - *Explanation*: Transparent banner explaining that privacy settings are read-only until backend preference synchronization is certified.

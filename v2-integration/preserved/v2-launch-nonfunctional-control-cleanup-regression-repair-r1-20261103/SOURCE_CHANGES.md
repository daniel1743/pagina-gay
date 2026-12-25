# CHACTIVO V2 — SOURCE CHANGES
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Summary of Changes

Two files were touched during this gate in `v2-integration/approved`:
1. `src/routes/_app/personas.tsx`: Added explicit `title="Pendiente de habilitación"` attribute to the fallback disabled `Ver perfil` button in `QuickView` (`line 92`).
2. `src/test/nonfunctional-control-cleanup.test.tsx`: Created new dedicated test suite (7 tests) certifying that all visible MVP controls are functional, clean of fake stubs/toasts, and that disabled states have honest explanations.

---

## 2. Detailed Diff

### `src/routes/_app/personas.tsx`

```diff
--- a/src/routes/_app/personas.tsx
+++ b/src/routes/_app/personas.tsx
@@ -89,7 +89,7 @@ function QuickView({ person: p, onClose }: { person: PersonSummary | null; onClo
           <Link to="/u/$personId" params={{ personId: p.id }} className="btn btn-primary flex-1 text-center">
             Ver perfil
           </Link>
-        ) : (
-          <button disabled className="btn btn-primary flex-1 opacity-50 cursor-not-allowed">
+        ) : (
+          <button disabled title="Pendiente de habilitación" className="btn btn-primary flex-1 opacity-50 cursor-not-allowed">
             Ver perfil
           </button>
         )}
```

### `src/test/nonfunctional-control-cleanup.test.tsx` (New Test File)

Covers:
- Landing page link destinations (no empty `href`, no invalid `#` anchors).
- Auth form button functionality and field validation without stub handlers.
- `/perfil` future tab hiding (`comentarios`, `opin`, `reacciones`) and preservation of `MainPhotoTile` ("Cambiar foto principal" -> `/incorporacion/foto`).
- `/personas` disabled `Ver perfil` fallback explanation via `title="Pendiente de habilitación"`.
- `/incorporacion/foto` upload pipeline functionality (`photo.beginUpload`, `photo.upload`, `photo.activate`, `photo.cancel`).
- Principal room message composer and room action bar without fake controls or dead triggers.

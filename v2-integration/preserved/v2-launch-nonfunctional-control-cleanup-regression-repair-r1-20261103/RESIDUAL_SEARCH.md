# CHACTIVO V2 — RESIDUAL SEARCH EVIDENCE
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Audit Queries & Findings

### A. Empty Hrefs / Dead Anchors
- **Query**: Search for `href=""` or `href="#"` across all `.tsx` and `.ts` files in `src/routes/` and `src/components/`.
- **Result**: `ZERO OCCURRENCES`. All anchor and Link components point to defined route paths or valid hash anchors.

### B. Empty / Stub onClick Handlers
- **Query**: Search for `onClick={() => {}}` or `onClick={() => void 0}`.
- **Result**: `ZERO OCCURRENCES`. No empty or no-op arrow functions are attached to interactive elements.

### C. Generic "Próximamente" / Stub Toasts
- **Query**: Search for `toast(` across `src/routes/` and `src/components/`.
- **Occurrences Found**: Exactly 1 occurrence in `src/components/layout/AppShell.tsx:63`:
  ```tsx
  toast({ title: 'Error de red', description: 'Comprueba tu conexión e inténtalo de nuevo.', variant: 'destructive' });
  ```
  This is a legitimate network failure notification and not a "próximamente" placeholder.
- **Result**: `ZERO STUB TOASTS`.

### D. Removed Controls Check
- `Solicitar chat`: `ZERO OCCURRENCES` in MVP routes (`personas.tsx`, `u/$personId.tsx`, `ahora.tsx`, `perfil.tsx`).
- `Chat no disponible`: `ZERO OCCURRENCES` in MVP routes.
- `Abrir chat`: `ZERO OCCURRENCES` in MVP routes.
- `AddPhotoTile`: `ZERO OCCURRENCES` in MVP routes.
- `Agregar foto`: `ZERO OCCURRENCES` in MVP routes.

### E. Public Reachability of Hidden Surfaces
- `/chat/privados`: Fail-closed (`HiddenSurface`).
- `/chat/privados/$threadId`: Fail-closed (`HiddenSurface`).
- `/chat/solicitudes`: Fail-closed (`HiddenSurface`).
- `/opin`: Fail-closed (`HiddenSurface`).
- `/esencias`: Fail-closed (`HiddenSurface`).

---

## 2. Conclusion

The canonical frontend is completely free of dead or misleading controls, fake toast triggers, and exposed V2.1 action points.

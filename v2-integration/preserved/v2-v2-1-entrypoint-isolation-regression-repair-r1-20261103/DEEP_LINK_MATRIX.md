# CHACTIVO V2 — DEEP LINK ISOLATION MATRIX
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Requirement**: If a user or external crawler follows a direct deep link to any deferred V2.1 surface, the system must FAIL CLOSED safely.
- **Fail-Closed Definition**:
  1. Render `HiddenSurface` unconditionally.
  2. Inform the user that the functionality is not yet available.
  3. Offer clear and prominent primary navigation to `/chat/salas` (Principal room).
  4. Offer secondary navigation to `/` (Home).
  5. Do NOT execute any underlying background mutations, socket connections, or data queries for that feature.

---

## Deep Link Verification Table

| Deep Link Route | Component Mounted | Rendered Message | Primary Exit Route | Secondary Exit Route | Under-the-hood Mutations | Tested in Test Suite |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/chat/privados` | `HiddenSurface` | "El chat privado todavía no está disponible." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx`<br>`v2-1-entrypoint-isolation-regression.test.tsx` |
| `/chat/privados/$threadId`<br>(e.g. `/chat/privados/t-99`) | `HiddenSurface` | "El chat privado todavía no está disponible." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx`<br>`v2-1-entrypoint-isolation-regression.test.tsx` |
| `/chat/solicitudes` | `HiddenSurface` | "Las solicitudes de chat todavía no están disponibles." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx`<br>`v2-1-entrypoint-isolation-regression.test.tsx` |
| `/opin` | `HiddenSurface` | "OPIN no está disponible en este momento." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx` |
| `/opin/$postId`<br>(e.g. `/opin/post-123`) | `HiddenSurface` | "OPIN no está disponible en este momento." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx` |
| `/esencias` | `HiddenSurface` | "Esencias no está disponible en este momento." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx` |
| `/soporte` | `HiddenSurface` | "El centro de ayuda está en preparación." | `/chat/salas` | `/` | NONE | `hidden-surfaces.test.tsx` |

---

## Concrete Test Assertions

From `src/test/v2-1-entrypoint-isolation-regression.test.tsx`:
```tsx
it('/chat/privados renderiza HiddenSurface con salidas seguras', () => {
  renderWithProviders(<ChatPrivadosRouteComponent />);
  expect(screen.getByText(/El chat privado todavía no está disponible/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ir a la sala principal/i })).toHaveAttribute('href', '/chat/salas');
  expect(screen.getByRole('link', { name: /Volver al inicio/i })).toHaveAttribute('href', '/');
});

it('/chat/privados/$threadId renderiza HiddenSurface con salidas seguras', () => {
  renderWithProviders(<ChatPrivadoThreadRouteComponent />);
  expect(screen.getByText(/El chat privado todavía no está disponible/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ir a la sala principal/i })).toHaveAttribute('href', '/chat/salas');
});

it('/chat/solicitudes renderiza HiddenSurface con salidas seguras', () => {
  renderWithProviders(<ChatSolicitudesRouteComponent />);
  expect(screen.getByText(/Las solicitudes de chat todavía no están disponibles/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ir a la sala principal/i })).toHaveAttribute('href', '/chat/salas');
});
```
Result: All tests PASS.

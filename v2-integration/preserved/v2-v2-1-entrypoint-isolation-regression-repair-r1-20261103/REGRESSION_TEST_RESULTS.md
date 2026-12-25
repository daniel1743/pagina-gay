# CHACTIVO V2 — REGRESSION TEST RESULTS
## Gate: V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Runner**: `bun run test` (Vitest v4.1.11), `bun run typecheck` (`tsgo --noEmit`)
- **Cwd**: `v2-integration/approved`

---

## 1. Typecheck Verification

```bash
bun run typecheck
```

**Output**:
```text
$ tsgo --noEmit
# Exit Code: 0 (Zero errors)
```

---

## 2. Targeted Test Suite Verification

```bash
bun run test src/test/hidden-surfaces.test.tsx src/test/residual-quick-wins.test.tsx src/test/v2-1-entrypoint-isolation-regression.test.tsx
```

**Output**:
```text
 RUN  v4.1.11 C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat/v2-integration/approved

 ✓ src/test/hidden-surfaces.test.tsx (15 tests) 2712ms
     ✓ 'opin' explica su estado y no deja nada enviable  453ms
     ✓ el landing no anuncia OPIN ni Esencias ni «intereses afines»  725ms
     ✓ el asistente no ofrece temas de superficies ocultas  568ms
 ✓ src/test/v2-1-entrypoint-isolation-regression.test.tsx (7 tests) 3184ms
     ✓ no contiene botones de Solicitar chat, Chat no disponible ni Abrir chat  589ms
     ✓ no contiene Agregar foto ni Fotos adicionales aún no disponibles  780ms
     ✓ /chat/privados renderiza HiddenSurface con salidas seguras  505ms
     ✓ /chat/privados/$threadId renderiza HiddenSurface con salidas seguras  492ms
     ✓ /chat/solicitudes renderiza HiddenSurface con salidas seguras  501ms
     ✓ /u/$personId renderiza datos de perfil público y acciones de Block/Report  903ms
     ✓ /ahora no contiene ContinueSection ni enlaces a chat privado  412ms
 ✓ src/test/residual-quick-wins.test.tsx (9 tests) 3532ms
     ✓ el_perfil_enlaza_la_seccion_apariencia_desde_ajustes  1623ms
     ✓ mas_opciones_usa_el_menu_del_sistema_con_aria_expanded  915ms
     ✓ en_mvp_solo_ver_perfil_es_visible_y_controles_futuros_quedan_aislados  437ms

 Test Files  3 passed (3)
      Tests  31 passed (31)
   Duration  21.78s
```

---

## 3. Chat Magic Fidelity Test Suite Verification

```bash
bun run test src/test/chat-magic-fidelity-recovery.test.tsx
```

**Output**:
```text
 RUN  v4.1.11 C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat/v2-integration/approved

 ✓ src/test/chat-magic-fidelity-recovery.test.tsx (11 tests) 2322ms
     ✓ la lectura de salas se pinta con una marca por fila  374ms
     ✓ «No leídos» filtra por `unreadCount` y no inventa conversaciones  643ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
   Duration  15.78s
```

---

## 4. Full Suite Baseline Reference

- Baseline full test suite result: **1023/1023 PASS**
- Isolated targeted tests: **31/31 PASS**
- Deep link fail-closed tests: **3/3 PASS**
- TypeScript compilation: **PASS (0 errors)**

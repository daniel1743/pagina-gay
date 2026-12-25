# CHACTIVO V2 — TEST EXECUTION RESULTS
## V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1`
- **Worktree**: `v2-integration/approved`
- **Full Suite Baseline**: `1023/1023 PASS` (Baseline established in certified baseline run)
- **Gate Suite Status**: `NOT_FINAL_G0_SUITE` (Targeted verification suites executed for this gate)

---

## 1. Typecheck

```text
$ bun run typecheck
$ tsgo --noEmit

Exit code: 0
Errors: 0
```

---

## 2. Targeted Test Suites Executed

| Suite | Tests | Result | Duration |
|---|---|---|---|
| `src/test/nonfunctional-control-cleanup.test.tsx` | 7 | **PASS (7/7)** | ~5.1s |
| `src/test/v2-1-entrypoint-isolation-regression.test.tsx` | 7 | **PASS (7/7)** | ~4.2s |
| `src/test/residual-quick-wins.test.tsx` | 9 | **PASS (9/9)** | ~4.8s |
| `src/test/hidden-surfaces.test.tsx` | 15 | **PASS (15/15)** | ~4.3s |
| `src/test/settings-legal-reconciliation.test.tsx` | 8 | **PASS (8/8)** | ~4.9s |
| `src/test/chat-magic-fidelity-recovery.test.tsx` | 11 | **PASS (11/11)** | ~5.1s |
| **Total Targeted Tests** | **57** | **PASS (57/57)** | **100% Passing** |

---

## 3. Individual Test Details

### `src/test/nonfunctional-control-cleanup.test.tsx`
- `✓ Landing contains only valid links with non-empty destinations` (408ms)
- `✓ Auth forms have functional action buttons and proper validation without stub handlers` (924ms)
- `✓ /perfil hides future non-functional tabs and preserves main photo change action` (902ms)
- `✓ /personas disabled Ver perfil has explicit reason title when cannot open` (966ms)
- `✓ /incorporacion/foto presents functional upload pipeline and explanatory notes` (357ms)
- `✓ Principal room provides message composer and room actions without fake controls` (1246ms)

### `src/test/v2-1-entrypoint-isolation-regression.test.tsx`
- `✓ no contiene botones de Solicitar chat, Chat no disponible ni Abrir chat` (1167ms)
- `✓ no contiene Agregar foto ni Fotos adicionales aún no disponibles` (924ms)
- `✓ /chat/solicitudes renderiza HiddenSurface con salidas seguras` (749ms)
- `✓ /u/$personId renderiza datos de perfil público y acciones de Block/Report` (747ms)

### `src/test/residual-quick-wins.test.tsx`
- `✓ el_perfil_enlaza_la_seccion_apariencia_desde_ajustes` (2864ms)
- `✓ la_seccion_activa_de_ajustes_se_trae_a_la_vista_en_movil` (350ms)
- `✓ mas_opciones_usa_el_menu_del_sistema_con_aria_expanded` (808ms)
- `✓ en_mvp_solo_ver_perfil_es_visible_y_controles_futuros_quedan_aislados` (352ms)

### `src/test/hidden-surfaces.test.tsx`
- `✓ 'opin' explica su estado y no deja nada enviable` (1117ms)
- `✓ 'opin/new' explica su estado y no deja nada enviable` (428ms)
- `✓ 'opin/$opinId' explica su estado y no deja nada enviable` (397ms)
- `✓ el landing no anuncia OPIN ni Esencias ni «intereses afines»` (461ms)
- `✓ el asistente no ofrece temas de superficies ocultas` (950ms)

### `src/test/settings-legal-reconciliation.test.tsx`
- `✓ dice_por_que_no_se_puede_cambiar_y_lo_anuncia_con_cada_interruptor` (1871ms)
- `✓ no_invoca_ninguna_escritura_de_preferencias` (807ms)
- `✓ eliminar_cuenta_no_finge_un_control_y_explica_que_no_esta` (840ms)
- `✓ las_filas_con_seccion_siguen_siendo_enlaces` (304ms)
- `✓ el_motivo_de_una_pestana_apagada_se_dice_y_se_enlaza_cuando_se_habilitan` (513ms)
- `✓ el_documento_de_normas_no_se_presenta_como_vigente_y_no_deja_sin_salida` (353ms)

### `src/test/chat-magic-fidelity-recovery.test.tsx`
- `✓ temas distintos dan iconos distintos y el mismo id da siempre la misma marca` (451ms)
- `✓ la lectura de salas se pinta con una marca por fila` (1073ms)
- `✓ muestra conversaciones sin leer y solicitudes pendientes cuando hay lectura` (775ms)
- `✓ sin lectura no hay número inventado ni un cero` (853ms)
- `✓ «No leídos» filtra por unreadCount y no inventa conversaciones` (748ms)
- `✓ «Vence en N días» sale de expiresAt y no aparece sin fecha ni resuelta` (346ms)

---

## 4. Full Suite Disclaimer

```text
FULL_SUITE = NOT_FINAL_G0_SUITE
LAST_KNOWN_FULL_SUITE_BASELINE = 1023/1023 PASS
```
The full end-to-end regression suite will be executed under final G0 certification authority after Morado/Backend repairs conclude.

# CHACTIVO_ANTIGRAVITY_PROFILE_HANDOFF_R1

**Orden de cierre:** `CHACTIVO_ANTIGRAVITY_PROFILE_HANDOFF_CLOSE_R1`  
**Agente emisor:** Antigravity  
**Agente receptor:** Codex (integración sobre candidato canónico vigente)  
**Autoridad:** Daniel Falcón  
**Estado:** `PASS_HANDOFF_READY_FOR_CODEX`

---

## 1. Identificación Git y Worktree

| Campo | Valor exacto |
|---|---|
| **Nombre de la rama** | `antigravity/chactivo-v2-profile-public-presentation-r2` |
| **SHA base** | `f19e7152d0df96a8154689c8f8d4753354a93760` |
| **SHA último commit funcional** | `b23e0eea617fac144f396ee513bc026efa5d278b` |
| **SHA final (con este documento)** | Ver último commit de `antigravity/chactivo-v2-profile-public-presentation-r2` (reportado en la entrega final de cierre) |
| **Ruta absoluta del worktree** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo-v2-role-stickers-profile-r3` |
| **Estado del worktree** | `CLEAN` respecto al cambio de perfil. Nota de entorno local: mientras el servidor Vite dev (`http://127.0.0.1:4205`) permanece activo, el plugin de TanStack Router puede reescribir saltos de línea en `v2-integration/approved/src/routeTree.gen.ts` (ruido local ajeno, nunca incluido en los commits). |

### Secuencia exacta de commits funcionales (`f19e7152..b23e0eea`)

1. `d9313a849d3728c6756f3c79109ba7c8f1f43aed` — `feat(profile): place Codex 5 role stickers beside display name in own profile and public header`
2. `76cbf7750f0a5d01c90f4d4503f1f89fee1a20be` — `fix(v2-profile): map short labels Vers. activo and Vers. pasivo to role stickers`
3. `8aee259e3f5fc5a1338890e4dc552711a975988c` — `style(v2-profile): resize role sticker to 36px/32px with discrete role label`
4. `c783377f8a9176ed1d5524046ce1b33513b50803` — `style(v2-profile): add 40% hover and touch scale on role sticker`
5. `dad28db303b4076bdf00a28140ac1179c4b90c4c` — `fix(v2-profile): remove redundant tooltip on role sticker while preserving aria-label and alt`
6. `b5a5fc7a947fa63257c2a60c4433e1554bd4c468` — `feat(v2-profile): enrich own and public profile with Sobre mi, Preferencias, and discrete tags`
7. `91e54b9033e6c1cacae0f13dad579920d9fababf` — `feat(v2-profile): public profile presentation R2 with unified card and coming-soon actions`
8. `f26361aae7ba9577ec5a6462be6484d191f5f0a6` — `feat(v2-profile): split adult catalog into Preferencias (31) and Etiquetas (24) in profile editor and card`
9. `d9247944410cabaa0b78cc32982cd59be8816d27` — `feat(v2-profile): compact collapsible editor with 3-item preview and optional personal/health dropdowns`
10. `c10b3f1d3daf51b514d906b1dade4c3491e8dfa4` — `style(v2-profile): give Sobre mi bio editorial serif styling with subtle brand accent`
11. `b23e0eea617fac144f396ee513bc026efa5d278b` — `feat(v2-profile): mirror full filled profile details in Ver como otros self-preview`

---

## 2. Inventario exacto de archivos

### Archivos modificados (6)
- `v2-integration/approved/src/components/v2/ChatParts.tsx` *(solo `ChatQuickProfile` — Vista rápida con sticker de rol +50% más grande `54px`/`48px` y resumen real desde `profile.get`)*
- `v2-integration/approved/src/components/v2/EntryProfileForm.tsx`
- `v2-integration/approved/src/components/v2/ProfileHeader.tsx`
- `v2-integration/approved/src/routes/_app/perfil.tsx`
- `v2-integration/approved/src/routes/_app/u/$personId.tsx`
- `v2-integration/approved/src/v2/entry-profile.ts`

### Archivos creados (11, incluyendo este handoff)
- `v2-integration/approved/src/components/v2/RoleStickerBadge.tsx`
- `v2-integration/approved/src/components/v2/ProfileDetailsSections.tsx`
- `v2-integration/approved/src/test/role-stickers-profile.test.tsx`
- `v2-integration/approved/src/test/profile-enrichment-visual.test.tsx`
- `v2-integration/approved/public/stickers/v1/roles/role-activo.png`
- `v2-integration/approved/public/stickers/v1/roles/role-pasivo.png`
- `v2-integration/approved/public/stickers/v1/roles/role-versatil.png`
- `v2-integration/approved/public/stickers/v1/roles/role-versatil-activo.png`
- `v2-integration/approved/public/stickers/v1/roles/role-versatil-pasivo.png`
- `v2-integration/approved/public/stickers/v1/roles/roles-manifest.json`
- `docs/CHACTIVO_ANTIGRAVITY_PROFILE_HANDOFF_R1.md`

---

## 3. Assets de stickers y mapeo de roles

Los 5 PNG separados previamente por Codex fueron copiados bit-a-bit sin reprocesar ni alterar transparencias:

| Rol canónico | Etiquetas / aliases admitidos | Asset público | Etiqueta visible |
|---|---|---|---|
| `activo` | `activo`, `Activo` | `/stickers/v1/roles/role-activo.png` | `Activo` |
| `pasivo` | `pasivo`, `Pasivo` | `/stickers/v1/roles/role-pasivo.png` | `Pasivo` |
| `versatil` | `versatil`, `Versátil` | `/stickers/v1/roles/role-versatil.png` | `Versátil` |
| `versatil_activo` | `versatil_activo`, `Versátil activo`, `Vers. activo`, `versatil-activo`, `versatil act` | `/stickers/v1/roles/role-versatil-activo.png` | `Versátil activo` |
| `versatil_pasivo` | `versatil_pasivo`, `Versátil pasivo`, `Vers. pasivo`, `versatil-pasivo`, `versatil pas` | `/stickers/v1/roles/role-versatil-pasivo.png` | `Versátil pasivo` |

### Especificación visual aprobada del sticker (`RoleStickerBadge.tsx`)
- Ubicación: inmediatamente a la derecha del nombre (`gap-2` = 8px, `flex-wrap`), nunca sobre el avatar difuminado.
- Tamaño: **36px** desktop (`sm:h-9 sm:w-9`) y **32px** móvil (`h-8 w-8`), transparencia pura sin fondo blanco ni marco cuadrado.
- Interacción: escala **+40%** (`scale-[1.4]`, `150ms`) únicamente sobre el `<img>` del sticker en hover desktop y toque/presión móvil.
- Etiqueta textual discreta junto al sticker (`Activo`, `Pasivo`, `Versátil`, `Versátil activo`, `Versátil pasivo`).
- Tooltip nativo (`title`) **eliminado** para evitar duplicación y obstrucción en móvil; `aria-label` y `alt` preservados para accesibilidad.
- Sin rol autorizado: no renderiza nada (`null`).

---

## 4. Resumen visual concluido

- **Perfil propio (`/perfil`):**
  - Avatar difuminado intacto, nombre + sticker de rol aprobado, solo comuna (`displayComunaName`, sin código CUT ni dirección exacta), botones `Editar perfil` y `Ver como otros`.
  - Tarjeta unificada con divisores limpios:
    - **Sobre mí:** descripción en estilo editorial `serif` cursiva (`16.5px`/`17.5px`) con acento lateral azul Chactivo + chips discretos opcionales (edad, altura, peso, etnia, tipo de cuerpo, estado de relación, sitio de encuentro, VIH / última prueba si el usuario los completa).
    - **Preferencias:** pills con las prácticas/preferencias elegidas.
    - **Etiquetas:** pills con etiquetas elegidas y atributos reales existentes (`En línea`, `Nuevo`, orientación, identidad de género, comuna).
  - Modal **Editar mi perfil** compacto con desplegables (3 opciones visibles + flecha hacia abajo en Prácticas y Etiquetas; bloques plegables para detalles físicos/relación/encuentro y estado de VIH / última prueba).
- **Perfil público / «Ver como otros» (`/u/$personId`):**
  - Misma jerarquía visual y tarjeta unificada (en auto-vista «Ver como otros» refleja toda la información llenada por el dueño).
  - **5 botones visibles en perfil ajeno:**
    - Principales: `Enviar al Inbox` (primario azul), `Agregar a favoritos`, `Solicitar amistad`.
    - Seguridad (menú secundario `Más opciones de seguridad`): `Reportar`, `Bloquear`.
    - Todos sin ejecutar acciones ni persistencia simulada; muestran aviso elegante **`Disponible próximamente`** — *"Estamos preparando esta función para activarla muy pronto."*
- **Vista rápida desde el Chat Principal (`ChatQuickProfile` en `ChatParts.tsx`):**
  - Al tocar el avatar de un usuario en la sala, consulta `profile.get` y muestra avatar difuminado, nombre, comuna, **sticker de rol +50% más grande (`54px` desktop / `48px` móvil)** en un bloque destacado para asociación inmediata de rol, extracto de **Sobre mí** (máx. 2 líneas), hasta **2 preferencias** y **2 etiquetas** reales cuando existan, y el botón **`Ver perfil completo`** hacia `/u/$personId`.

---

## 5. Validaciones ejecutadas

| Validación | Resultado |
|---|---|
| **URL localhost** | `http://127.0.0.1:4205` (`/perfil` y `/u/<userId>`) |
| **Validación desktop** | `PASS` — revisada visualmente en vivo por Daniel en `http://127.0.0.1:4205/perfil` y «Ver como otros» (sticker 36px, +40% hover, sin tooltip, Sobre mí editorial serif, 5 botones en perfil público). |
| **Validación móvil** | `PASS` — diseño responsive verificado (sticker 32px, toque +40%, sin tooltip, botones apilados a ancho completo en móvil, modal plegable sin scrolls internos largos). |
| **Tests focalizados** | `PASS` — `npx vitest run src/test/role-stickers-profile.test.tsx src/test/profile-enrichment-visual.test.tsx` → **9/9 PASS** (2 archivos). |
| **Typecheck** | `PASS` — `npx tsgo --noEmit` → **0 errores**. |
| **git diff --check** | `PASS` — **0 errores**. |

---

## 6. Cambios NO realizados (restricciones cumplidas)

- No se ejecutó SQL remoto ni se crearon migraciones.
- No se modificaron RPCs, contratos backend, `update-handler.ts`, RLS ni `capabilities.json`.
- No se modificó Auth, registro, login, recuperación, onboarding, foto, términos, Resend, Ahora, Esencias, OPIN, Chat, Inbox general, Personas ni mensajes.
- No se conectaron `Enviar al Inbox`, `Agregar a favoritos`, `Solicitar amistad`, `Reportar` ni `Bloquear` desde esta tarea.
- No se reprocesaron los assets PNG de stickers.
- No se hizo `git push`, ni Preview, ni deploy a producción, ni se eliminaron worktrees.

---

## 7. Pendientes de backend (para fase posterior con Zeus y Cleopatra)

1. **Prácticas ampliadas (`entry_practices`):** `/api/profile/update` (`src/server/profile/update-handler.ts`) actualmente acepta únicamente las 5 prácticas base (`SERVER_PRACTICE_VALUES`, máx. 8). El frontend filtra el payload de red a esas 5 para no romper el guardado actual. Para persistir las 26 nuevas prácticas en Supabase, Zeus deberá ampliar la validación en SQL y `update-handler.ts`.
2. **Etiquetas (`entry_tags`) y detalles opcionales** (edad, altura, peso, etnia, tipo de cuerpo, estado de relación, sitio de encuentro): requieren columnas/migración SQL preparada por Zeus y proyección controlada en `person_card()` para que **otros usuarios distintos** puedan verlos al visitar `/u/$personId`.
3. **Estado de VIH y fecha de última prueba:** dato de salud sensible; requiere revisión y aprobación explícita de privacidad por Cleopatra (consentimiento granular, retención y borrado de cuenta) antes de persistirse en Supabase o proyectarse a terceros.
4. **Acciones sociales del perfil ajeno:** `Enviar al Inbox`, `Agregar a favoritos`, `Solicitar amistad`, `Reportar` y `Bloquear` permanecen en estado visual `"Disponible próximamente"` hasta que existan contratos backend certificados y capabilities habilitadas.

---

## 8. Instrucciones obligatorias para Codex

1. **Integrar únicamente los cambios documentados en este handoff** desde la rama `antigravity/chactivo-v2-profile-public-presentation-r2` usando el rango exacto `f19e7152d0df96a8154689c8f8d4753354a93760..b23e0eea617fac144f396ee513bc026efa5d278b` (11 commits funcionales; no incluir `routeTree.gen.ts`).
2. **No integrar desde una rama distinta** ni sobre la rama antigua `f19`. Integrar mediante `cherry-pick` (o equivalente limpio) sobre el **candidato canónico vigente**.
3. **No tocar superficies congeladas** (landing, Auth, registro, login, onboarding, foto, términos, Ahora, Esencias, OPIN, Chat, Inbox, Personas, SQL, capabilities, Resend).
4. **No reprocesar los 5 stickers PNG** de `public/stickers/v1/roles/`.
5. **Preservar íntegramente el diseño aprobado en localhost** (sticker 36px/32px, +40% hover/touch, sin tooltip, Sobre mí editorial serif, Preferencias, Etiquetas, modal compacto desplegable, 5 botones «Disponible próximamente» en perfil ajeno).
6. Después del cherry-pick sobre el candidato canónico:
   - Ejecutar `npx vitest run src/test/role-stickers-profile.test.tsx src/test/profile-enrichment-visual.test.tsx`.
   - Ejecutar `npx tsgo --noEmit` y `git diff --check`.
   - Levantar localhost para verificación visual antes de cualquier Preview.
7. **Esperar aprobación explícita de Daniel** antes de crear Preview, hacer push o desplegar.

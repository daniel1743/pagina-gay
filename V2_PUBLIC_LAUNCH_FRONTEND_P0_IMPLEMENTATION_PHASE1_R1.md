# `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` |
| `MODE` | `FRONTEND_IMPLEMENTATION / P0_ONLY / NO_BACKEND_MUTATION / NO_DEPLOY` |
| `BASE` | `v2-integration/approved` · repo `integrar-cambios` en `f2d9d7d1` |
| `DATE` | 2026-10-28 |
| `SOURCES` | `V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_R1.md` · `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1.md` |
| `VERDICT` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_PHASE1_READY` |

Reglas cerradas respetadas: `ESENCIAS = HIDE_UNTIL_READY`, `OPIN = HIDE_UNTIL_READY`, `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`, `POST_LOGIN_DESTINATION = /ahora` (sin cambios). No se tocó `src/review/shims/assistant.ts`. No se redactó ningún texto legal.

---

# 1 · `TASKS_IMPLEMENTED`

Doce de doce tareas `T-A-*`. Ninguna tarea `T-B-*` se ejecutó.

| TASK | Estado | Qué cambió | Archivos |
|---|---|---|---|
| `T-A-01` | `DONE` | Nav a Ahora · Chat · Personas · Perfil. `MessageSquareQuoteIcon` y `SparklesIcon` fuera del import; rejilla móvil `grid-cols-6` → `grid-cols-4`. OPIN y Esencias no aparecen en ninguna entrada. | `src/components/v2/layout/AppShell.tsx` |
| `T-A-02` | `DONE` | Meta de portada sin OPIN ni «intereses afines». Meta de `/entrar` ya no anuncia OPIN. | `src/v2/public-routes.json`, `src/routes/entrar.tsx` |
| `T-A-03` | `DONE` | H1 intacto (CP-LAND-01). Subtítulo CP-LAND-02 + nota 18+. Tres promesas CP-LAND-05/06/07. Nota CP-LAND-08 con salida a alta. CTA secundaria «Entrar» (CP-LAND-04) y «Crear cuenta es gratis». Atajos reducidos a Chat · Salas en vivo · Personas. | `src/routes/index.tsx` |
| `T-A-04` | `DONE` | CP-V1-02 bajo el botón de entrar (siempre visible) y CP-V1-03 encima de los campos del alta. | `src/components/v2/AuthForms.tsx` |
| `T-A-05` | `DONE` | Login sin validación de longitud (sólo contraseña vacía). Fallo de credenciales con CP-LOG-04, sin distinguir si el correo existe. | `src/components/v2/AuthForms.tsx` |
| `T-A-06` | `DONE` | `ResourceView` reescrito: `BACKEND_NOT_READY` → CP-NS-07; `UNSUPPORTED` → CP-NS-08; `AUTH_*` → CP-NS-01; `SESSION_CHANGED` → CP-LOG-07; `ONBOARDING_REQUIRED` con salida a `/incorporacion`. Salida real primero, `Reintentar` sólo si `retryable`. `CapabilityGate` fallback usa CP-NS-07. | `src/components/v2/ResourceView.tsx`, `src/v2/capability.ts`, `src/components/v2/ui/Button.tsx` (href), `src/components/v2/ui/StatePanel.tsx` (href) |
| `T-A-07` | `DONE` | Gate fail-closed con cuatro vistas: CP-NS-01 (sin cuenta, «Crear cuenta» + «Ya tengo cuenta»), CP-NS-03 (sin foto, «Subir mi foto» + «Volver al inicio»), incorporación pendiente y servicio no disponible (CP-NS-08). Ninguna salida es un botón deshabilitado. | `src/components/v2/EligibilityGate.tsx` |
| `T-A-08` | `PARTIAL_UI_DONE` | Checklist de 4 pasos: correo · Tu edad · Las normas de la comunidad · Tu foto. Casilla literal «Confirmo que tengo 18 años o más.» (CP-INC-03). Bloque propio de normas (CP-INC-04) con enlace a `/legal/normas`, casilla «He leído y acepto las normas de la comunidad.» y aviso CP-NS-06. Sin `{policyVersion}` ni `{ageRuleVersion}` en el copy visible (siguen viajando en el payload). El paso de normas no se marca nunca: depende del recibo (`T-B-07`). | `src/routes/incorporacion/index.tsx` |
| `T-A-09` | `DONE` | CP-FOT-01 en el subtítulo y CP-FOT-02…05 en bloque antes del selector. Se mantiene la marca «Otros la ven desenfocada» de `/perfil`. | `src/routes/incorporacion/foto.tsx`, `src/components/v2/PhotoPipeline.tsx` |
| `T-A-10` | `DONE` (verificación acotada) | Subtítulo CP-REG-01, ayudas CP-REG-02/03/04 antes de escribir, errores CP-REG-06/07/08/09 con sujeto, botón «Creando tu cuenta…» (CP-REG-11), error CP-REG-12 con «Reintentar», y los dos ramos de éxito: CP-REG-13 y CP-REG-14 con salida a `/entrar`. La respuesta observable de `auth.signUp` no se puede verificar sin backend (ver §7). | `src/components/v2/AuthForms.tsx` |
| `T-A-11` | `DONE` | Límites en MB y píxeles (CP-FOT-15). Cuatro fallos de archivo con texto propio: CP-FOT-12 (tipo/tamaño), CP-FOT-13 (dimensiones mínimas), CP-FOT-14 (ilegible) y un cuarto estado técnico inevitable para exceso de píxeles. «Operación retirada» eliminado; cancelar pide confirmación CP-FOT-16 («¿Descartar esta foto?» / «No se guardará nada.»). Estados CP-FOT-06…11, incluido «Continuar» → `/incorporacion`. | `src/components/v2/PhotoPipeline.tsx` |
| `T-A-12` | `DONE` | Componente `HiddenSurface`. Las ocho rutas de OPIN, Esencias y Soporte responden con CP-HID-01/02/03 y dos salidas reales. Soporte no tiene formulario, campo ni botón de envío. Nav sin cambios (y sin entradas nuevas). | `src/components/v2/HiddenSurface.tsx`, `src/routes/_app/opin/{index,new,$opinId}.tsx`, `src/routes/_app/esencias/{index,$essenceId}.tsx`, `src/routes/_app/soporte/{index,nuevo,$ticketId}.tsx` |

Además, `src/components/v2/layout/AuthLayout.tsx`: valores «Salas en vivo» · «Personas» («Aquí se conversa con personas, no con perfiles inventados.») · «Tu privacidad»; subtítulo CP-LAND-02. `src/routes/_app/ahora.tsx`: fuera la franja de Esencias, la tarjeta OPIN y el panel de presencia (gateado además por `useCapability('presence.join')`).

---

# 2 · `FINDINGS_CLOSED`

| F | Estado | Cómo |
|---|---|---|
| `F-01` cuenta V1 | `CLOSED` | CP-LAND-08 en portada, CP-V1-02 en `/entrar`, CP-V1-03 en `/crear-cuenta` |
| `F-02` contraseña V1 | `CLOSED` | CP-LOG-04 + login sin regla de longitud |
| `F-03` foto sin motivo ni privacidad | `CLOSED` | CP-FOT-02/03/04/05 antes del selector |
| `F-07` normas no aceptables | `UI_CLOSED` / recibo abierto | CP-INC-04 con casilla y enlace; el recibo persistido es `T-B-07` |
| `F-08` foto sin mensaje de éxito | `CLOSED` | CP-FOT-10 con «Continuar» → `/incorporacion` |
| `F-09` foto sin refresco ni salida | `CLOSED` | CP-FOT-09 con «Actualizar» y «Cancelar» |
| `F-10` fallo de foto sin acción | `CLOSED` | CP-FOT-11 con primaria siempre presente |
| `F-11` nav/landing/asistente/Ahora/auth anuncian OPIN y Esencias | `CLOSED` | Cinco superficies corregidas; sólo review shim intacto por instrucción |
| `F-13` no elegibilidad sin acción útil | `CLOSED` | CP-NS-01 / CP-NS-03 / CP-NS-08 |
| `F-17` límites en bytes crudos | `CLOSED` | CP-FOT-15 |
| `F-04`, `F-05`, `F-06`, `F-12`, `F-14` | `OPEN` | Todas dependen de backend (`T-B-*`) |

---

# 3 · `COPY_IDS_IMPLEMENTED`

`CP-LAND-01` `CP-LAND-02` `CP-LAND-03` `CP-LAND-04` `CP-LAND-05` `CP-LAND-06` `CP-LAND-07` `CP-LAND-08` ·
`CP-V1-02` `CP-V1-03` ·
`CP-REG-01` `CP-REG-02` `CP-REG-03` `CP-REG-04` `CP-REG-05` `CP-REG-06` `CP-REG-07` `CP-REG-08` `CP-REG-09` `CP-REG-10` `CP-REG-11` `CP-REG-12` `CP-REG-13` `CP-REG-14` ·
`CP-LOG-01` `CP-LOG-03` `CP-LOG-04` `CP-LOG-06` `CP-LOG-07` ·
`CP-FOT-01` `CP-FOT-02` `CP-FOT-03` `CP-FOT-04` `CP-FOT-05` `CP-FOT-06` `CP-FOT-07` `CP-FOT-08` `CP-FOT-09` `CP-FOT-10` `CP-FOT-11` `CP-FOT-12` `CP-FOT-13` `CP-FOT-14` `CP-FOT-15` `CP-FOT-16` ·
`CP-INC-03` `CP-INC-04` `CP-INC-05` `CP-INC-06` `CP-NS-01` `CP-NS-03` `CP-NS-04` `CP-NS-05` `CP-NS-06` `CP-NS-07` `CP-NS-08` ·
`CP-HID-01` `CP-HID-02` `CP-HID-03`

**Total: 61 literales.** No implementados y por qué:

- `CP-V1-01`: la portada usa la versión corta CP-LAND-08, que el pack declara suficiente para `/`.
- `CP-LOG-05`: duplicado deliberado de CP-V1-02; el pack prohíbe mostrar ambos a la vez. Queda CP-V1-02.
- `CP-INC-01`: implementado con una corrección de una palabra (ver §4).
- `CP-INC-02`, `CP-INC-07`, `CP-INC-08`: requieren reenvío de correo, estado «todo completo» y CTA final; dependen de `T-B-01`/`T-B-03`.
- `CP-NS-02`: necesita `{email}`, que es dato de backend.

---

# 4 · Desviaciones declaradas (ninguna silenciosa)

1. **`CP-INC-01`: «Tres pasos» → «Cuatro pasos».** El pack numera cuatro pasos (§7: correo, edad, normas, foto) y a la vez conserva «Tres pasos» de la superficie anterior. Con la casilla de normas (CP-INC-04) el número tres es falso. Se corrigió la palabra en `/incorporacion` y en el gate. Es la única desviación de literal; se reporta para que el owner decida si prefiere otra fórmula.
2. **Cuarto estado de archivo inválido (exceso de píxeles).** El pack define tres fallos (CP-FOT-12/13/14); `rules.maxPixels` produce un cuarto caso que no puede compartir el texto de «muy pequeña» sin mentir. Se usa «La imagen es muy grande.» / «Prueba con otra imagen.» como error técnico inevitable.
3. **`Button` y `StatePanel` aceptan `href`.** Necesario para que una salida sea navegación real sin duplicar tokens visuales ni exigir contexto de router en componentes que los tests montan sin router.

---

# 5 · `TESTS_PASS`

```
tsgo --noEmit                                  → sin errores
vitest run                                     → 49 archivos · 572 tests · 572 passed
```

8 archivos de test actualizados porque fijaban copy retirado (`assistant-g1`, `assistant-g2`, `revision6`, `resource-state-integrity`, `presentation-flows`, `local-visual-qa`, `essences`, `support-tickets`) y 1 nuevo: `src/test/hidden-surfaces.test.tsx` (11 tests) que verifica, ruta por ruta, que las ocho superficies ocultas muestran CP-HID, no dejan `form`/`input`/`textarea`, ofrecen sus dos salidas reales y que la nav, el landing y el asistente no anuncian OPIN ni Esencias.

`resource-state-integrity` se reescribió al contrato actual: el único panel que depende de `ahora.getSummary` es «Salas con conversación»; ahora se afirma además que «Disponibles ahora» y «OPIN para ti» **no** se renderizan, para que un cambio futuro que las reintroduzca falle.

---

# 6 · `BUILD_PASS`

```
node scripts/prepare-public-sitemap.mjs && vite build   → exit 0
sitemap.xml                                              → 0 <url> (fail-closed)
robots.txt                                              → cabecera fail-closed
```

Árbol dejado **fail-closed** después de todas las verificaciones (es el estado en que se entrega).

---

# 7 · `SEO_REGRESSION_PASS`

```
VITE_PUBLIC_INDEXABLE=true vite build
VITE_PUBLIC_INDEXABLE=true node scripts/verify-release-indexability.mjs
→ ✓ RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs
```

Ejecutado sobre el artefacto servido por el propio worker, después del último cambio de copy. Sin rutas nuevas ni retiradas: las 15 rutas públicas y las 46 reglas legacy siguen intactas. Los tests de SEO del suite pasan. Después de la guarda se reconstruyó fail-closed y se verificó `noindex, nofollow` y el sitemap vacío en el worker servido.

---

# 8 · Smoke local (worker servido sobre `.output` con `env.ASSETS`)

| Superficie | HTTP | Comprobación de copy |
|---|---|---|
| `/` | 200 | H1, subtítulo, 3 promesas, CP-LAND-08, «Sólo para mayores de 18 años.» · **0** apariciones de OPIN / Esencias / «intereses afines» / «Iniciar sesión» |
| `/entrar` | 200 | CP-V1-02 visible; meta description sin OPIN; fallo de credenciales con CP-LOG-04 |
| `/crear-cuenta` | 200 | CP-V1-03 y CP-REG-01 |
| `/incorporacion`, `/incorporacion/foto` | 200 | Gate y superficie de foto responden |
| `/ahora`, `/opin*`, `/esencias*`, `/soporte*`, `/personas`, `/chat/salas` | 200 | Sin error de ruta; sin «Disponibles ahora» |
| Salidas usadas por los estados honestos: `/`, `/entrar`, `/crear-cuenta`, `/personas`, `/chat/salas`, `/normas-comunidad`, `/legal/seguridad` | 200 | Ninguna salida muerta |

`/legal/seguridad` y `/normas-comunidad` existen y responden; el documento de normas sigue siendo el placeholder legal (§9).

---

# 9 · `BACKEND_DEPENDENT_TASKS_LEFT`

Ninguna tarea `T-B-*` se tocó. Todas siguen apagadas.

| TASK | Por qué queda |
|---|---|
| `T-B-01` | Confirmación de correo: dirección, reenvío, vencimiento y salida (CP-CON-02/03/04/05/06/07/08) necesitan `auth.resendConfirmation` y el estado del enlace |
| `T-B-02` | Refresco acotado de la foto, salida en fallo y cierre con navegación necesitan `photo.getOperation` certificado; hoy hay «Actualizar» manual, sin sondeo |
| `T-B-03` | `POST_LOGIN_DESTINATION = /ahora` se mantiene por instrucción; `/ahora` depende de `ahora.getSummary` sin certificar |
| `T-B-04` | Bloqueo con confirmación antes y después: falta la operación de bloqueo |
| `T-B-05` | Reporte con motivo obligatorio y recibo: falta `report.*` |
| `T-B-06` | Logout habilitado y limpieza en los dos caminos: `auth.signOut` no está certificado |
| `T-B-07` | Recibo de edad y normas: sin él, el paso de normas nunca se marca (declarado en la UI y comentado en el código) |
| `T-B-08` | Chats y solicitudes privadas: capacidades sin certificar |
| `CP-INC-07`, `CP-INC-08` | «Ya está todo listo» y «Entrar a Chactivo» dependen de que `onboarding.complete` y el destino estén certificados |
| `T-A-10` (declaración) | La UI del alta está cerrada en los dos ramos, pero la respuesta observable de `auth.signUp` no se puede verificar sin backend: la tarea se entrega *implementada y no certificada* |

---

# 10 · `LEGAL_BLOCKERS_LEFT`

Siguen abiertos y **no** se redactaron:

- `Términos`, `Privacidad` y `Normas` son placeholders. El enlace «Leer las normas» (CP-INC-04) abre el placeholder: el copy es correcto, el documento no existe.
- Consecuencia directa: la casilla «He leído y acepto las normas de la comunidad.» no puede producir recibo hasta que exista el documento y `T-B-07`. La UI lo dice sin fingir lo contrario (el paso nunca se marca).
- La casilla de `/crear-cuenta` (CP-REG-05) enlaza a términos y privacidad; los dos documentos siguen vacíos.
- `T-C-02` (Centro de seguridad) no se ejecutó: la salida de CP-HID-03 apunta a `/legal/seguridad`, que hoy es la página de contenido preservado, no un centro auditado.

---

# 11 · Hallazgos reportados, no corregidos

1. **Mensajes del contrato con palabras prohibidas.** `src/contracts/runtime.ts` define `SERVICE_ERROR: 'No se pudo completar la operación.'` y `SESSION_CHANGED: 'La sesión cambió.'`. `ResourceView` deja de mostrar el de sesión (usa CP-LOG-07), pero el de `SERVICE_ERROR` sigue siendo el texto por defecto de un error técnico. Cambiarlo es semántica del contrato: **ingeniería**.
2. **Contenido V1 preservado con OPIN.** `src/v2/preserved-content.ts` (páginas públicas de Chile, regionales y FAQ, `D-LAUNCH-05`) menciona OPIN y enlaza a `/opin`. No está en las cinco superficies de F-11 y reescribirlo sería redactar copy nuevo; hoy el enlace lleva a CP-HID-01. Decisión del owner: dejarlo, sustituirlo o retirar esas menciones.
3. **`CP-NS-02` sin correo.** `/incorporacion` dice «Confirma tu correo para continuar.» sin `{email}` ni reenvío; es `T-B-01`.

---

# 12 · Lo que este gate NO hizo

Sin deploy. Sin Production. Sin Supabase. Sin Vercel. Sin mutación de backend. Sin switch público ni de dominio. Sin cambios en `POST_LOGIN_DESTINATION`, en el contrato (`src/contracts/`) ni en el review shim del asistente. Sin redactar legales.

---

**Veredicto: `V2_PUBLIC_LAUNCH_FRONTEND_P0_PHASE1_READY`**

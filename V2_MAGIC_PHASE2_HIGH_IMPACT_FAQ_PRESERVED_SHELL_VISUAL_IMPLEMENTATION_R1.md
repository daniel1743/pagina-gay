# V2_MAGIC_PHASE2_HIGH_IMPACT_FAQ_PRESERVED_SHELL_VISUAL_IMPLEMENTATION_R1

## Superficie

`FAQ_PRESERVED_SHELL`

Archivo modificado:

`v2-integration/approved/src/components/v2/PreservedPage.tsx`

El cambio se activa únicamente para `content.path === '/faq'`; las demás páginas preservadas mantienen su composición funcional y de contenido.

## Inventario antes / target / acción

| Elemento | Current | Magic/V2 target | Owner-visible delta | Acción |
|---|---|---|---|---|
| Header | shell claro genérico; navegación FAQ/Normas oculta en móvil | header público V2 con chrome, logo responsive y acciones compactas | Alta | Header FAQ específico con `Logo` light, estados active/focus y layout móvil |
| Mobile layout | login completo y CTAs con poco contexto móvil | navegación compacta, CTA visible, sin overflow | Alta | `Entrar` compacto en móvil, FAQ active, breakpoints y focus |
| Content width | `max-w-5xl` compartido | ancho público amplio con contenido FAQ legible | Media | FAQ `max-w-6xl`, hero `max-w-4xl`, FAQ `max-w-4xl` |
| Hierarchy | hero 32/44 y FAQ plana | display 36/48, intro 17/19 y contador de respuestas | Alta | Escalas y ritmo FAQ específicos |
| CTA | incluye “Ver preguntas frecuentes” dentro de la propia FAQ | CTAs de conversión y continuidad sin autorreferencia | Alta | En `/faq`, reemplazo por `Ver normas`; rutas reales intactas |
| FAQ navigation | tarjetas aisladas con superficies repetidas | panel agrupado con filas/accordion y divisores | Alta | Surface única, `divide-y` visual vía filas y shadow-e1 |
| Spacing | hero/secciones genéricos | padding hero mayor y ritmo estable en desktop/mobile | Media | p-6/p-10/p-12 y gaps responsivos |
| Typography | body y preguntas correctas pero menos editoriales | tracking/leading V2, heading display y secundarios | Media | jerarquía local sin tocar primitives |
| Focus/hover | focus incompleto en header | focus-visible brand y hover de navegación/acciones | Media | estados locales accesibles |
| Truthfulness | contenido FAQ honesto | mismo contenido, sin soporte humano ni recuperación inventada | Alta | no se cambió copy contractual ni backend |

## Cambios aplicados

- Header FAQ en `bg-chrome` con logo oficial light, tagline responsive y navegación compacta (`Entrar` en móvil, `Crear cuenta`, FAQ activa).
- Skip link accesible hacia la sección de preguntas.
- Hero FAQ con mayor jerarquía, ancho contextual y tres salidas reales: crear cuenta, iniciar sesión y normas.
- Eliminación del CTA autorreferente `Ver preguntas frecuentes` cuando la ruta actual ya es `/faq`.
- Panel FAQ agrupado en una única superficie con borde, radio, sombra y filas divisorias; las respuestas siguen siendo `<details>` nativos.
- Contador derivado de `content.faqs.items.length` (`10 respuestas`), sin dato remoto ni promesa adicional.
- Focus-visible/hover en enlaces y acciones; acciones apiladas a ancho completo en móviles estrechos.

No se añadió formulario de soporte, contacto humano, recuperación de contraseña ni operación backend. No se modificó `preserved-content.ts`; todos los textos FAQ siguen siendo los existentes.

## Resultado

```text
SURFACE = FAQ_PRESERVED_SHELL
OWNER_VISIBLE_DELTA = HIGH
TARGETED_VISUAL_DELTAS = 10
CLOSED = 10
REMAINING = 0

MOBILE_HEADER_FIXED = YES
CONTENT_HIERARCHY_FIXED = YES
CTA_TRUTHFULNESS_FIXED = YES
RESPONSIVE_FIXED = YES

CODE_CHANGED = YES
APPROVED_CHANGED = YES
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

TYPECHECK = PASS
```

## Frozen / alcance

```text
FROZEN_ELEMENTS_PRESERVED = 11/11
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
```

Preservados: SSR error fallback, Perfil, Settings, C2, Solicitudes, Privados, Salas, AppShell, backend, contracts, Supabase y SQL.

## Veredicto

`V2_MAGIC_PHASE2_HIGH_IMPACT_FAQ_PRESERVED_SHELL_VISUAL_IMPLEMENTATION_READY`

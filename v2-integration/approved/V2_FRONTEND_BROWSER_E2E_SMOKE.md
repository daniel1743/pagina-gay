# V2 · Browser E2E smoke (Gate 8)

Gate 8 · 2026-10-27 · workspace `v2-integration/approved` · servidor `vite dev` en `127.0.0.1:5173` con `VITE_LOCAL_VISUAL_QA=true`

Script reproducible (sin dependencias nuevas: Chrome instalado + CDP por el `WebSocket` global de Node):

```
node evidence/gate8-e2e-smoke/e2e-smoke.mjs
```

Salida: `evidence/gate8-e2e-smoke/results.json` + **14 capturas PNG** a 390 × 844.
No se ejecutó ninguna mutación: los únicos clics son «Entrar en modo revisión visual» y «Salir».

## Resultado

**`verdict: PASS` · `failures: 0` · 13 pasos · 0 pageerrors · 0 errores de consola · 0 promesas rechazadas.**

| Paso | Superficie | `h1` visible | Desbordamiento a 390 px | Marcador QA |
|---|---|---|---|---|
| landing | `/` | «Conecta, conversa y comparte.» | no | — |
| entrar | `/entrar` | «Entrar» | no | — |
| **activación** | clic real en «Entrar en modo revisión visual» | — | — | marcador `active`, nav a `/ahora` |
| ahora | `/ahora` | «Hola, Usuario QA» | no | sí |
| opin | `/opin` | «OPIN» | no | sí |
| esencias | `/esencias` | «Esencias» | no | sí |
| personas | `/personas` | «Personas» | no | sí |
| chat-salas | `/chat/salas` | «Chat» | no | sí |
| chat-privados | `/chat/privados` | «Chat» | no | sí |
| chat-solicitudes | `/chat/solicitudes` | «Chat» | no | sí |
| perfil | `/perfil` | «Usuario QA» | no | sí |
| ajustes | `/ajustes/privacidad` | «Ajustes» | no | sí |
| **cierre** | «Salir» → `/entrar`, marcador borrado, sin datos ficticios | «Entrar» | no | no |
| fail-closed | `/ahora` sin sesión QA | «Muy pronto disponible» (y sin «Usuario QA» en el DOM) | no | no |

Controles esenciales comprobados por superficie (presencia de texto o de control enfocable): «Iniciar sesión»/«Crear cuenta», «Correo»/«Contraseña», «Continuar donde ibas»/«Ver chat», «Crear OPIN», «Crear Esencia», «En línea»/«Interés mutuo», «Salas»/«Privados»/«Solicitudes», «Recibidas», «Editar perfil», «Privacidad»/«Notificaciones»/«Apariencia».

## Qué comprueba cada paso

- **Navegación**: la ruta pedida es la ruta final (`location.pathname`) y hay `<main>`.
- **Errores**: `Runtime.exceptionThrown`, errores de consola (`Log.entryAdded` + `console.error`), y — desde dentro de la página — `error` y `unhandledrejection` instalados con `Page.addScriptToEvaluateOnNewDocument` antes de la primera navegación.
- **Desbordamiento horizontal**: `document.documentElement.scrollWidth > innerWidth + 1` a 390 px.
- **Encabezado principal**: existe un `h1` **visible** (`getClientRects().length > 0`, no solo en el DOM).
- **Controles esenciales**: texto de página o nombre accesible del control.
- **Sesión QA**: marcador `QA VISUAL LOCAL` visible en todas las superficies autenticadas y ausente fuera de ellas.

## Red

Hosts contactados en todo el recorrido: `127.0.0.1`, `fonts.googleapis.com`, `fonts.gstatic.com` (tipografía). **Ningún intento de contacto con Supabase** ni con otro backend (`results.json → networkHosts`).

## Hallazgo de método (importante para futuros scripts)

La app es SSR y **hidrata después**. Un clic despachado antes de que React hidrate no llega a ningún handler: el botón existe en el DOM, `click()` devuelve `true`, y no pasa nada (`sessionStorage` intacto, sin navegación, sin ningún error en consola). Por eso el script espera una señal de hidratación real:

```js
Array.from(document.querySelectorAll('button'))
  .some((n) => Object.getOwnPropertyNames(n).some((k) => k.startsWith('__reactFiber')))
```

`Object.getOwnPropertyNames` es necesario: React 19 instala esas claves como no enumerables, así que `Object.keys` devuelve `[]` incluso en nodos hidratados. Con `Object.keys` la sonda concluye erróneamente «no hay React».

## Límites de este gate

- No hay `axe-core` ni contraste automático: la auditoría visual de accesibilidad sigue siendo manual (Gate 5) y este smoke sólo verifica estructura y errores.
- No se prueba la instalación real de la PWA (eso es Gate 7: manifest + `getAppManifest`).
- No hay backend: el estado autenticado proviene de LOCAL VISUAL QA (lecturas ficticias), y el cierre verifica que se vuelve al estado fail-closed.
- No cubre escritorio: viewport único 390 × 844. Las medidas de 320/640/1280 están en `V2_FRONTEND_EVIDENCE_REFRESH.md`.

**Veredicto: `V2_FRONTEND_BROWSER_E2E_SMOKE_PASS`.**

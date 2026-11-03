# V2 · Override de entorno de runtime para QA — diseño

**Archivo:** `V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md`
**Gate:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1`
**Clase:** `DESIGN_ONLY` · no implementado · **no** cambia Production
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production mutation. NO deploy.**
> Este documento no modifica ni un byte de `src/`. Describe el mecanismo y sus
> criterios de aceptación para que ingeniería lo implemente.

---

## §1 · Estado actual, medido

```
src/contracts/runtime.ts:107
  export const EXPECTED_SUPABASE_URL = 'https://uvggszuvxdrdbaaedqyr.supabase.co';

src/contracts/runtime.ts:109-119
  validatePublicEnvironment(url, anonKey)
    if (url !== EXPECTED_SUPABASE_URL || !anonKey || anonKey.includes('REPLACE_'))
      return failure('INVALID_INPUT');
    ...
    if (payload.role !== 'anon' || payload.ref !== 'uvggszuvxdrdbaaedqyr')
      return failure('INVALID_INPUT');
```

```
src/contracts/environment-manifest.json
  "projectRef": "uvggszuvxdrdbaaedqyr"
  "runtimeAdapter": "unavailable"
  "autoConnect": false
  "privilegedKeysAllowedInClient": false
  "firebaseVariables": []
```

Consecuencias reales de este estado:

1. **El cliente no puede apuntar a QA.** El ref está escrito dos veces, y ambas
   comparaciones son literales. No es una limitación de configuración: es una
   imposibilidad de código.
2. **Y hoy tampoco apunta a Production**, porque `createUnavailablePorts()`
   devuelve `BACKEND_NOT_READY` y `autoConnect` es `false`. La cerradura existe
   pero no hay puerta que cerrar todavía.
3. **La guarda de rol ya está bien puesta**: `payload.role !== 'anon'` rechaza un
   JWT de `service_role`, y `parts.length !== 3` rechaza las claves nuevas
   `sb_secret_…` (no son JWT). Ese comportamiento **no se toca**.

Ese punto 3 es la razón de que este diseño pueda ser pequeño: la defensa más
importante ya existe. Lo que falta es permitir **elegir** un proyecto sin abrir
la puerta a uno cualquiera.

---

## §2 · El riesgo que el diseño debe evitar

El riesgo no es «que QA no funcione». Es el contrario:

> Un build de Production que apunta a QA, con datos reales de nadie y con
> personas reales usándolo creyendo que es la app.

Tres formas de llegar ahí, y las tres hay que cerrarlas:

| # | Vía | Ejemplo |
|---|---|---|
| R1 | variable de entorno puesta a mano en el build de Production | `VITE_RUNTIME_ENV=qa bun run build` en el CI equivocado |
| R2 | ref filtrado en el código | alguien «arregla» QA cambiando la constante |
| R3 | clave con privilegios que llega al navegador | `VITE_SUPABASE_SERVICE_ROLE_KEY` en el panel de Vercel |

Un diseño que sólo atienda R1 no sirve. R2 y R3 tienen que ser imposibles **por
estructura**, no por disciplina.

---

## §3 · El mecanismo propuesto

### 3.1 · Dos capas, y cada una cierra una vía distinta

```
capa 1 · BUILD-TIME         capa 2 · RUNTIME
sella qué entornos pueden   elige uno de los refs
entrar en un bundle         EN LA allowlist de ese entorno
        │                            │
        └── cierra R1 y R3           └── cierra R2
```

Ninguna capa sola basta: la de build no protege si alguien sirve un bundle
antiguo, y la de runtime no protege si el bundle de Production ya nació con el
ref de QA dentro.

### 3.2 · Capa 1 — sellado en build

`vite.config` (o un plugin `apply: 'build'`, igual que el harness de
`/__review` usa `apply: 'serve'`) comprueba, **antes de emitir un byte**:

```
Entrada:  VITE_RUNTIME_ENV  (ausente | 'local' | 'qa' | 'production')
Modo:     vite --mode <mode>

Regla 1  VITE_RUNTIME_ENV ausente            → se trata como 'production'.
Regla 2  VITE_RUNTIME_ENV no reconocido      → BUILD FALLA.
         (fail-closed: no se cae a production en silencio, porque un typo
          'qa ' o 'QA' acabaría construyendo algo que nadie pidió)
Regla 3  mode === 'production' y env !== 'production'  → BUILD FALLA.
Regla 4  mode !== 'production' y env === 'production'  → permitido
         (un preview local del bundle de Production es legítimo)
Regla 5  cualquier VITE_* cuyo nombre case
         /(SERVICE_ROLE|SECRET|PRIVATE_KEY|PASSWORD|TOKEN)/ → BUILD FALLA
Regla 6  el bundle emitido no contiene la cadena 'service_role'   → si la
         contiene, BUILD FALLA (comprobación posterior al emit)
```

La regla 3 es la que cierra R1 de verdad: no depende de que el CI llame al
script correcto, porque la comprobación vive **dentro** de `vite build`. Un build
de Production con `env=qa` no produce artefacto; no hay nada que desplegar.

La regla 6 es la que cierra R3 sin confiar en nombres de variable: aunque alguien
renombre la clave, el artefacto no sale si el literal aparece.

### 3.3 · Capa 2 — allowlist en runtime

`environment-manifest.json` pasa de un `projectRef` único a un mapa:

```jsonc
{
  "defaultEnvironment": "production",
  "environments": {
    "production": {
      "projectRef": "uvggszuvxdrdbaaedqyr",
      "supabaseUrl": "https://uvggszuvxdrdbaaedqyr.supabase.co",
      "keySource": "VITE_SUPABASE_ANON_KEY"
    },
    "qa": {
      "projectRef": "lbabocnkvdxjuddbaarn",
      "supabaseUrl": "https://lbabocnkvdxjuddbaarn.supabase.co",
      "keySource": "VITE_SUPABASE_ANON_KEY",
      "allowedInProductionBuild": false
    },
    "local": {
      "projectRef": null,
      "supabaseUrl": "http://127.0.0.1:54321",
      "keySource": "VITE_SUPABASE_ANON_KEY",
      "allowedInProductionBuild": false
    }
  },
  "allowlistEnforced": true,
  "privilegedKeysAllowedInClient": false
}
```

`validatePublicEnvironment` deja de comparar contra **una** constante y pasa a
comparar contra **la entrada seleccionada**:

```ts
// pseudocódigo del contrato, misma forma de retorno que hoy
selected = manifest.environments[runtimeEnv]        // runtimeEnv viene del build
if (!selected)                       → INVALID_INPUT   // entorno desconocido
if (url !== selected.supabaseUrl)    → INVALID_INPUT   // R2 cerrado
if (payload.ref !== selected.projectRef) → INVALID_INPUT
if (payload.role !== 'anon')         → INVALID_INPUT   // ya existe, no se toca
```

El `runtimeEnv` **no se lee del entorno en runtime**: se incrusta en el bundle en
la capa 1 y se compara con lo que el manifest permite. Así, cambiar el manifest
en el servidor no puede redirigir un bundle ya construido a otro proyecto, y
editar la variable en el navegador no puede hacer nada porque no se lee.

### 3.4 · Registro en logs: entorno sí, secretos no

Una sola línea, al arrancar el adaptador:

```
[runtime] env=qa projectRef=lbabocnkvdxjuddbaarn role=anon adapter=connected
```

- `projectRef` es público por naturaleza: viaja en la URL.
- **Nunca** la clave, ni completa ni troceada, ni su hash (un hash de una clave
  de 200 caracteres no aporta diagnóstico y sí fija el secreto en los logs de
  Vercel).
- En build, la capa 1 imprime `[runtime] build env=production mode=production`
  para que el log del despliegue sea la prueba de qué se desplegó.

---

## §4 · Tabla de aceptación

Cada fila es una prueba que debe existir antes de que el mecanismo se considere
implementado. Son las que el gate de QA ejecutará.

| # | Escenario | Resultado exigido |
|---|---|---|
| E1 | `bun run build` sin variables | construye · env=production · ref = `uvggsz…` |
| E2 | `bun run build` con `VITE_RUNTIME_ENV=qa` | **build falla**, mensaje que nombra la regla 3 |
| E3 | `bun run build` con `VITE_RUNTIME_ENV=Qa` | **build falla**, entorno no reconocido |
| E4 | `bun run build:dev` con `VITE_RUNTIME_ENV=qa` | construye · env=qa · ref = `lbabo…` |
| E5 | bundle de E4 desplegado con manifest de Production | adaptador **no conecta**; `INVALID_INPUT` |
| E6 | URL de QA con clave de Production | `INVALID_INPUT` (el `ref` del JWT no coincide) |
| E7 | URL de Production con clave de QA | `INVALID_INPUT` (el `ref` del JWT no coincide) |
| E8 | clave con `role: service_role` | `INVALID_INPUT` (comportamiento actual, verificado en `contracts.test.ts:18`) |
| E9 | `VITE_SUPABASE_SERVICE_ROLE_KEY` definida | **build falla** (regla 5) |
| E10 | string `service_role` en cualquier módulo importado | **build falla** (regla 6) |
| E11 | ref de QA editado en `runtime.ts` | un test falla: el ref sólo puede venir del manifest |
| E12 | log de arranque en QA | contiene `env=qa` y `projectRef`, **no** contiene la clave |

E11 es la prueba estructural de R2: el diseño sólo es válido si **no queda
ninguna** constante con un `ref` dentro de `runtime.ts`. Si queda una, el
mecanismo es cosmético.

---

## §5 · Lo que este diseño NO hace

- **No cambia Production.** Ni el ref, ni el manifest actual, ni el adaptador
  `unavailable`.
- **No conecta QA.** Deja el mecanismo listo; la conexión real la decide el gate
  que implemente auth, y exige §4 en verde primero.
- **No resuelve la sesión.** Un entorno bien elegido sin adaptador de sesión
  sigue sin poder autenticar (ver `V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md`).
- **No autoriza `sb_publishable_*`.** El manifest ya lo dice: exige revisión
  explícita del validador. Este diseño no la hace.

---

## §6 · Dependencias de aprobación

`AGENTS.md` de `approved/` dice, literal:

> Contracts in `src/contracts/` (models/ports/runtime) are the client design
> contract `2.0.0-design.2`; **do not change their semantics — engineering owns
> them.**

`validatePublicEnvironment` está en `src/contracts/runtime.ts`. Por tanto este
diseño **no puede implementarse por decisión de un agente**: requiere aprobación
de ingeniería y, si cambia la firma o el significado de retorno, una revisión
declarada del contrato `design.2`. La forma descrita mantiene firma y códigos de
error; lo único que cambia es la fuente del `ref` esperado.

---

## §7 · Veredicto

```
AUTH_ENV_QA_OVERRIDE_DESIGN = READY
```

Listo como diseño con criterios medibles. **No implementado. Production intacta.**

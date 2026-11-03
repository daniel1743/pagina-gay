# Contrato de configuración de backend — Chatactivo (CH-01)

**Estado:** vigente desde CH-01 A4 (2026-10-16)
**Alcance:** qué variables de entorno gobiernan realmente el backend Firebase/Supabase del frontend.
**Regla de oro:** si una variable no aparece en la tabla «Efectivas», **no controla nada**. No la uses para razonar sobre el runtime.

---

## 1. Variables EFECTIVAS (las únicas que gobiernan el backend)

| Variable | Valores válidos | Default si falta | Qué hace exactamente | Dónde se lee |
|---|---|---|---|---|
| `VITE_ENABLE_SUPABASE` | `"true"` \| `"false"` (cualquier otra cosa = deshabilitado) | deshabilitado | Habilita la **creación del cliente** de Supabase. No elige identidad | `src/config/supabase.js` |
| `VITE_AUTH_PROVIDER` | `firebase` \| `supabase` (case-insensitive, con `trim`) | `firebase` | **Único selector de identidad.** Decide si `isSupabaseAuthEnabled()` es `true` | `src/config/supabase.js` → `src/config/authProvider.js` |

### Cómo se combinan

```js
// src/config/supabase.js
supabaseEnabledByFlag         = VITE_ENABLE_SUPABASE === 'true'
supabaseAuthEnabledByProvider = VITE_AUTH_PROVIDER === 'supabase'   // normalizado
isSupabaseAuthEnabled()       = supabaseAuthEnabledByProvider && isSupabaseConfigured()
isSupabaseConfigured()        = supabaseEnabledByFlag && URL && ANON_KEY
```

- `isSupabaseAuthEnabled()` es el gate que usan **todos** los módulos duales del repo
  (200 ramas `if (isSupabaseAuthEnabled())`) y el que elige el provider en
  `src/contexts/AuthContext.jsx` (`SupabaseAuthProvider` vs `FirebaseAuthProvider`).
- **Nunca** se debe consultar la fuente de verdad con otra variable.

### Valor inválido

Un valor fuera del dominio (`supa`, `Supabase!`, `1`, etc.) **no** deja la app en blanco:
se registra un `console.error` explícito con el motivo y se usa `firebase`.

```js
// src/config/authProvider.js
describeAuthProvider('supa')  // { declared: true, invalid: true,
                              //   provider: 'firebase', reason: 'INVALID_AUTH_PROVIDER' }
```

Esto está cubierto por `tests/backend-configuration-contract.test.js`.

---

## 2. Estado actual vs. objetivo

| Entorno | `VITE_AUTH_PROVIDER` | Estado |
|---|---|---|
| Default del código (variable ausente) | *(ausente)* → `firebase` | **Actual.** El último build de producción presente en el repo (`dist/`, 08-oct-2026, commit `4634076a`) resolvió a `firebase` |
| Objetivo futuro (tras cutover verificado) | `supabase` | **No se cambia desde código ni desde el repo.** Requiere decisión del propietario y verificación en Vercel |
| QA local | `supabase` | Sólo por override de proceso (§4) |

> ⚠️ **Pendiente de verificación (A3 → A4):** el valor real de `VITE_AUTH_PROVIDER` en
> Vercel (Production / Preview / Development) **no pudo leerse** desde el entorno de
> trabajo (`NOT_ACCESSIBLE`). No se debe cambiar el default productivo de Firebase a
> Supabase hasta verificar ese valor y ejecutar el cutover como fase propia.

---

## 3. Variables DEPRECATED / SIN CONSUMIDORES

Estas variables **existen en archivos `.env` locales (no versionados)** pero **tienen 0
lectores en `src/`**. No controlan nada. Se listan para que ningún agente las confunda
con configuración real:

| Variable | Declarada en | Lectores en `src/` | Clasificación |
|---|---|---|---|
| `VITE_USE_SUPABASE_AUTH` | `.env` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_DATA_BACKEND` | `.env` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_USE_SUPABASE_CHAT` | `.env` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_USE_SUPABASE_OPIN` | `.env` | 0 (sólo aparece en un comentario explicativo) | `DECLARED_BUT_UNUSED` |
| `VITE_CHACTIVO_IDENTITY_SOURCE` | `.env.local`, `.env.qa.local` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_CHACTIVO_PUBLIC_CHAT_SOURCE` | `.env.qa.local` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_CHACTIVO_PUBLIC_CHAT_WRITE_SOURCE` | `.env.qa.local` | 0 | `DECLARED_BUT_UNUSED` |
| `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | `.env`, `.env.local`, `.env.qa.local` | 0 | `DECLARED_BUT_UNUSED` |

**Contrato de enforcement:** `tests/backend-configuration-contract.test.js` falla si
alguien introduce una lectura (`import.meta.env.X` / `env.X`) de cualquiera de estas
variables en `src/`. Si alguna debe volver a ser efectiva, hay que cambiarla a
«Efectivas» en este documento **y** adaptar el test, de forma explícita.

**No se eliminan de los `.env` locales en A4** porque esos archivos están fuera de git y
pueden contener secretos; el contrato vive en este documento y en el test.

---

## 4. Cómo ejecutar en modo Supabase sin tocar archivos compartidos

```powershell
# Override de proceso: Vite prioriza process.env para claves VITE_*
$env:VITE_AUTH_PROVIDER='supabase'
$env:VITE_ENABLE_SUPABASE='true'

npx vite build --outDir "$env:TEMP\ch01-a4-dist" --emptyOutDir

# o sólo los tests
npm test
```

- No se edita ningún `.env`.
- La salida se redirige fuera del repo para no tocar `dist/`.
- El plugin `vite-plugin-generate-version.js` reescribe `public/version.json` en cada
  build: después de un build local hay que **restaurar** su valor previo.

---

## 5. Prohibiciones explícitas (para agentes)

1. **No añadir nuevas variables de proveedor.** El dominio es de dos valores.
2. **No cambiar el default** `firebase` desde código mientras Vercel siga sin verificar.
3. **No leer `import.meta.env.VITE_AUTH_PROVIDER` fuera de `src/config/supabase.js`.**
4. **No usar `VITE_USE_SUPABASE_OPIN`** para encender OPIN: el interruptor real es
   `isSupabaseOpinEnabled()` en `src/config/supabase.js`, y hoy está fijado en `false`
   de forma deliberada (ver informe CH-01 A3 §7).
5. **No reutilizar las variables de la tabla §3** para lógica nueva: son ruido histórico.

---

## 6. Enforcement automatizado

| Test | Qué protege |
|---|---|
| `tests/backend-configuration-contract.test.js` | Dominio de valores de `VITE_AUTH_PROVIDER`, fallback seguro ante valor inválido, y **cero lecturas** de las 8 variables deprecated en `src/` |
| `tests/public-surface-contract.test.js` | Contratos de superficie pública, incluida la ausencia de Firestore en `src/services/reportService.js` |

---

## 7. Referencias

- `src/config/authProvider.js` — implementación pura del dominio de valores.
- `src/config/supabase.js` — gate de runtime (`isSupabaseAuthEnabled`).
- `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md` (A2) — mapa de dependencias.
- `CHACTIVO_CH01_A3_SUPABASE_RUNTIME_READINESS_REPORT.md` (A3) — certificación local y bloqueantes de A4.
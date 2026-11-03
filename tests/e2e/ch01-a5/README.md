# CH-01 A5 — Harness de certificación en navegador (Supabase runtime, Firebase bloqueado)

Harness **test-only**: no toca producto, no añade dependencias a `package.json` y no
escribe datos remotos. Usa un **fixture Supabase local** (Auth + REST/RPC + Storage +
Realtime) y un **navegador Chromium real**.

## 1. Requisitos locales (fuera del repo)

| Recurso | Ruta por defecto | Override |
|---|---|---|
| `playwright-core` | `%LOCALAPPDATA%\npm-cache\_npx\705bc6b22212b352\node_modules\playwright-core` | `CH01_A5_PLAYWRIGHT_CORE` |
| `ws` | `%LOCALAPPDATA%\npm-cache\_npx\67eb4586ca667318\node_modules\ws` | `CH01_A5_WS` |
| Chromium | `%LOCALAPPDATA%\ms-playwright\chromium-1248\chrome-win64\chrome.exe` | `CH01_A5_CHROME` |

El certificado autofirmado del fixture se genera solo la primera vez
(`New-SelfSignedCertificate`) en `%TEMP%\ch01-a5-fixture.pfx`.

## 2. Build del artefacto Supabase (fuera del repo)

```powershell
$env:VITE_AUTH_PROVIDER      = 'supabase'
$env:VITE_ENABLE_SUPABASE    = 'true'
$env:VITE_SUPABASE_URL       = 'https://localhost:54443'   # fixture
$env:VITE_SUPABASE_ANON_KEY  = '<jwt del fixture>'
npx vite build --outDir "$env:TEMP\ch01-a5-dist" --emptyOutDir
```

> El plugin `vite-plugin-generate-version.js` reescribe `public/version.json` en cada
> build/dev/vitest: **guardar y restaurar** su valor exacto (ver §19-R11 del informe A5).

## 3. Autotest del fixture (antes del navegador)

```powershell
$env:NODE_TLS_REJECT_UNAUTHORIZED = '0'
node tests\e2e\ch01-a5\fixture-selftest.mjs
```

## 4. Matriz en navegador real

```powershell
node tests\e2e\ch01-a5\run-a5.mjs --mode=matrix `
  --dist="$env:TEMP\ch01-a5-dist" `
  --out="$env:TEMP\ch01-a5-evidence"
```

Salida: `matrix.json` (resumen por dominio, gate, journal del fixture, red del navegador).
`--mode=probe` hace un barrido rápido de rutas sin aserciones.

## 5. Ficheros

| Fichero | Rol |
|---|---|
| `run-a5.mjs` | orquestador: fixture + servidor estático + navegador + bloqueo Firebase + evidencia |
| `lib/matrix.mjs` | escenarios por dominio, veredicto y gate |
| `lib/fixture-supabase.mjs` | fixture Supabase (HTTPS + WSS, protocolo Phoenix) |
| `lib/fixture-store.mjs` | datos en memoria + utilidades PostgREST |
| `lib/static-server.mjs` | sirve el `dist` compilado con fallback SPA |
| `lib/toolchain.mjs` | resolución de herramientas locales + certificado |
| `fixture-selftest.mjs` | valida el fixture con `@supabase/supabase-js` real |
| `debug-*.mjs` | utilidades de diagnóstico usadas para la causa raíz del informe A5 |

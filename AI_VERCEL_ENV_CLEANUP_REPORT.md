# CHACTIVO V2 — Informe de limpieza de variables en Vercel

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_EMERGENCY_REVOCATION`. Fecha de observación: **2026-10-22 ~19:00 America/Santiago**. Modo: verificación y limpieza autorizada. Solo se registran **nombres** de variables y entornos; nunca valores.

## 1. Identidad y proyecto verificados antes de cualquier mutación

| Comprobación | Resultado |
| --- | --- |
| CLI autenticada como | `jesslol1743-8242` |
| `.vercel/project.json` | `projectId prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`, `orgId team_deX8lDbMqrcHEh7o3LiG7aNk`, `projectName pagina-gay.` |
| Proyecto devuelto por `vercel env ls` | `daniels-projects-29fb139e/pagina-gay.` — **coincide** con el esperado |

La verificación se hizo **antes** de considerar cualquier cambio, conforme a `verify_before_mutation: true`.

## 2. Estado observado: las variables ya estaban ausentes

`vercel env ls` (global y por entorno) devuelve, en Production, Preview y Development, únicamente variables públicas por diseño:

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_MEASUREMENT_ID`

| Variable objetivo | Production | Preview | Development | Resultado |
| --- | --- | --- | --- | --- |
| `VITE_OPENAI_API_KEY` | ausente | ausente | ausente | **PASS** |
| `VITE_DEEPSEEK_API_KEY` | ausente | ausente | ausente | **PASS** |
| `VITE_QWEN_API_KEY` | ausente | ausente | ausente | **PASS** |

**No se ejecutó `vercel env rm`**: no había ninguna variable que eliminar. La puerta de Vercel del packet queda satisfecha por **verificación de ausencia**, no por una mutación de esta sesión.

> **Nota de concurrencia.** En la revisión previa del mismo día, `vercel env ls` mostraba `VITE_OPENAI_API_KEY` y `VITE_DEEPSEEK_API_KEY` en Production/Preview/Development. Al inicio de esta fase ya no aparecen. No fue esta sesión quien las eliminó; el cambio ocurrió fuera de ella (junto con la edición de `.env` descrita en el informe de contención). Se documenta como hecho observado, sin atribuir autoría.

## 3. Limpieza local de variables `VITE_*` de IA

Verificación sobre los seis ficheros de entorno presentes en el árbol (`scan` por SHA-256 de los cuatro valores objetivo y por patrón `sk-`, sin imprimir valores):

| Fichero | Valores objetivo encontrados |
| --- | --- |
| `.env` | 0 |
| `.env.example` | 0 |
| `.env.local` | 0 |
| `.env.qa.local` | 0 |
| `functions/.env` | 0 |
| `v2-integration/.env.example` | 0 |

En `.env`, las líneas 61–63 ya contienen comentarios `[REMOVED 2026-10-22 AI-CREDENTIAL-CONTAINMENT]` en lugar de los valores. El fichero tiene `mtime 2026-10-22 18:51:50 -03`, posterior al inicio de esta fase; **esta sesión no lo editó**.

Barrido adicional de todo el árbol (2.209 ficheros, excluyendo `.git` y `node_modules`): **0 coincidencias** de los cuatro SHA-256 objetivo. Las 18 coincidencias de patrón `sk-` restantes son los falsos positivos ya conocidos de `tailwind-merge` / `BrandFire` en artefactos compilados de `v2-integration/approved/.output/`.

No se creó ninguna variable de reemplazo, ni `OPENAI_API_KEY`, ni `DEEPSEEK_API_KEY`, ni `QWEN_API_KEY` en `.env*`.

## 4. ¿Existe un reemplazo servidor? No en Supabase

`supabase secrets list --project-ref uvggszuvxdrdbaaedqyr` (solo nombres y digests) devuelve:

`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_PROJECT_ID`, `SUPABASE_ANON_KEY`, `SUPABASE_DB_URL`, `SUPABASE_JWKS`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`.

**No existe** `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` ni `QWEN_API_KEY` como secreto servidor. Por tanto el comentario de `.env` que afirma «Rotated server-side only» **no está respaldado** por el estado del proyecto: no hay rotación servidor configurada.

## 5. Despliegues (solo lectura)

`vercel list` devuelve los mismos **3** despliegues antiguos (56–57 días), sin ninguno nuevo. El despliegue de producción sigue siendo `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z`. **No se desplegó nada, no se borró ningún despliegue y no se movieron alias.**

## 6. Consecuencia operativa

- Quitar (o comprobar la ausencia de) variables de Vercel **no neutraliza** las credenciales que ya están dentro de los bundles antiguos con `Cache-Control: immutable` de un año. El bundle público sigue sirviendo los literales (ver `AI_POSTREVOCATION_PUBLIC_EXPOSURE_STATUS.json`).
- La contención real depende de la **revocación en el proveedor**, que quedó bloqueada por falta de sesión/credenciales de administración (ver `AI_CREDENTIAL_REVOCATION_RECEIPT.json`).
- Mientras no se revoquen, cualquier build futuro tampoco volverá a filtrarlas desde Vercel (las variables ya no existen), pero las copias antiguas siguen activas si las claves siguen vigentes.

## 7. Resultado

| Puerta | Estado |
| --- | --- |
| `VITE_OPENAI_API_KEY` ausente (3 entornos) | **PASS** (observado) |
| `VITE_DEEPSEEK_API_KEY` ausente (3 entornos) | **PASS** (observado) |
| `VITE_QWEN_API_KEY` ausente | **PASS** (observado) |
| Sin secreto de reemplazo expuesto | **PASS** |
| Mutación ejecutada por esta sesión | **NINGUNA** (no había nada que eliminar) |

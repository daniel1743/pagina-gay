# V1 · Firebase Hosting · Contención ejecutada y certificada — R1

| campo | valor |
|---|---|
| Gate | `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_R1` (recibo de ejecución del packet R1) |
| Rol | AGENTE 4 VERDE — INDEPENDENT SECURITY / RELEASE VERIFIER |
| Autorización | emitida por el owner el 2026-10-30, ligada a hashes |
| Ejecución | 2026-10-30, 15:40 (hora local) |
| Operación | `CLEAN_TOMBSTONE_DEPLOY` |
| Resultado | **`INCIDENT_CONTAINED = YES`** en la superficie pública |

---

## 1. Autorización validada antes de mutar

`PRE-EXECUTION CHECK` recalculado justo antes del despliegue. Los cuatro hashes del packet del owner
coinciden con los artefactos en disco:

| artefacto | recalculado | autorizado | |
|---|---|---|---|
| `candidate\index.html` | `04a4e1c6…68fafe` | `04a4e1c6…68fafe` | ✅ |
| `candidate\robots.txt` | `9290fec4…904058` | `9290fec4…904058` | ✅ |
| manifiesto del candidato | `198d2c36…a6309a` | `198d2c36…a6309a` | ✅ |
| `verify-containment.mjs` | `9b15b34e…d4c59f` | `9b15b34e…d4c59f` | ✅ |
| `firebase.tombstone.json` | `d5508032…2cd45f` | `d5508032…2cd45f` | ✅ |
| rollback `dist/` | `9726a74a…b059f7` | (referencia) | ✅ |

```
OWNER_AUTHORIZATION_INVALID = NO
```

---

## 2. Guardas read-only previas

| guarda | medida | resultado |
|---|---|---|
| sesión autenticada | `falcondaniel37@gmail.com` | ✅ |
| sitios de Hosting en el proyecto | **1** — `chat-gay-3016f` | ✅ no dispara el «si sale más de uno, PARAR» |
| CLI | `firebase` 13.35.1 | ✅ |

No había sitios adicionales ocultos en consola: la premisa UNKNOWN del preflight queda cerrada.

---

## 3. Comando ejecutado (literal)

```powershell
firebase deploy --only hosting --project chat-gay-3016f -c ./firebase.tombstone.json --non-interactive
```

Se añadió `--non-interactive` porque la sesión no tiene TTY: convierte un posible prompt en un fallo
en vez de colgarla. No amplía el alcance.

Salida relevante, literal:

```
i  deploying hosting
i  hosting[chat-gay-3016f]: beginning deploy...
i  hosting[chat-gay-3016f]: found 2 files in candidate
i  hosting: upload complete
+  hosting[chat-gay-3016f]: file upload complete
i  hosting[chat-gay-3016f]: finalizing version...
+  hosting[chat-gay-3016f]: version finalized
i  hosting[chat-gay-3016f]: releasing new version...
+  hosting[chat-gay-3016f]: release complete
+  Deploy complete!
```

**Sólo** `hosting`. **Sólo** `chat-gay-3016f`. **2 archivos**, los autorizados. Ninguna sección de
Firestore, Functions, Storage ni Database en la config: no había otra cosa que desplegar.

---

## 4. Certificación post-contención

`node ./verify-containment.mjs --expect=TOMBSTONE` → **17 checks, 0 fallos, exit 0**.

| check | medido |
|---|---|
| `web.app` STATE | `TOMBSTONE` · http 200 · `text/html` · **448 B** · `04a4e1c6…` |
| `firebaseapp.com` STATE | `TOMBSTONE` · http 200 · `text/html` · **448 B** · `04a4e1c6…` |
| ENTRY (ambos) | **ningún entry JS referenciado** |
| `LEGACY_index-e693f9b3.js` (ambos) | **404** |
| `LEGACY_AdminPage-ee2b8ac5.js` (ambos) | **404** |
| `LEGACY_index-bc764c90.js` (ambos) | **404** |
| `LEGACY_AdminPage-4fc558c7.js` (ambos) | **404** |
| `AUTH_HANDLER` (ambos) | 200 · `ce225ee3…` — **preservado y ahora MEDIDO** |
| `CANONICAL_HTML` | http 200 · 21 950 B · entry `index-6af59282.js` · 0 literales |
| `CANONICAL_ENTRY` | http 200 · `application/javascript` · `69fec24b…` · 0 literales |

```
ACTIVE_SECRET_REFERENCES        = 0     (antes: 8)
ACTIVE_EXPOSED_HOSTS_WITH_SECRET = 0     (antes: 2)
VERIFICADOR                     = PASS  exit 0
```

Comprobaciones independientes del verificador:

- `robots.txt` servido: http 200 · 90 B · **`9290fec4…`** — bytes idénticos a los autorizados.
- `index.html` servido: 448 B · **`04a4e1c6…`** — bytes idénticos a los autorizados.
- `sk-<20+>` sobre lo servido: **0** en ambas rutas.

Los dos hostnames sirven **exactamente** los bytes que el owner autorizó, no una variante.

---

## 5. Provenance del despliegue

| fichero | estado |
|---|---|
| `V1_CONTAINMENT_VERIFIER/.firebase/hosting.Y2FuZGlkYXRl.cache` | **creado 2026-10-30 15:40** · 2 entradas (`index.html`, `robots.txt`) — el caché de este deploy vive junto a la config, no en la raíz |
| `.firebase/hosting.ZGlzdA.cache` | **intacto** · 122 entradas · mtime Apr 28 2026 — prueba de que `dist/` **no** se volvió a subir |

El caché de abril sigue siendo el registro fósil del build comprometido. No se tocó: es evidencia.

---

## 6. Impacto de producto, ahora medido

Lo que en el packet era predicción es ahora hecho observable:

| dimensión | antes | ahora |
|---|---|---|
| `LEGACY_SITE_UI_IMPACT` | HIGH (predicho) | **HIGH (medido)**: 22 493 B de app → 448 B de redirección en ambos hostnames |
| `AUTH_RESERVED_ROUTES_PRESERVED` | YES estructural | **YES medido**: `/__/auth/handler` sigue `ce225ee3…` en los dos |
| `SEO_IMPACT` | PARTIAL/UNKNOWN | **PARTIAL**: las 4 rutas de asset y cualquier ruta profunda ahora **404**; `noindex` + `canonical` + meta-refresh presentes. Alcance del índice de Google sigue sin medir |
| `EMAIL_ACTION_LINK_IMPACT` | UNMEASURED | **LOW** — `/__/auth/action` vive en el espacio reservado, que se conservó |
| `CANONICAL_PRODUCT_IMPACT` | — | **NINGUNO**: `chactivo.com` sirve los mismos 21 950 B y el mismo entry |

---

## 7. Lo que esta operación NO hace

```
INCIDENT_CONTAINED           = YES   (superficie pública)
PROVIDER_REVOCATION_VERIFIED = NO
```

La contención cierra **la publicación**. No demuestra que las tres claves estén revocadas en OpenAI,
DeepSeek y DashScope: eso sigue en `OWNER_ATTESTED` — el owner lo declara, nadie lo ha verificado
contra los proveedores. Mientras la revocación no se verifique, los valores siguen siendo
potencialmente válidos para quien los copiara en los ~6 meses de exposición.

`Qwen` viajó en un bundle público (corrección ya registrada). El build comprometido sigue siendo
descargable por quien ya lo tenga; lo que se ha eliminado es su **publicación**, no su historia.

---

## 8. Rollback

`ROLLBACK_TO_EXPOSED_BUILD = FORBIDDEN` sigue vigente. La alternativa segura no cambia:

| campo | valor |
|---|---|
| artefacto | `dist/` local (133 archivos, 0 literales, `9726a74a…`) |
| comando | `firebase deploy --only hosting --project chat-gay-3016f` (con el `firebase.json` del repo) |
| `ROLLBACK_READY` | YES — para secretos. **No** restaura SEO ni los 28 redirects de V1 |

Un rollback ahora tendría un coste distinto al de antes: deshace una contención ya certificada. Sólo
procede ante un defecto demostrado del tombstone, y no hay ninguno: ambos hosts sirven 200 con los
bytes autorizados.

---

## OUTPUT

```
AUTHORIZATION_VALID = YES
AUTH_IDENTITY       = falcondaniel37@gmail.com
HOSTING_SITES_IN_PROJECT = 1

DEPLOY_COMMAND_EXECUTED = firebase deploy --only hosting --project chat-gay-3016f
                          -c ./firebase.tombstone.json --non-interactive
FILES_DEPLOYED = 2

HOST_web_app_STATE          = TOMBSTONE   (448 B, 04a4e1c6…)
HOST_firebaseapp_STATE      = TOMBSTONE   (448 B, 04a4e1c6…)
ROBOTS_SERVED_SHA256        = 9290fec4…  (idéntico al autorizado)
LEGACY_BUNDLES_SERVED       = 0 / 4
AUTH_RESERVED_ROUTES        = PRESERVED_AND_MEASURED (ce225ee3…)

ACTIVE_SECRET_REFERENCES        = 0
ACTIVE_EXPOSED_HOSTS_WITH_SECRET = 0
VERIFIER_EXIT                   = 0

CANONICAL_PRODUCTION_CHANGED = NO
DIST_REDEPLOYED              = NO
FIREBASE_OTHER_SERVICES_TOUCHED = NO

INCIDENT_CONTAINED           = YES
PROVIDER_REVOCATION_VERIFIED = NO
ROLLBACK_TO_EXPOSED_BUILD    = FORBIDDEN
```

**VEREDICTO:** `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTED_CERTIFIED`

Pendiente real, y no es cosmético: **verificar la revocación con los tres proveedores**. Hasta
entonces, la exposición está retirada pero las credenciales no están probadas muertas.

**STOP.**

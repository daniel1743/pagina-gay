# V1 · Verificador de contención — Firebase Hosting

Gate que lo introduce: **`V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1`**
Recon que lo precede: **`V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1`**

## Qué hace

Comprueba, contra la red real, que la exposición de credenciales AI de V1 Firebase Hosting
está cerrada. Sólo `GET` no autenticados. **Nunca imprime el valor de una credencial**: informa
conteos, longitudes y prefijos SHA-256.

## Uso

```bash
# Estado esperado tras desplegar el tombstone (Option C)
node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE

# Estado esperado tras apagar el sitio (Option A)
node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=DISABLED

# Sólo diagnóstico, sin expectativa
node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=ANY

# Salida legible por máquina
node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE --json
```

Códigos de salida: `0` PASS · `1` FAIL · `2` error de entorno.

## Qué comprueba

| check | criterio |
|---|---|
| `HOST_*_STATE` | el HTML servido es el tombstone (`04a4e1c6…`) o el sitio responde 404/410/503 |
| `HOST_*_ENTRY` | el entry referenciado no es JS, o no coincide con ningún hash del incidente |
| `HOST_*_ENTRY_SECRETS` | 0 literales `sk-` en el entry |
| clausura de chunks | recorre el grafo completo (≤300 archivos), sin recontar el entry |
| `HOST_*_LEGACY_*` | `index-e693f9b3.js`, `AdminPage-ee2b8ac5.js`, `index-bc764c90.js`, `AdminPage-4fc558c7.js` no se sirven como JavaScript |
| `HOST_*_AUTH_HANDLER` | `/__/auth/handler` sigue siendo `ce225ee3…` (o ausente, si el sitio se apagó) |
| `CANONICAL_*` | `chactivo.com` sigue 200, >10 KB, con entry JS válido y 0 literales |
| `ACTIVE_SECRET_REFERENCES` | **0** |

## Trampa que el verificador evita

Firebase devuelve **200 `text/html`** —el shell del SPA— para cualquier `/assets/*` inexistente.
Un código 200 no prueba que el asset exista: hay que mirar `Content-Type` **y** el hash.

Y el `ETag` de Firebase es el SHA-256 de la **representación comprimida**, no del cuerpo. Por eso
el verificador pide con `Accept-Encoding: identity` y fija ambos hashes.

## Candidato

`candidate/` contiene el tombstone aprobado (2 archivos, 0 JS, 0 secretos); el manifiesto vive
fuera del directorio de deploy para que el sitio publicado tenga exactamente dos archivos.
Integridad: `cd candidate && sha256sum -c ../MANIFEST.candidate.sha256`.

```
CANDIDATE_TREE_SHA256 = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
```

## Configuración de despliegue

`firebase.tombstone.json` (571 B, sha256 `d5508032…`) declara **sólo** `hosting` para el sitio
`chat-gay-3016f`, con `public: "candidate"`, sin `rewrites` ni `redirects`. Se usa con
`-c firebase.tombstone.json` para no heredar nada del `firebase.json` del V1.

```
firebase deploy --only hosting --project chat-gay-3016f -c .\firebase.tombstone.json
```

No confundir el hash de un árbol con el de la salida de `sha256sum dist/*`: ver
`V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_PACKET_R1.md` §9.1.

## Prueba en negativo

Ejecutado el 2026-10-30 contra el estado expuesto, devuelve `ACTIVE_SECRET_REFERENCES = 8` y
`exit 1`. Si algún día devuelve `0` sin que se haya desplegado nada, el verificador está roto.

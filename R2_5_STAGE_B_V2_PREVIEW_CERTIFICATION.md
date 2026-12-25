# R2.5 Stage B — Certificación de Preview (Chactivo V2)

- Tarea: `R2_5_STAGE_B_V2_CLEAN_COMMIT_PUSH_AND_PREVIEW`
- Modo: `EXPLICIT_CLEAN_RELEASE_COMMIT_PUSH_AND_PREVIEW_ONLY`
- Fecha: 2026-10-24
- Evidencia en máquina: `R2_5_STAGE_B_V2_CLEAN_RELEASE_COMMIT_PUSH_EVIDENCE.json`

**Veredicto: commit y push correctos; Preview desplegado y sano. La certificación de runtime
NO se puede cerrar**: tres de los nueve puntos funcionales exigidos no son ejercitables en un
Preview con la configuración autorizada, y uno de ellos ni siquiera existe en el bundle.

---

## 1. Commit

| Dato | Valor |
| --- | --- |
| SHA | `8796d7fb0d1ef1d81394435de2c12fe566a9c301` |
| Padre | `4634076a` |
| Rama | `integrar-cambios` |
| Archivos | **180** (6 423 inserciones, 2 039 eliminaciones) |
| Mensaje | `release: Chactivo V2 Stage B safe-read baseline` |

Preparado con `git --literal-pathspecs add --pathspec-from-file=<180 rutas en NUL>`. No se usó
`git add .` ni `git add -A`. El conjunto preparado se comparó ruta por ruta contra el manifiesto
congelado: 180/180, 0 extras, 0 faltantes, 0 rutas de categorías excluidas, 0 diferencias
respecto al árbol de trabajo en esas rutas.

Los 22 `LEGACY_FIREBASE_ONLY` y las otras cuatro categorías excluidas siguen intactos y sin
preparar en el árbol de trabajo, como pedía la autorización.

## 2. Push

| Dato | Valor |
| --- | --- |
| Remoto | `origin` → `github.com/daniel1743/pagina-gay.git` |
| Rama | `integrar-cambios` (**nueva** en el remoto; la creó este push) |
| SHA remoto | `8796d7fb0d1ef1d81394435de2c12fe566a9c301` — idéntico al local |
| Force | no |

El push falló primero por TLS: el CA bundle empaquetado con Git OpenSSL no verifica. Se resolvió
usando el almacén de certificados de Windows (`http.sslBackend=schannel`). **No se desactivó la
verificación.**

## 3. El agregado del release, con una salvedad honesta

| Conjunto | SHA-256 |
| --- | --- |
| Árbol de trabajo (el que se validó y se congeló) | `ff15f1577813ef79b3b9414803507120518e5148e3e912c2caa64a2e666257f4` |
| Blobs confirmados (el que se desplegará) | `a2ce133aeadc2d1dd6e180df842ecd20dbb7b89c2ac2fb7cdc61eb79ffd53166` |

No coinciden, y hay que decirlo con precisión:

- **122 archivos**: blob confirmado byte a byte igual al baseline.
- **58 archivos**: el árbol de trabajo los tiene con CRLF y el repositorio los guarda con LF.
  Tras normalizar CRLF→LF son **byte a byte iguales** al baseline.
- **0 archivos con diferencia de contenido.**

Es comportamiento del repositorio (`core.autocrlf=true`), no del release: `src/config/authProvider.js`,
un archivo confirmado hace tiempo y limpio en el árbol, presenta exactamente el mismo patrón
(CRLF en disco, LF en su blob). Por eso el agregado del árbol de trabajo no es reproducible por
ningún commit. El contenido que se construye y se despliega es el que se validó.

## 4. Gates

| Gate | Resultado |
| --- | --- |
| `npm run build` | exit 0, 1m24s, guard de secretos PASS, 12 rutas SEO |
| `npm test` (vitest) | 7 archivos, **70/70** |
| Contrato Stage B (`node --test`) | **3/3** |
| Adaptadores seguros + polling | **10/10** |
| Migración de llamadores + E2E | **12/12** |
| Contratos de módulos enviados | **37/37** |
| **Total** | **132 pruebas, 0 fallos** |
| Escaneo de dependencias crudas | `RAW_DEPENDENCY_SCAN_PASS` — 0 referencias crudas entre usuarios, 0 suscripciones realtime crudas |
| Stage B 25 archivos | `bead985f…`, 0 discrepancias |
| Grafo de módulos | 273 alcanzables, 0 imports sin resolver |

## 5. Preview

| Dato | Valor |
| --- | --- |
| Deployment ID | `dpl_EBkJ2gNeDYdVzP9LTy3Ko2hp32oZ` |
| URL | https://pagina-gay-n45wctvkg-daniels-projects-29fb139e.vercel.app |
| Target | **preview** (`vercel ls` lo muestra como `Preview`; no se usó `--prod`) |
| Estado | READY, build 1m |
| Origen | árbol confirmado materializado desde los blobs de Git (886 archivos rastreados) |
| Alias de producción | no asignado |

El Preview tiene **Vercel Authentication** activada; se accedió con `vercel curl`, que generó un
token de bypass de protección del proyecto. Es el único cambio lateral que se produjo, y no toca
variables de entorno ni producción.

**Entorno en Preview** (comprobado con `vercel env ls`, sin leer valores):

- `VITE_AUTH_PROVIDER`: ausente → identidad Firebase.
- `VITE_ENABLE_SUPABASE`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: existen **solo en el
  scope Production**, así que en Preview el cliente de Supabase no se crea.
- Variables `VITE_FIREBASE_*`: presentes en Development, Preview y Production.
- **Ninguna variable de producción fue modificada.**

Marcadores en el bundle desplegado: `supabase` 65 · `r25_safe_profile_read` 1 ·
`r25_safe_profile_list` 1 · `r25_safe_presence_read` 2 · `room_presence` 5 ·
**`r25_safe_top_participants` 0**.

## 6. Certificación funcional

| Punto exigido | Resultado |
| --- | --- |
| Arranca sin errores fatales | ✅ carga 1,2 s; `app-loaded` a 1,5 s; sin overlay de error; 0 `pageerror` |
| Navegación principal | ✅ CTA de la landing → `/chat/principal`; 8 rutas cargan e hidratan |
| Superficie de login | ✅ `/auth` renderiza |
| Chat público | ✅ `/chat/principal` con sala, composer y 10 personas conectadas |
| Descubrimiento de personas/perfiles | ✅ columna de conectados poblada; `/profile` hidrata |
| Llamadores Stage B por el adaptador seguro | ❌ **no ejercitable** |
| `r25_safe_profile_list` | ❌ **no ejercitable** |
| `r25_safe_top_participants` | ❌ **no ejercitable y ausente del bundle** |
| Sin retorno a lecturas crudas prohibidas | ✅ `RAW_DEPENDENCY_SCAN_PASS` |

Por qué las tres no se pueden certificar aquí:

1. Sin `VITE_AUTH_PROVIDER=supabase` (explícitamente prohibido en esta autorización) y sin las
   variables de Supabase en el scope Preview, `isSupabaseAuthEnabled()` es `false`. Todos los
   llamadores migrados toman su rama Firebase **por diseño**. No hay forma de observar el
   adaptador seguro en este artefacto.
2. Además, `r25_safe_top_participants` **no está en el bundle**: su único consumidor
   (`topParticipantsService` → panel de admin) es inalcanzable desde `src/main.jsx`, así que
   terser elimina la función y su constante. Existe en el código fuente y lo cubren las pruebas,
   pero no se envía.

## 7. Certificación visual

| Punto | Resultado |
| --- | --- |
| Sistema visual V2 | ✅ carga (blanco/azul, tarjetas, cabecera de marca) |
| Desktop sin rotura bloqueante | ✅ 1440×900 en 8 rutas, sin desborde horizontal |
| Mobile sin rotura bloqueante | ✅ 390×844 en 8 rutas, `scrollWidth == innerWidth` |
| Pantallas sin assets faltantes | ✅ 0 imágenes rotas en 16 capturas |
| Colisión legacy/V2 que bloquee el uso | ✅ no bloquea el uso — **pero hay un defecto** |

**Hallazgo visual real:** el `H1` del héroe se pinta **blanco sobre blanco** y resulta
prácticamente invisible, en escritorio y en móvil, tanto en la landing como en el aviso de ruta
histórica. No bloquea la conversión (los CTA y el texto de apoyo sí se leen), pero es una
colisión de estilos del sistema visual nuevo que conviene corregir antes de producción.

Segundo detalle menor: el composer de `/chat/principal` muestra el placeholder duplicado
(`Toca aquí para elegir tu nickname y chatear…` dos veces en el mismo formulario).

## 8. Certificación de privacidad

| Punto | Resultado |
| --- | --- |
| `last_seen_at` / `is_online` crudos en la UI | ✅ 0 coincidencias en el DOM |
| Suscripción cruda a `room_presence` | ✅ 0; ningún host de Supabase contactado |
| Bloqueo bilateral | ⚠️ no observable en Preview (requiere sesión autenticada); cubierto por las pruebas de contrato |
| Perfiles inactivos excluidos | ⚠️ igual: cubierto por pruebas, no observable aquí |

## 9. Runtime

| Punto | Resultado |
| --- | --- |
| Sin errores fatales de consola | ✅ 0 errores, 0 `pageerror` en 16 cargas |
| Sin promesas rechazadas sin manejar | ✅ 0 |
| Sin cutover de identidad Firebase→Supabase | ✅ sin host de Supabase, sin token de Supabase en `localStorage`, `VITE_AUTH_PROVIDER` ausente |
| Sin mutación de base de datos requerida | ✅ el arnés solo leyó; no se envió ningún mensaje ni se inició sesión |

Las únicas peticiones fallidas son de Google Analytics, bloqueadas en el entorno de pruebas.

## 10. Producción intacta

| Comprobación | Resultado |
| --- | --- |
| Bundle servido por chactivo.com | `/assets/index-bc764c90.js` — **el mismo de antes** |
| Despliegues de producción | sin cambios (los de 58 y 59 días) |
| Deployment nuevo | aparece como `Preview` |
| Alias de producción | no tocado |
| Variables de entorno | no modificadas |
| DDL / DML | ninguna |
| Stage C / retiro del raw-read / limpieza Firebase | ninguno |

## 11. Estados

Emitidos:

```
R2_5_STAGE_B_V2_CLEAN_RELEASE_COMMITTED
R2_5_STAGE_B_V2_PREVIEW_DEPLOYED
```

**No emitidos**, y este es el punto que requiere decisión:

```
R2_5_STAGE_B_V2_PREVIEW_RUNTIME_PASS
READY_FOR_EXPLICIT_CHactivo_V2_PRODUCTION_DEPLOY_AUTHORIZATION
```

Tampoco `R2_5_STAGE_B_CALLER_MIGRATION_DEPLOYED`, `R2_5_STAGE_B_RUNTIME_PASS`,
`READY_FOR_R2_5_STAGE_C_PREPARATION`, `R2_5_COMPLETE` ni `PRODUCTION_READY`.

## 12. Qué haría falta para cerrar la certificación

Tres caminos, en orden de coste:

1. **Aceptar la evidencia existente**: los RPC ya están certificados a nivel de base de datos
   (`R2_5_STAGE_B2A_APPLIED` + `R2_5_STAGE_B2A_POSTSTATE_PASS`, 36/36) y el adaptador seguro está
   cubierto por 25 pruebas verdes. El Preview no puede observarlos por diseño, no por fallo.
2. **Preview con Supabase activo**: replicar las variables de Supabase al scope Preview y añadir
   `VITE_AUTH_PROVIDER=supabase` **solo en Preview**. Eso sí es un cutover de identidad de prueba,
   hoy prohibido: requeriría autorizarlo explícitamente.
3. **Corregir primero el `H1` invisible** y volver a capturar la evidencia visual.

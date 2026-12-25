# V2 · Sesión y autenticación — handoff para el frontend

**Archivo:** `V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md`
**Clase:** `HANDOFF` (no ejecutable) · **no modifica frontend**
**Destinatario:** CIAN / frontend V2 (`v2-integration/approved`)
**Estado:** `BLOCKED`

> Este documento describe **de dónde sale la identidad** y **qué tiene que hacer
> el cliente para que `auth.uid()` exista en el servidor**. No implementa nada:
> el paquete de moderación entero depende de esta pieza y no la construye.

---

## §0 · El bloqueo, medido

| Hecho | Dónde | Consecuencia |
|---|---|---|
| `createUnavailablePorts()` devuelve `BACKEND_NOT_READY` para **toda** operación | `src/contracts/runtime.ts:97-107` | ninguna pantalla tiene sesión hoy |
| `auth.signIn` → `AVAILABLE_AFTER_BOUNDED_FIX`, `available: false`, `BACKEND_NOT_READY` | `src/contracts/capabilities.json:41-50` | declarado, no disponible |
| `runtime.ts` fija `EXPECTED_SUPABASE_URL = https://uvggszuvxdrdbaaedqyr.supabase.co` (**Production**) | `src/contracts/runtime.ts:109` | el cliente **no puede** apuntar a QA sin una decisión de entorno (ver §5) |
| `runScoped` compara `scopeRevision` y devuelve `SESSION_CHANGED` | `runtime.ts:85-95` | la revisión de scope es **aislamiento de host**, no credencial; el comentario lo dice literalmente |
| El handler de foto ya resuelve identidad desde el bearer | `src/server/photo/handler.ts:224-232` | existe precedente de servidor; no hay session en el cliente |

`validatePublicEnvironment` rechaza explícitamente cualquier JWT con
`role !== 'anon'` o con `ref` distinto de Production. Una clave de servicio no
pasa la validación por diseño.

---

## §1 · Las cinco preguntas, con respuesta

### 1.1 · ¿De dónde sale la sesión?

De **Supabase Auth**. El servidor de identidad es el que emite el token; el
cliente no fabrica identidad. Esto no es una elección de este gate: es la
substrata real (`profiles`, trigger de auth y el handler de foto ya lo usan).

### 1.2 · ¿De dónde sale el bearer?

De `Authorization: Bearer <access_token>` emitido por Supabase Auth para la
persona que inició sesión. El cliente lo adjunta en cada llamada. No se pasa
identidad por query, por body ni por cabecera propia: el handler de foto lo
declara en `handler.ts:90` — *«Identidad: SIEMPRE desde el bearer. Ningún id
llega por query/body.»* Todo el paquete de moderación hereda esa regla.

**Advertencia no negociable:** el bearer tiene que ser el **del usuario**, no la
`service_role`. Un token de servicio no lleva `sub`, así que `auth.uid()`
resuelve `NULL` y **todas** las RPC del paquete responden
`42501 FORBIDDEN: sin identidad`. Llamar las RPC de moderación con
`service_role` no es «más seguro»: es un `FORBIDDEN` garantizado, más el
problema de seguridad de tener la clave en el servidor.

### 1.3 · ¿Cuánto dura y cómo se refresca?

- El `access_token` de Supabase Auth es un JWT de vida corta (por defecto
  **3600 s**). Es la única cifra que este documento afirma porque es el valor
  por defecto del proveedor, no una política de producto.
- Se refresca con el `refresh_token` contra el endpoint de auth. El cliente
  debe **rotar y guardar** el nuevo par; usar un refresh token ya rotado
  devuelve error y deja la sesión sin salida.
- Un token caducado llega al servidor como `auth.uid() = null`, **no** como
  error de Postgres. La consecuencia es `AUTH_REQUIRED` o `42501`, nunca
  `401` automático del proveedor. El cliente no debe interpretar un `42501`
  como «no tengo permiso de rol» sin antes haber refrescado.

### 1.4 · ¿Sign-out invalida de verdad?

**No instantáneamente, y hay que decirlo.** El JWT es stateless: al hacer
`sign-out` se revoca el `refresh_token` en el proveedor, pero un
`access_token` ya emitido sigue siendo válido hasta su `exp`. Consecuencias
honestas:

| Escenario | Efecto real |
|---|---|
| `signOut` y no vuelvo a usar el token | sesión muerta; el refresh ya no sirve |
| `signOut` y alguien tiene copia del access token | sigue válido hasta `exp` (≤ 3600 s) |
| logout en un dispositivo | **no** cierra los demás dispositivos |
| sanción aplicada a mitad de sesión | el token sigue válido; la sanción se ve al leer `is_eligible()`, no al validar el token |

Si el producto exige invalidación inmediata, hace falta una comprobación
adicional por petición (versión de sesión o `revoked_at` consultado en la RPC).
**Este gate no la diseña ni la implementa**; se registra como
`AUTH_SIGNOUT_INVALIDATION = EVENTUAL` y es una decisión de producto, no un
defecto de la moderación.

### 1.5 · ¿Cómo llega `auth.uid()` a las RPC?

```
cliente                   PostgREST                 Postgres
  Bearer <access_token>  →  valida JWT           →  request.jwt.claim.sub
                                                       ↓
                                                 auth.uid()
                                                       ↓
                                          staff_membership_of(min_rank)
                                                       ↓
                                            42501 FORBIDDEN o sigue
```

Todas las RPC del paquete son `SECURITY DEFINER` con
`set search_path = public, pg_temp` y empiezan por `auth.uid()`. El rol **no**
viaja como parámetro en ninguna firma: se deriva del escalón
`support=1 · moderator=2 · supervisor=3 · admin=4 · owner=5`.

---

## §2 · Contrato mínimo que el cliente necesita

Ya existe en `ports.ts` y **no se toca aquí**. Se documenta para que la
implementación no invente firmas nuevas:

```
auth.getState        : () → AuthSession
auth.signIn          : { email, password } → AuthSession
auth.signUp          : { email, password, displayName } → AuthSession
auth.signOut         : () → Confirmed
auth.requestRecovery : { email } → Confirmed
auth.completeRecovery: { password } → Confirmed
```

`AuthSession.status` gobierna la navegación (`sessionDestination`) y ya
distingue `bootstrap` / `eligible` / `blocked`. **`blocked` no es
`pending_deletion`**: el primero es cierre por el servicio, el segundo por la
persona. No pueden compartir campo.

---

## §3 · Orden obligatorio de implementación

Cada paso es verificable y ninguno depende de los demás en sentido inverso:

1. **`auth.signIn`/`signUp` reales** contra Supabase Auth → `AuthSession`.
2. **Almacenamiento del par de tokens** con rotación; un refresh token usado
   dos veces debe producir un error explícito, no un bucle.
3. **Adjuntar el bearer** en toda llamada de servidor. Un test debe fallar si
   alguna invocación sale sin `Authorization`.
4. **`auth.getState` desde el servidor**, no desde una copia en memoria: la
   elegibilidad real la decide `is_eligible()`, y `runScoped` ya protege contra
   respuestas de un scope anterior.
5. **Certificar `Result`**: toda respuesta es `ok:true` con datos o `ok:false`
   con código. Nunca un éxito vacío.

Hasta el paso 3, **ninguna** de las 26 operaciones de moderación puede
declararse disponible, aunque el backend esté certificado en QA.

---

## §4 · Errores de sesión y su significado

| Código | Causa | Acción del cliente |
|---|---|---|
| `BACKEND_NOT_READY` | adaptador no implementado (hoy, siempre) | no mostrar error técnico |
| `AUTH_REQUIRED` | `auth.uid()` nulo: sin bearer o token caducado | refrescar y reintentar **una vez** |
| `42501` / `FORBIDDEN` | el rol no alcanza | no reintentar; refrescar `staff.me` |
| `SESSION_CHANGED` | la respuesta llegó de otro scope | descartar; recargar el scope |
| `CONFLICT` | p. ej. cancelar la baja después de la ventana | mostrar la fecha real |

`SESSION_CHANGED` **no** es un error de red: es la garantía de que no se pinta
un estado de una sesión anterior. Descartarlo silenciosamente y reintentar es
correcto; ignorarlo, no.

---

## §5 · Decisión de entorno pendiente (bloqueante desde el cliente)

`runtime.ts` fija la URL de **Production** y `validatePublicEnvironment`
rechaza cualquier otra. El QA canónico es `lbabocnkvdxjuddbaarn`, con otra URL.
Por tanto:

- **no** se puede certificar sesión de extremo a extremo desde el cliente
  contra QA sin cambiar esa constante o abrir un override declarado;
- cambiar esa constante **es** tocar el frontend canónico y este gate no lo
  hace;
- el handler de foto no tiene este problema porque recibe URL y claves por
  inyección de dependencias (`deps`).

Se registra como `AUTH_ENV_QA_OVERRIDE = PENDING_DECISION`. Sin ella, la
certificación de sesión se hará contra Production o no se hará.

---

## §6 · Lo que este handoff explícitamente no hace

- No crea el puente de sesión.
- No modifica `runtime.ts`, `ports.ts` ni `capabilities.json`.
- No añade el SDK de Supabase como dependencia.
- No decide la política de invalidación inmediata al cerrar sesión.
- No resuelve el override de entorno de §5.

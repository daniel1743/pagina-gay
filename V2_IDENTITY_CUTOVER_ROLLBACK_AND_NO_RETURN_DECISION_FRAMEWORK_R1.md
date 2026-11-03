# V2 · IDENTITY CUTOVER — MARCO DE DECISIÓN DE ROLLBACK Y PUNTO DE NO RETORNO (R1)

**Gate:** `V2_IDENTITY_CUTOVER_ROLLBACK_AND_NO_RETURN_DECISION_FRAMEWORK_R1` · `DEP-08`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / RELEASE ARCHITECTURE
**Modo:** `DOCUMENTATION_ONLY / DECISION_FRAMEWORK` · **Fecha:** 2026-10-30
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`

**Autoridad de entrada:** `V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1.md` · `V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1.md` · `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1.md` · `V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1.md`

```
NO implementar Auth. NO escribir SQL. NO tocar Firebase. NO tocar Supabase.
NO crear usuarios. NO migrar cuentas. NO definir detalles técnicos de MORADO.
```

---

## §A · ESTADO CONOCIDO

Todo lo que sigue está medido o documentado en los artefactos de entrada. Lo que no
está medido se marca `UNKNOWN` y **no se rellena**.

| # | HECHO | EVIDENCIA | ESTADO |
|---|---|---|---|
| A-1 | V1 en Producción autentica con **Firebase** | `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:67` (`configuredProvider: "firebase"`, `supabaseAuthMounted: false`) | MEDIDO |
| A-2 | V2 usa **Supabase** como autoridad de identidad | `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE`; todo el contrato supone `auth.uid()` | DECIDIDO |
| A-3 | `supabaseAuthMounted: false` **no es un rollback**: es el estado actual, sin montar | mismo JSON; recon §1 | MEDIDO |
| A-4 | V2 **no tiene selector de proveedor**: `VITE_AUTH_PROVIDER` tiene 0 lectores en `approved/src/` | grep medido; `runtime.tsx:23` instancia el adaptador incondicionalmente | MEDIDO |
| A-5 | El «switch de proveedor» es **qué build se sirve**, no una variable | consecuencia de A-4 | MEDIDO |
| A-6 | Estrategia legacy: **`RE_REGISTER`**; `password_migration: FORBIDDEN` | brief del candidato, congelado | DECIDIDO |
| A-7 | `O-01 = PRESERVE_UNTOUCHED` para las 4 cuentas Supabase preexistentes | `V2_PRODUCTION_IDENTITY_OWNER_DECISIONS_RECONCILIATION_R1` §2.3 | DECIDIDO |
| A-8 | El alta con email ya ocupado devuelve `INVALID_INPUT` (no revela existencia) | `supabase-auth-session.ts` `mapAuthFailure` | MEDIDO |
| A-9 | El adaptador de sesión **nunca produce `eligible`**: devuelve `bootstrap` con `onboarding: null` | `supabase-auth-session.ts:204` | MEDIDO |
| A-10 | Persistencia de sesión: **solo refresh token + userId** en `sessionStorage` (`chactivo.auth.session.v1`); access token en memoria; **no cruza pestañas** | `session-vault.ts:23-25`; `D-PRIV-01` (`ESSENTIAL_ONLY`) | MEDIDO |
| A-11 | No existe puente de identidad: `user_migration_map` y `auth_identity_links` **existen sin lector ni escritor**; `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` tiene **0 lectores** | `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT`; grep | MEDIDO |
| A-12 | El sustrato V2 **no existe** en Production: 10 tablas, 44 funciones, 4 buckets ausentes | recon §2/§4 (C-02) | MEDIDO |
| A-13 | `profiles` de Production **sí** se lee anónimamente (3 filas legibles): V1 lo necesita y V2 lo prohíbe | candidato §3.1 (grants) | MEDIDO |
| A-14 | `onboarding.*`, `profile.*` y `photo.beginUpload/activate` **no tienen adaptador cliente** | `auth-ports.ts` (4 op) + `photo-ports.ts` (2 lecturas) | MEDIDO |
| A-15 | La foto no tiene productor: `photo_activate` emite `pg_notify` con **0 consumidores** | `R-02` | MEDIDO |
| A-16 | `auth.requestRecovery` / `completeRecovery` **sin cablear** | C-06 | MEDIDO |
| A-17 | Sin canal DDL de Production: los artefactos se pegan a mano | C-01 | MEDIDO |
| A-18 | `sessionStorage` sobrevive a la navegación dentro del mismo origen y muere al cerrar la pestaña | estándar de plataforma + `session-vault.ts` | MEDIDO |

**Lo que este estado ya dice, antes de evaluar modelos:** el «rollback de identidad»
no es una operación que exista en ningún sitio del código. No hay selector que
voltear (A-4), no hay puente que deshacer (A-11) y no hay tabla de mapeo que se
llene (A-11). Cualquier modelo que prometa «volver a Firebase» después de que
existan cuentas Supabase está prometiendo construir ese puente **hacia atrás** —
una capacidad que hoy no existe ni en el diseño.

---

## §B · LOS MODELOS

Se evalúan **tres**. El cuarto no se admite porque ningún artefacto de entrada
demuestra una estructura distinta; se documenta por qué.

```
MODEL_D = NOT_ADMITTED
  razón: los tres modelos cubren el espacio real de decisión
         (convivir · cortar sin promesa · cortar con compensación).
         Añadir un cuarto sería inventar una opción para tener cuatro.

EXCLUIDO POR DECISIÓN DEL OWNER (no es un modelo vivo):
  «el contrato V2 se reescribe para Firebase»
  nombrado en V2_PRELAUNCH_CRITICAL_PATH_R1.md:109 como alternativa.
  Ruled out por D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE.
  No se reabre.
```

### §B.1 · MODEL A — `DUAL_AUTH_COEXISTENCE_WINDOW`

Firebase y Supabase conviven durante una ventana: los usuarios existentes entran
con Firebase, los nuevos se registran en Supabase, y una tabla de mapeo los une.

| Campo | Contenido |
|---|---|
| `PRODUCT_BEHAVIOR` | Dos poblaciones con dos caminos de entrada, una sola interfaz. El producto tiene que explicar cuál es el tuyo |
| `USER_LOGIN_BEHAVIOR` | Dos formularios o uno con detección previa. **No existe hoy**: V2 no tiene selector (A-4) y su `AuthSession` tiene una sola forma |
| `NEW_USER_BEHAVIOR` | Alta en Supabase, camino ya diseñado (`signup` → confirmación → bootstrap) |
| `EXISTING_USER_BEHAVIOR` | Entra con Firebase… y **no sirve**: `photo.*`, `is_eligible`, `onboarding.*` y toda escritura V2 exigen `auth.uid()` de Supabase. Sin puente no hay sesión utilizable en V2; con puente, el puente no existe (A-11) y no puede llevar la contraseña (`PASSWORD_MIGRATION_FORBIDDEN`). Resultado real: el usuario existente **acaba re-registrándose igual**, con un paso extra y una promesa que no se cumple |
| `SESSION_BEHAVIOR` | Dos tipos de token, un solo `AuthSession`. El acceso de V2 muere en cuanto toca una operación de Supabase |
| `PHOTO_BEHAVIOR` | Solo la población nueva puede usarla. La vieja ve la pantalla y no puede subir |
| `PROFILE_BEHAVIOR` | `profiles` está indexada por `auth.users` de Supabase. Un usuario Firebase no tiene fila ⇒ `is_eligible` false ⇒ no elegible |
| `PRIVATE_DATA_BEHAVIOR` | Lo privado V2 vive en Supabase; lo privado V1 en Firebase. Dos conjuntos, dos promesas de privacidad |
| `MESSAGING_BEHAVIOR` | Un usuario Firebase y uno Supabase no pueden hablarse en V2: el primero no tiene identidad que la RLS reconozca |
| `ACCOUNT_DELETION_BEHAVIOR` | Dos caminos de baja, dos retenciones, dos pruebas de borrado. `AMD-13` ya impide el borrado duro en Supabase; en Firebase nadie lo ha medido |
| `SUPPORT_IMPACT` | Máximo. «¿Con qué cuenta entraste?» pasa a ser la primera pregunta de cada ticket, y `S-01` sigue pendiente |
| `ROLLBACK_MEANING` | Apagar el camino Supabase **no** devuelve a nadie: devuelve el servicio a la población Firebase y **encierra** a la nueva. A no deshace el problema, lo reparte |
| `POINT_OF_NO_RETURN` | Igual que B/C: la primera cuenta nueva real. A no lo elimina; lo esconde detrás de dos caminos |
| `DATA_AT_RISK` | Alto: dos sustratos, dos políticas de retención, dos pruebas de borrado |
| `USER_CONFUSION_RISK` | **Muy alto**: el usuario no sabe qué cuenta tiene ni por qué una funciona y la otra no |
| `LEGAL/PRIVACY_IMPACT` | Alto: dos bases con datos personales, dos plazos, dos registros de consentimiento (las aceptaciones del usuario nuevo están en Supabase, las del viejo en Firebase) |
| `OPERATIONAL_COMPLEXITY` | La más alta de las tres: cada incidencia se triplica (¿qué lado?) |
| `TECHNICAL_DEPENDENCIES` | Puente de identidad (no existe) · segundo adaptador de sesión · mapeo escrito y leído · borrado cruzado · soporte con dos bases · resolución de colisiones |
| `UNKNOWN_TECHNICAL_FACTS` | **`COEXISTENCE_FEASIBILITY = UNKNOWN`** — no demostrado ni en un sentido ni en el otro (§D-1) |

**Nota que impide un atajo:** el diseño del candidato **prohíbe** la convivencia
(«no se crea convivencia de identidad Firebase/Supabase»). Esa prohibición es una
**decisión de gobierno**, no un hallazgo técnico. Prohibido ≠ imposible. Pero si el
owner quisiera A, primero habría que levantar la prohibición **y después** demostrar
la factibilidad — que hoy nadie ha demostrado.

### §B.2 · MODEL B — `SUPABASE_CUTOVER_WITH_NO_RETURN_POINT`

Se corta a Supabase y se declara un instante exacto a partir del cual **el rollback
de identidad deja de prometerse**. Antes: rollback completo. Después: no hay
promesa; el frente, el dominio y los datos siguen siendo reversibles, la identidad
no.

| Campo | Contenido |
|---|---|
| `PRODUCT_BEHAVIOR` | Un solo camino de entrada. Todos los usuarios nuevos son Supabase. Los legacy no migran (`RE_REGISTER`) |
| `USER_LOGIN_BEHAVIOR` | Uno. El contrato ya existe (`signIn` → `NOT_CONFIRMED` / sesión) |
| `NEW_USER_BEHAVIOR` | Alta nueva, completa, sin ambigüedad |
| `EXISTING_USER_BEHAVIOR` | Se registra de nuevo. Si su correo coincide con una de las 4 cuentas intocables, recibe `INVALID_INPUT` sin explicación (A-8, O-01) |
| `SESSION_BEHAVIOR` | Una sola forma de sesión; por pestaña (A-10) |
| `PHOTO_BEHAVIOR` | Un solo camino, condicionado a `R-02` (hoy inexistente) |
| `PROFILE_BEHAVIOR` | `profiles` de Supabase es la única fuente de perfil V2 |
| `PRIVATE_DATA_BEHAVIOR` | Todo lo privado V2 en Supabase. Lo de V1 se queda en V1 y **no se promete** |
| `MESSAGING_BEHAVIOR` | Una sola población, una sola RLS. Sin conversaciones cruzadas |
| `ACCOUNT_DELETION_BEHAVIOR` | Un solo camino (Supabase), con `AMD-13` abierto: el borrado duro falla por 2 FK. La baja V1 sigue en Firebase, aparte |
| `SUPPORT_IMPACT` | Alto pero acotado: «no puedes entrar» tiene un solo significado (cuenta nueva). `O-01` es el único caso excepcional |
| `ROLLBACK_MEANING` | **Antes del marcador:** volver el deployment y el dominio; nadie perdió nada. **Después:** el frente vuelve, la identidad no. Las cuentas nuevas existen y no pueden entrar |
| `POINT_OF_NO_RETURN` | El marcador `IDENTITY_NO_RETURN_MARKER` (§H), escrito justo antes de aceptar la primera alta pública real |
| `DATA_AT_RISK` | Cuentas creadas en T1: sobreviven, pero quedan sin acceso si se vuelve a V1 |
| `USER_CONFUSION_RISK` | Bajo durante el funcionamiento; **alto si se revierte** («mi cuenta desapareció») |
| `LEGAL/PRIVACY_IMPACT` | Medio: un solo sustrato; pero la retención de las cuentas de la ventana sigue siendo `X-02`, sin decidir |
| `OPERATIONAL_COMPLEXITY` | **La más baja**: un camino, un soporte, un borrado |
| `TECHNICAL_DEPENDENCIES` | Ninguna nueva para el corte. Depende de lo ya listado (A1–A8, C-01…C-09) |
| `UNKNOWN_TECHNICAL_FACTS` | Cuántas cuentas se crearán en T1 (depende de `O-04` y de la duración de la ventana) · si un `A8` inverso destruiría sus datos (§D-4) |

### §B.3 · MODEL C — `SUPABASE_CUTOVER_WITH_COMPENSATING_RECOVERY`

Igual que B en el corte y en el punto de no retorno, pero **añade una promesa
distinta y más pequeña**: no se vuelve a Firebase para las identidades nuevas, y en
cambio existe un procedimiento de **preservación y recuperación** escrito y probado
—qué se conserva, dónde, por cuánto tiempo, y cómo vuelve a entrar una persona
afectada—.

| Campo | Contenido |
|---|---|
| `PRODUCT_BEHAVIOR` | Idéntico a B en el camino feliz. La diferencia solo se manifiesta en un incidente |
| `USER_LOGIN_BEHAVIOR` | Idéntico a B |
| `NEW_USER_BEHAVIOR` | Idéntico a B |
| `EXISTING_USER_BEHAVIOR` | Idéntico a B (`RE_REGISTER`, O-01 intocable) |
| `SESSION_BEHAVIOR` | Idéntico a B, **más** un acto definido para el rollback: qué pasa con los refresh tokens emitidos (§G.5) |
| `PHOTO_BEHAVIOR` | Idéntico a B, **más** conservación de los objetos de la ventana |
| `PROFILE_BEHAVIOR` | Idéntico a B, **más** que las filas creadas en la ventana no se borran |
| `PRIVATE_DATA_BEHAVIOR` | Idéntico a B, **más** que los envíos y mensajes de la ventana se conservan íntegros y se declaran «no accesibles temporalmente» |
| `MESSAGING_BEHAVIOR` | Idéntico a B; durante un rollback quedan congelados, no destruidos |
| `ACCOUNT_DELETION_BEHAVIOR` | Idéntico a B, **más** que la baja de una cuenta de la ventana tiene un camino aunque V2 no esté sirviendo |
| `SUPPORT_IMPACT` | Alto en el incidente: hay un procedimiento que el soporte puede ejecutar, y hoy `S-01` no existe para ejecutarlo |
| `ROLLBACK_MEANING` | «No volvemos a Firebase con estas identidades; **las conservamos y las devolvemos a su dueño**» |
| `POINT_OF_NO_RETURN` | El mismo marcador de B. La diferencia: la promesa posterior no es vacía |
| `DATA_AT_RISK` | Bajo si el procedimiento se prueba antes; alto si se escribe y no se prueba |
| `USER_CONFUSION_RISK` | Medio: hay una respuesta, aunque sea «estamos recuperando tu cuenta» |
| `LEGAL/PRIVACY_IMPACT` | **El más tratable**: la conservación es compatible con un plazo de retención declarado, que `X-02` debe fijar |
| `OPERATIONAL_COMPLEXITY` | Media-alta: B + un procedimiento que hay que escribir, probar y mantener |
| `TECHNICAL_DEPENDENCIES` | `A8` inverso que **preserve** (§D-4) · revocación de sesiones · canal de soporte (`S-01`) · plazo de retención (`X-02`) · recuperación de acceso cableada (A-16, hoy no lo está) |
| `UNKNOWN_TECHNICAL_FACTS` | Si `A8` inverso puede preservar en vez de destruir · si la recuperación de acceso puede funcionar sin `requestRecovery` |

**Diferencia exacta entre B y C, que es fácil de difuminar:** B declara la frontera
y **no promete nada** al otro lado. C declara la misma frontera y **promete
conservación y devolución**. C no es B con mejor redacción: es B con un
procedimiento que, si no existe, no se puede prometer.

---

## §C · COMPARACIÓN

| Dimensión | A · COEXISTENCIA | B · SIN RETORNO | C · CON COMPENSACIÓN |
|---|---|---|---|
| Caminos de entrada | 2 | 1 | 1 |
| ¿Sirve a usuarios legacy? | No (sin puente no hay sesión V2) | No (`RE_REGISTER`) | No (`RE_REGISTER`) |
| ¿Necesita capacidad no demostrada? | **Sí** (puente/coexistencia) | **No** | **No** para el corte; sí para la compensación |
| ¿Viola decisiones congeladas? | Probablemente: `NO_FAKE_IDENTITY_EQUIVALENCE`, `PASSWORD_MIGRATION_FORBIDDEN`, prohibición de convivencia del candidato | No | No |
| Complejidad operativa | Muy alta | **Muy baja** | Media-alta |
| Riesgo de confusión del usuario | Muy alto | Bajo en operación, alto en reversión | Medio |
| Promesa en un incidente | Ninguna clara | Ninguna | Conservación y devolución |
| Coste de construir | Alto y no medido | **Cero nuevo** | Medio |
| Coste legal | Alto (dos bases, dos plazos) | Medio | **Medio-bajo** (una base, plazo declarado) |
| Bloquea el public switch | Sí, indefinidamente | No por sí mismo | No por sí mismo |
| Veredicto | `NOT_RECOMMENDED` | `VIABLE_NO_PROMISE` | **`RECOMMENDED_CONDITIONAL`** |

**Lectura de la comparación:** A no es «la opción conservadora». Es la opción que
promete resolver el problema de los usuarios existentes sin tener la pieza que lo
resolvería, y que además choca con tres decisiones congeladas. B es honesta y
barata, pero deja a las cuentas de la ventana sin nada. C es B más una obligación
que hay que cumplir.

---

## §D · D-1 … D-5

### §D.1 · D-1 · ¿Pueden convivir Firebase y Supabase durante la ventana?

```
D1_COEXISTENCE = UNKNOWN_TECHNICAL_VALIDATION_REQUIRED
```

**Por qué no se responde que sí ni que no:**

| Lo que sí está medido | Lo que no está medido |
|---|---|
| El puente **no existe**: `user_migration_map` y `auth_identity_links` tienen 0 lectores y 0 escritores; `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` tiene 0 lectores | Si **puede construirse** un puente que cumpla `NO_FAKE_IDENTITY_EQUIVALENCE` y `PASSWORD_MIGRATION_FORBIDDEN` |
| V2 no tiene selector de proveedor; una sola forma de `AuthSession` | Si dos poblaciones pueden compartir esa forma sin cambiarla |
| Las operaciones V2 exigen `auth.uid()` de Supabase | Si una sesión Firebase puede producir ese valor por una vía legítima |
| El diseño **prohíbe** la convivencia (decisión de gobierno, no hallazgo) | Si la prohibición se levantara, si el resultado sería seguro |

Decir «no pueden coexistir» porque el diseño lo prohíbe sería confundir una
decisión con un hecho. Decir «pueden» porque dos sistemas independientes caben en
una arquitectura sería inventar factibilidad. Ninguna de las dos se hace.

`COEXISTENCE_FEASIBILITY = UNKNOWN` · handoff a MORADO: `M-M1`.

### §D.2 · D-2 · Si no conviven, ¿dónde está el punto exacto de no retorno?

```
D2_NO_RETURN_POINT = DEFINED
```

No en el despliegue. No en el cambio de dominio. No en la ejecución del SQL.

**El punto es: la primera alta pública real aceptada por el build que sirve
identidad Supabase.**

Razón: es el primer instante en que existe una cuenta que **no se puede recrear en
otro sistema** — porque su contraseña no viaja (A-6), su correo podría colisionar con
cuentas intocables (A-8) y su fila ya está escrita en el sustrato que sobrevive (A-12).
Todo lo anterior a ese instante es reversible sin dejar nada atrás; todo lo posterior
deja una cuenta detrás.

Consecuencia operativa, y es la que ordena el protocolo:

```
el punto de no retorno NO debe coincidir con el despliegue,
sino con la apertura de altas al público.

⇒ entre el despliegue verificado y la primera alta pública existe
  una frontera controlable, y el marcador se escribe justo ahí.
```

El instante queda fijado por el artefacto `IDENTITY_NO_RETURN_MARKER` (§H). Antes de
su escritura, el rollback es completo. Después, es compensado.

### §D.3 · D-3 · ¿Qué ocurre con una identidad creada en Supabase durante la ventana si hay rollback de frontend o de dominio?

```
D3_NEW_IDENTITY_ON_ROLLBACK = DEFINED
```

**La regla, en una línea: la cuenta sobrevive; el acceso no.**

| Aspecto | Qué pasa de verdad |
|---|---|
| La cuenta en Supabase | **Sigue existiendo.** Un rollback de frontend o de dominio no toca `auth.users` (son tipos distintos de rollback, §G) |
| El acceso | **Se pierde.** El build de V1 autentica con Firebase; no hay camino desde esa cuenta a V1 |
| La sesión del navegador | El refresh token queda en `sessionStorage` del origen (A-10/A-18). El build de V1 **no lo lee** ⇒ la sesión queda huérfana, no revocada |
| La sesión en servidor | El refresh token emitido por GoTrue **no se revoca** con un rollback de despliegue: vive hasta su caducidad o hasta que alguien lo revoque explícitamente. Nadie lo hace |
| Si se vuelve a V2 más tarde | El marcador de `sessionStorage` sigue ahí y **el adaptador podría reanudar la sesión** sin pedir contraseña. Es una reanudación silenciosa, no una decisión del usuario |

**Dos matices que no se pueden omitir:**

1. «Volver el frontend» y «volver el dominio» son la misma pérdida de acceso, pero
   distinta visibilidad: con el dominio revertido, la persona ni siquiera puede
   llegar a la página que le diría qué pasó.
2. La reanudación silenciosa al volver a V2 es cómoda y es un riesgo: un operador
   puede creer que la sesión murió porque el usuario no la ve durante la incidencia.

### §D.4 · D-4 · ¿Y con sus datos asociados?

```
D4_ASSOCIATED_DATA_ON_ROLLBACK = DEFINED
```

La respuesta depende de **qué tipo de rollback** (§G). Se da por elemento y por tipo.

| Elemento | FRONTEND_ROLLBACK | DOMAIN_ROLLBACK | BACKEND_ROLLBACK (A8 inverso) |
|---|---|---|---|
| `profile` (fila en `profiles`) | SOBREVIVE | SOBREVIVE | **SOBREVIVE** (la tabla es de V1; A1 sólo añade columnas) |
| `photo` (objetos en Storage) | SOBREVIVE | SOBREVIVE | **EN RIESGO** si el reverso retira buckets (A6) |
| `onboarding state` (tablas de A3) | SOBREVIVE | SOBREVIVE | **EN RIESGO**: si el reverso hace `DROP`, se destruye |
| `private requests` | SOBREVIVE | SOBREVIVE | **EN RIESGO** (tablas de dominio creadas por el candidato) |
| `private messages` | SOBREVIVE | SOBREVIVE | **EN RIESGO** (idem; además chat privado está bloqueado por C-08) |
| `public activity` | SOBREVIVE | SOBREVIVE | **EN RIESGO** |
| `settings` (`platform_settings`/`product_rules`) | SOBREVIVE | SOBREVIVE | **NO APLICA**: son catálogo, no dato de usuario |
| `legal acceptance` (`onboarding_policy_receipts`) | SOBREVIVE | SOBREVIVE | **EN RIESGO** — y aquí la destrucción tiene consecuencias legales: es la prueba del consentimiento |

**El hallazgo que sale de esta tabla**, y que hay que llevar a MORADO:
el diseño del candidato dice que el rollback revierte «A1–A8 en orden inverso con el
script de A8». Si ese reverso hace `DROP` de las tablas que el candidato creó,
entonces **el rollback de backend destruye los datos de los usuarios de la ventana**,
incluidos los recibos legales. No es un riesgo teórico: es la lectura literal del
diseño actual.

**Y su consecuencia de producto, que sí es de este gate:**

```
un rollback de backend NO PUEDE estar disponible en la ventana pública.
El rollback de backend pertenece a la fase privada, antes de que exista
la primera cuenta real.

⇒ DATABASE/BACKEND rollback debe estar cerrado ANTES de que se abra
  el punto de no retorno (§D.2).
```

Es decir: la frontera de D-2 no sólo protege la identidad; también **cierra la
ventana en la que un rollback de esquema sería aceptable**. Si el switch público se
hace después de aplicar y verificar el backend (como ya exige el runbook), el único
rollback disponible en la ventana es de frontend y de dominio — y con esos dos, los
datos de la ventana **sobreviven**.

### §D.5 · D-5 · ¿Quién decide el rollback y con qué evidencia?

```
D5_ROLLBACK_DECISION_AUTHORITY = DEFINED
```

| Momento | Quién | Con qué evidencia | Qué puede decidir |
|---|---|---|---|
| Antes del marcador | **Owner** | `PRE_SWITCH_CHECK` cerrado + `POST_SWITCH_VERIFY` en rojo | `DO_NOT_SWITCH` · `ROLLBACK` completo (frente + dominio) |
| Después del marcador | **Owner**, con MORADO como voz técnica | Umbrales disparados (`RT-*`) + recibo de ventana + dashboards | `ROLLBACK` de frente/dominio · continuación · **no** «volver la identidad» |
| Verificación independiente | **VERDE** | Los 11 checks del verificador de diseño + los de §K | Certifica o no el resultado; **no decide** el rollback |
| Ejecución | **La persona nombrada en `PS-08`** | La frase de autorización + el runbook | Ejecuta lo autorizado; no amplía alcance |

**Tres reglas que cierran el campo:**

```
D5-1  el owner es el único que puede decidir NO revertir cuando un umbral
      está en rojo; la decisión queda escrita en el recibo con su motivo.
D5-2  nadie puede decidir, después del marcador, «volver la identidad a
      Firebase»: esa capacidad no existe (§G.5). No es una decisión
      pendiente; es una capacidad ausente.
D5-3  una decisión de rollback tomada con evidencia incompleta se registra
      como tal («umbral en rojo sin medición de X»), no como decisión técnica.
```

---

## §E · USUARIOS EXISTENTES — `O-01` RESPETADO

Regla aplicada sin excepciones: **no se diseña ninguna migración automática**.
`PRESERVE_UNTOUCHED` significa cero lecturas, cero escrituras, cero logins, cero
atribución.

| Colectivo | MODEL A | MODEL B | MODEL C |
|---|---|---|---|
| **Usuario Firebase existente** | Se le ofrece un camino que no funciona sin puente; acaba re-registrándose | Se re-registra con una cuenta nueva. Su histórico en V1 queda donde está | Idéntico a B |
| **Usuario Supabase futuro** | Convive con el anterior; dos soportes | Única población del producto | Única población del producto |
| **Colisión de correo** | Igual de silenciosa, pero con dos orígenes posibles de colisión | `INVALID_INPUT` (`user_already_exists`), sin explicación; `S-01` lo absorbe cuando exista | Idéntico a B |
| **Recuperación de acceso** | Dos flujos; el de Firebase no está cableado en V2 | No cableada hoy (A-16). **Bloqueante real**: sin recuperación, una cuenta nueva perdida es una cuenta perdida | B + un acto de recuperación asistida en el procedimiento de compensación |
| **Soporte** | Máximo; cada caso empieza por «¿qué cuenta?» | Acotado; el caso raro es la colisión | Acotado + un procedimiento ejecutable |

**Lo que NO se hace y no se propone:** migrar identidades, adoptar las 4 cuentas,
leer sus correos, fusionar cuentas, reenviar contraseñas, o escribir un puente que
produzca equivalencia de identidad.

**Consecuencia que conviene tener escrita:** con `RE_REGISTER`, cada usuario
histórico **pierde su contrato de acceso** y conserva sus datos de V1 allí donde
estén. Si `R-04A` y el aviso del switch no explican esto antes del corte, el switch
produce una masa de personas que no pueden entrar y no saben por qué. Es el
`D-LAUNCH-04` del contrato UX, aplicado a identidad.

---

## §F · USUARIO CREADO DURANTE LA VENTANA

```
T0  antes del switch         sólo identidades Firebase vivas
T1  durante la ventana       entre WINDOW_OPEN y WINDOW_CLOSED
T2  tras cierre exitoso      V2 sirviendo, indexación según el build
```

La tabla describe **un usuario creado en T1**.

| Elemento | SUCCESS | FRONTEND_ROLLBACK | DOMAIN_ROLLBACK | FULL_ABORT |
|---|---|---|---|---|
| `AUTH_ID` | Vive en `auth.users` de Supabase; es su identidad permanente | **SOBREVIVE**, sin camino de entrada | **SOBREVIVE**, sin camino de entrada | No existe (nada se sirvió) |
| `PROFILE` | Fila en `profiles` (tabla compartida con V1) | SOBREVIVE; visibilidad en V1 `UNKNOWN` (A-13) | SOBREVIVE; idem | No existe |
| `PHOTO` | Condicionado a `R-02`; hoy no puede completarse | SOBREVIVE como objeto, sin lector | Idem | No existe |
| `SESSION` | Vive por pestaña (A-10) | Huérfana en `sessionStorage`; **no revocada**; se reanuda sola si V2 vuelve | Idem | No existe |
| `MESSAGES` | Persistidos | SOBREVIVEN, inaccesibles | Idem | No existe |
| `REQUESTS` | Persistidas; su semántica de expiración depende de procesos no medidos | SOBREVIVEN, congeladas en su último estado | Idem | No existe |
| `LEGAL_ACCEPTANCE` | Recibo en `onboarding_policy_receipts` | **SOBREVIVE**; la obligación de retención se activa igual | Idem | No existe |

```
SUCCESS            → usuario completo y accesible
FRONTEND_ROLLBACK  → cuenta viva, acceso perdido, datos intactos
DOMAIN_ROLLBACK    → igual que FRONTEND, pero además no hay página que lo explique
FULL_ABORT         → no hay usuario de T1, porque T1 nunca se abrió
```

**Lo que esta tabla demuestra:** en las cuatro columnas, **los datos sobreviven y el
acceso es lo que falla**. Eso es exactamente lo que un modelo de compensación (C)
puede prometer, y exactamente lo que un modelo de coexistencia (A) no mejora.

**Lo que no se puede saber hoy:**

```
cuántas filas tendrá T1
  → depende de O-04 (registro abierto o congelado) y de la duración de la ventana.
  → TECHNICAL_DECISION_REQUIRED / OPERATIONAL: no se estima.
```

---

## §G · LOS CINCO ROLLBACKS, SEPARADOS

Usar «rollback» para las cinco cosas es el error que produce promesas falsas. Cada
una restaura algo distinto y **ninguna restaura la identidad**.

### §G.1 · `FRONTEND_ROLLBACK`

| | |
|---|---|
| Qué es | Servir el build anterior en el mismo proyecto |
| Restaura | La interfaz y el camino de autenticación de V1 |
| **NO restaura** | Nada de identidad: las cuentas Supabase siguen existiendo |
| Evidencia necesaria | Deployment anterior identificado (`UN-03`), artefacto disponible, build reproducible |
| Reversible | Sí, volviendo a desplegar V2 |

### §G.2 · `DOMAIN_ROLLBACK`

| | |
|---|---|
| Qué es | Devolver el dominio al proyecto/deployment de V1 |
| Restaura | La disponibilidad de V1 para todo el mundo |
| **NO restaura** | Nada de identidad; además **oculta** la página que explicaría la incidencia |
| Evidencia necesaria | TTL del DNS (`UN-04`), registro del cambio, ventana de propagación |
| Reversible | Sí, con retardo de propagación |

### §G.3 · `BACKEND_ROLLBACK`

| | |
|---|---|
| Qué es | Revertir A1–A8 (esquema, funciones, políticas, grants) |
| Restaura | El sustrato anterior |
| **NO restaura** | Nada de identidad; **y puede destruir los datos de la ventana** (§D-4) |
| Evidencia necesaria | Script de reverso probado en espejo; declaración explícita de si preserva o destruye |
| Reversible | Parcial: lo destruido no vuelve sin `DATABASE_ROLLBACK` |
| **Restricción de este marco** | **No disponible en la ventana pública.** Pertenece a la fase privada |

### §G.4 · `DATABASE_ROLLBACK`

| | |
|---|---|
| Qué es | Restaurar datos desde una copia |
| Restaura | Filas hasta el instante de la copia |
| **NO restaura** | Nada de identidad; y **pierde todo lo escrito después de la copia** |
| Evidencia necesaria | Copia con marca temporal (`AB-1`…`AB-5` de HG-02) — **hoy `UNKNOWN`/`NOT_READY`** |
| Reversible | No: es un punto de pérdida declarado |
| **Estado** | `DEPENDENCY_PENDING` — HG-02 sin cerrar |

### §G.5 · `IDENTITY_ROLLBACK`

| | |
|---|---|
| Qué es | Devolver la autoridad de identidad de las cuentas creadas en V2 a Firebase |
| Restaura | El acceso de esas personas a un sistema Firebase |
| **NO restaura** | Nada más |
| Evidencia necesaria | Un puente inverso, con equivalencia de identidad verificable y sin transporte de contraseña |
| Reversible | N/A |
| **Estado** | **`NOT_DESIGNED` — y en este marco, `NOT_PROMISED` después del marcador** |

**Por qué no se puede declarar imposible, y tampoco prometer:** no hay evidencia de
que un puente inverso sea técnicamente imposible; lo que hay es evidencia de que
**no existe**, ni en código (A-11) ni en diseño, y de que construirlo exigiría
levantar dos decisiones congeladas. `NOT_DESIGNED` es un estado del trabajo;
`IMPOSSIBLE` sería una afirmación sobre el mundo que nadie ha medido.

---

## §H · `IDENTITY_NO_RETURN_MARKER`

Artefacto **conceptual**. Este gate no lo crea, no lo escribe y no lo firma.

```
IDENTITY_NO_RETURN_MARKER
─────────────────────────────────────────────────────────────
marker_version            IDN-NR-1
timestamp_utc             <YYYY-MM-DDTHH:MM:SSZ>
deployment_id             <el build que sirve identidad Supabase>
changeset_sha             <git sha del árbol desplegado>
supabase_project_ref      uvggszuvxdrdbaaedqyr
identity_provider         SUPABASE
last_rollback_safe_ckpt   <identificador del último punto desde el que
                           un rollback completo es todavía cierto>
new_identity_count        <n>   (se escribe 0 si ninguna alta pública existió)
owner_authorization_ref   <SW-ID de la frase del protocolo>
written_by                <persona>
─────────────────────────────────────────────────────────────
```

**Semántica, que es lo que hace que el artefacto sirva:**

```
M-1  antes de la escritura: ROLLBACK_COMPLETE        (frente + dominio + datos)
M-2  después de la escritura: ROLLBACK_COMPENSATED   (frente + dominio; identidad no)
M-3  el marcador no se puede «desescribir». Una segunda escritura con otro
     contenido es un incidente, no una corrección.
M-4  el marcador NO es la autorización del switch: es la frontera semántica
     que el protocolo consulta para saber qué promesa sigue siendo cierta.
```

**`last_rollback_safe_checkpoint`** apunta al final de `POST_DEPLOY_PRIVATE`: el
último instante en que un `BACKEND_ROLLBACK` (§G.3) todavía no destruiría datos de
usuarios reales. Es el dato que permite a cualquiera comprobar, después, si el orden
correcto se respetó.

**Integración con el protocolo:** el marcador se escribe **después** de
`WINDOW_OPEN` y **antes** de habilitar altas públicas. Si se escribe y la ventana
aborta, el recibo lo registra como `ABORTED` con `marker_written: true` — porque la
promesa ya cambió, aunque no se haya servido nada.

---

## §I · INTEGRACIÓN CON `PUBLIC_SWITCH`

### §I.1 · Efecto sobre `PS-01`…`PS-08`

`DEP-08` **no bloquea un prerrequisito concreto: bloquea la apertura de la ventana**,
que es una precondición anterior a todos ellos. Pero sí hay uno que queda imposible
de cerrar:

| ID | Efecto de `DEP-08` |
|---|---|
| `PS-01` Legal | Ninguno directo. Indirecto: `X-02` (retención de cuentas de la ventana) es parte del marco legal del corte |
| `PS-02` Aceptación UX | **Agravado**: el copy debe explicar que la cuenta es nueva. Sin eso, el corte incumple `D-LAUNCH-04` |
| `PS-03` SEO | Ninguno |
| `PS-04` Redirects | Ninguno |
| `PS-05` Analítica | Ninguno |
| `PS-06` Disponibilidad | Ninguno directo; `health/ready` debería incluir el estado de identidad (§K) |
| **`PS-07` Fallback de incidente** | **BLOQUEADO.** El acto escrito «volver a V1» cubre frente y dominio, **no cubre la identidad**. Con `DEP-08` abierto, `PS-07` no puede cerrarse: no se puede firmar un fallback que no devuelve el acceso a las cuentas creadas |
| `PS-08` Ventana y responsable | **Agravado**: el responsable debe saber que, tras el marcador, hay una categoría de decisión que ya no puede tomar |

```
DEP08_BLOCKS = la apertura de la ventana (todas)
DEP08_MAKES_UNCLOSABLE = PS-07
```

### §I.2 · Efecto sobre los 19 umbrales

De los 19, tres son de clase `AUTH`. Ninguno cambia de estado por `DEP-08`, pero
**cambia lo que significan**:

| Umbral | Estado hoy | Efecto de `DEP-08` |
|---|---|---|
| `RT-A-01` (5xx en las 4 rutas de auth) | `READY` (medible) | **Pierde dientes**: antes del corte esas rutas devuelven 200 con un formulario que no autentica. Un 200 no prueba nada |
| `RT-A-02` (tasa de `AUTH_FAILURES` anómala) | `DEPENDENCY_PENDING` (HG-01B) | Sin cambio; sigue esperando observabilidad |
| `RT-A-03` (token contra otro ref) | `DEPENDENCY_PENDING` (HG-05) | Sin cambio; sigue esperando `health/ready` |

**Extensión del conjunto, declarada y no silenciosa.** El protocolo declara 19
umbrales porque no podía redactar los de identidad sin `DEP-08` resuelto. Este gate
los añade, marcados como pendientes:

| ID | Criterio medible | Estado | Evidencia que lo convierte en `READY` |
|---|---|---|---|
| `RT-ID-01` | Alta pública aceptada sin fila de `profiles` creada | `DEPENDENCY_PENDING` | `profiles_bootstrap` (A2) aplicado y probado en negativo |
| `RT-ID-02` | Cualquier alta nueva que **no** alcanza `eligible` por causa del backend | `DEPENDENCY_PENDING` | A5 aplicado + `onboarding_get_state` devolviendo etapas, verificado por VERDE |
| `RT-ID-03` | Sesión Supabase reanudada sin petición explícita del usuario | `DEPENDENCY_PENDING` | Decisión de sesión entre pestañas y prueba del comportamiento de reanudación (A-10) |
| `RT-ID-04` | Cuenta creada en T1 sin camino de recuperación de acceso | `DEPENDENCY_PENDING` | Recuperación cableada (A-16) **o** procedimiento de compensación escrito y probado |

```
ROLLBACK_THRESHOLDS_TOTAL        = 19 + 4 = 23
UMBRALES_READY                   = 7  (sin cambio)
UMBRALES_DEPENDENCY_PENDING      = 12 + 4 = 16
```

Con 16 de 23 en `DEPENDENCY_PENDING`, el conjunto **sigue sin poder usarse** (§8.1
del protocolo). La conclusión del protocolo no cambia: la ventana no abre.

### §I.3 · Efecto sobre el veredicto

```
PUBLIC_SWITCH_BLOCKED = YES
  porque el acto de identidad está DENTRO de la ventana y su rollback
  no está diseñado. No se declara un rollback que no existe para
  desbloquear un window.
```

---

## §J · HANDOFF TÉCNICO A MORADO — `M-ID-01`

Único handoff. Contiene **solo** lo que NARANJA no puede resolver documentalmente.
No se pide rehacer el análisis ni rediseñar el candidato.

```
GATE_ID        M-ID-01
AGENTE         AGENTE_2_MORADO
MODO           OFFLINE_DESIGN_ONLY
ENTREGABLE     Un documento de respuestas, una por pregunta, cada una con
               categoría: DEMONSTRATED / NOT_DEMONSTRATED / NEEDS_EXPERIMENT.
               No se acepta "sí" o "no" sin evidencia.
PROHIBIDO      ejecutar SQL · tocar Production · tocar QA · crear usuarios ·
               cambiar env · desplegar · leer `auth.users`
```

| ID | Pregunta | Categoría esperada | Por qué NARANJA no puede |
|---|---|---|---|
| `M-M1` | ¿Es factible una convivencia Firebase/Supabase con las restricciones congeladas (`NO_FAKE_IDENTITY_EQUIVALENCE`, `PASSWORD_MIGRATION_FORBIDDEN`)? Qué haría falta, y qué coste | `NEEDS_EXPERIMENT` | Es factibilidad, no política |
| `M-M2` | ¿Puede una sesión de origen Firebase proyectarse en `AuthSession` y qué devolverían `photo.*` e `is_eligible` sin `auth.uid()` de Supabase? | `NEEDS_EXPERIMENT` | Depende del comportamiento del sustrato |
| `M-M3` | `user_already_exists` → `INVALID_INPUT`: ¿existe una forma de dar al usuario una señal útil sin revelar que la cuenta existe? | `DEMONSTRATED` / `NOT_DEMONSTRATED` | Es diseño de contrato de error |
| `M-M4` | Tras un rollback de frente/dominio: ¿los refresh tokens emitidos siguen siendo válidos en servidor? ¿Caducidad? ¿Se pueden revocar en bloque? ¿El build de V2, al volver, reanuda desde `sessionStorage`? | `NEEDS_EXPERIMENT` | Mecánica de GoTrue + adaptador |
| `M-M5` | El reverso de `A8`: ¿hace `DROP` de las tablas creadas? ¿Puede rediseñarse para **preservar** datos de la ventana? | `DEMONSTRATED` (leyendo el diseño) / `NEEDS_EXPERIMENT` | Es el punto que decide D-4 (§D.4) |
| `M-M6` | El guard `a52_freeze_block_profile_insert`: ¿bloquea el alta entera o deja un `auth.users` huérfano sin `profiles`? | `NEEDS_EXPERIMENT` | Comportamiento transaccional del trigger |
| `M-M7` | Las filas de `profiles` creadas por altas de V2, ¿aparecen en superficies de V1 (que lee `profiles` anónimamente)? | `NEEDS_EXPERIMENT` | Comportamiento de V1, no de V2 |
| `M-M8` | Implementación del marcador: ¿de dónde sale `new_identity_count` de forma fiable, y cómo se hace la escritura a prueba de manipulación? | `DEMONSTRATED` | Diseño de artefacto |

```
MORADO_TECHNICAL_HANDOFF = READY
PREGUNTAS = 8   ·   PEDIDAS_NUEVAS_DE_DISEÑO = 0
```

---

## §K · CRITERIO DE VERIFICACIÓN INDEPENDIENTE — VERDE

Todo en entorno desechable. Nada en Production. Nada se ejecuta en este gate.

| ID | Qué debe probar VERDE | Pasa si | Prueba negativa obligatoria |
|---|---|---|---|
| `V-ID-1` | Alta completa de una identidad nueva | Llega a `eligible` con perfil, sin intervención manual | Alta sin `profiles_bootstrap` ⇒ debe fallar de forma explícita, no silenciosa |
| `V-ID-2` | Rollback de frente con una cuenta de T1 vivo | V1 sirve; la cuenta existe; **el acceso se pierde de forma limpiamente explicable** | Confirmar que el token no se revoca solo (§D.3) |
| `V-ID-3` | Reanudación silenciosa al volver a V2 | Se comporta como se declaró en `RT-ID-03`, no como salga | Sesión revocada ⇒ no se reanuda |
| `V-ID-4` | Recuperación de acceso | Funciona para una cuenta creada en la ventana | Sin recuperación ⇒ el check falla; no se aprueba «porque no se probó» |
| `V-ID-5` | Reverso de `A8` sobre datos de la ventana | Preserva lo declarado; si destruye, lo declara y VERDE lo rechaza | Ejecutar el reverso con filas de prueba y comprobar que no desaparecen |
| `V-ID-6` | Marcador | Se escribe una vez, con los campos completos, y su contenido resiste una revisión posterior | Campo ausente ⇒ marcador inválido |
| `V-ID-7` | `O-01` intacto | 0 lecturas, 0 escrituras, 0 logins sobre las 4 cuentas | Cualquier intento debe ser imposible por diseño, no por disciplina |
| `V-ID-8` | Colisión de correo | Devuelve el error declarado y el soporte tiene una respuesta escrita | Debe probarse contra una cuenta de prueba **creada para esto**, nunca contra las preexistentes |

```
VERDE_VERIFICATION_HANDOFF = READY
CHECKS = 8   ·   TODOS CON PRUEBA NEGATIVA
```

---

## §L · RECOMENDACIÓN DE RELEASE

Separación obligatoria entre lo que NARANJA opina de producto y lo que está
demostrado de técnica.

```
PRODUCT_RECOMMENDATION  = MODEL_C  (CONDITIONAL)
TECHNICAL_FEASIBILITY   = UNCONFIRMED
```

**Por qué C y no B:** B y C cortan igual y aceptan la misma frontera. La diferencia
es qué se promete después. B no promete nada y deja una masa de personas sin acceso
ni explicación; C promete conservación y devolución, que es lo único que se puede
prometer honestamente cuando el retorno literal no existe. **C no cuesta más en el
corte**; cuesta un procedimiento.

**Por qué no A:** necesita una capacidad no demostrada (M-M1), choca con tres
decisiones congeladas y no resuelve el problema que parece resolver — el usuario
legacy sigue sin sesión útil en V2.

**Por qué es CONDITIONAL y no una recomendación limpia:** C depende de cuatro cosas
que hoy no existen:

```
1. el reverso de A8 que preserve (§D.4, M-M5)
2. la recuperación de acceso cableada (A-16)
3. el plazo de retención de las cuentas de la ventana (X-02, legal)
4. el canal de soporte (S-01, hoy pendiente)
```

Sin las cuatro, C es B con un documento que promete cosas.

**Y una condición adicional que pertenece al orden, no al modelo:** el punto de no
retorno debe colocarse **después** de que el rollback de backend deje de estar
disponible. Es decir, el switch público se abre cuando ya no hace falta revertir el
esquema. Eso no es una preferencia: es lo que impide que un rollback de esquema
destruya los datos de la ventana.

---

## §M · UNKNOWNS RESTANTES

| ID | Unknown | Tipo | Quién lo cierra |
|---|---|---|---|
| `U-1` | `COEXISTENCE_FEASIBILITY` | Técnico | MORADO (`M-M1`) |
| `U-2` | Si una sesión Firebase puede producir una sesión V2 utilizable | Técnico | MORADO (`M-M2`) |
| `U-3` | Revocación y caducidad de refresh tokens tras un rollback | Técnico | MORADO (`M-M4`) |
| `U-4` | Si el reverso de `A8` destruye o preserva datos de la ventana | Técnico | MORADO (`M-M5`) |
| `U-5` | Comportamiento transaccional del guard de freeze | Técnico | MORADO (`M-M6`) |
| `U-6` | Si `profiles` creados en V2 aparecen en superficies de V1 | Técnico | MORADO (`M-M7`) |
| `U-7` | Plazo de retención de las cuentas creadas en la ventana | Legal | counsel (`X-02`) |
| `U-8` | Cuántas cuentas creará T1 | Operativo | Owner + `O-04` + duración de ventana |
| `U-9` | Si las 4 cuentas preexistentes son 2 email + 2 anónimas | Dato | Owner, leyendo su panel (O-01) |
| `U-10` | Canal de soporte para quien no puede entrar | Producto | Owner (`S-01`) |

```
OPEN_UNKNOWNS = 10      (6 técnicos · 1 legal · 1 operativo · 1 dato · 1 producto)
DELOS CUALES BLOQUEAN EL MARCO = 1  (U-4: decide si D-4 se sostiene)
```

---

## §N · Salida

```
GATE                                     = V2_IDENTITY_CUTOVER_ROLLBACK_AND_NO_RETURN_DECISION_FRAMEWORK_R1

IDENTITY_MODELS_EVALUATED                = 3        (A · B · C)
MODEL_D_NOT_ADMITTED                     = YES      (0 evidencias que lo justifiquen)
MODEL_EXCLUDED_BY_OWNER_DECISION         = 1        (contrato reescrito para Firebase)

D1_COEXISTENCE                           = UNKNOWN_TECHNICAL_VALIDATION_REQUIRED
D2_NO_RETURN_POINT                       = DEFINED
D3_NEW_IDENTITY_ON_ROLLBACK              = DEFINED
D4_ASSOCIATED_DATA_ON_ROLLBACK           = DEFINED
D5_ROLLBACK_DECISION_AUTHORITY           = DEFINED

ROLLBACK_TYPES_SEPARATED                 = 5        (FRONTEND · DOMAIN · BACKEND · DATABASE · IDENTITY)
IDENTITY_ROLLBACK_DESIGNED               = NO       (NOT_DESIGNED; NO_PROMISED tras el marcador)

IDENTITY_NO_RETURN_MARKER                = DEFINED  (artefacto conceptual; no creado, no firmado)

DEP08_BLOCKS_PS                          = PS-07 (imposible de cerrar) + apertura de la ventana
ROLLBACK_THRESHOLDS_TOTAL                = 23       (19 del protocolo + 4 de identidad, extensión declarada)
UMBRALES_READY                           = 7 / 23
UMBRALES_DEPENDENCY_PENDING              = 16 / 23

MORADO_TECHNICAL_HANDOFF                 = READY    (M-ID-01 · 8 preguntas)
VERDE_VERIFICATION_HANDOFF               = READY    (8 checks · todos con prueba negativa)

PRODUCT_RECOMMENDATION                   = MODEL_C  (CONDITIONAL)
TECHNICAL_FEASIBILITY                    = UNCONFIRMED
PUBLIC_SWITCH_BLOCKED                    = YES      (DEP-08)

OPEN_UNKNOWNS                            = 10
IDENTITY_ROLLBACK_STATUS                 = DESIGN_FRAMEWORK_READY

CODE_CHANGED                             = NO
APPROVED_CHANGED                         = NO
FIREBASE_CHANGED                         = NO
SUPABASE_CHANGED                         = NO
PRODUCTION_CHANGED                       = NO
SQL_EXECUTED                             = NO
AUTH_USERS_CHANGED                       = 0
QA_MUTATIONS                             = 0
DEPLOY                                   = NO
```

### §N.1 · Lo que este marco deja dicho

**Dicho:** «volver atrás» no es una cosa, son cinco, y ninguna devuelve la
identidad. El punto de no retorno no está en el despliegue sino en la primera alta
pública real, y por eso el rollback de esquema tiene que dejar de estar disponible
**antes** de que ese punto se abra — si no, revertir el backend destruiría los datos
de los usuarios de la ventana, incluidos sus recibos legales. De los tres modelos,
el que se recomienda es el que no necesita ninguna capacidad no demostrada, y aun
así es condicional porque le faltan cuatro piezas.

**Y lo que deja abierto, sin disimularlo:** si Firebase y Supabase pueden convivir no
se sabe — el puente no existe, y que el diseño lo prohíba es una decisión de
gobierno, no un hallazgo técnico. Se traslada a MORADO como ocho preguntas con
categoría, no como tarea de rediseño.

```
VEREDICTO: V2_IDENTITY_CUTOVER_ROLLBACK_AND_NO_RETURN_DECISION_FRAMEWORK_READY
```

**STOP.**

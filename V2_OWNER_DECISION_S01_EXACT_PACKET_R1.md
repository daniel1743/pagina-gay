# V2 · PACKET EXACTO DE DECISIÓN DEL OWNER — `SUP-NOLOGIN-01` (alias `S-01`)

**Gate:** `V2_OWNER_DECISION_S01_EXACT_PACKET_R1`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / OWNER DECISION FACILITATOR
**Modo:** `DOCUMENTATION_ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Input:** `V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_R1.md` (`S-01`, `PENDING_OWNER_DECISION`, único `OWNER_ACTIONS_REQUIRED_NOW`)

```
UNA sola decisión. No se toma aquí. No se recomienda sin consecuencias.
```

---

## §0 · Identidad de la decisión

### §0.1 · Resolución de colisión

`S-01` significa **dos cosas** en este repositorio, y una tercera casi:

| Significado | Dónde |
|---|---|
| **Decisión de soporte**: ¿hay canal para quien no puede iniciar sesión? | packet de soporte; registro maestro |
| **Humo 1** del runbook de lanzamiento (`S-01…S-12`) | `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1.md` |
| `OD-S1` — **cobertura** del soporte (¿quién atiende y en qué horario?) | `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_OD_S1_S8_R1.md` |

Por eso:

```
CANONICAL_DECISION_ID = SUP-NOLOGIN-01
LEGACY_ALIAS          = S-01
HISTORICAL_DOCS_CHANGED = NO
```

El ID canónico no colisiona con `S-01` (humo), `OD-S1` (cobertura), `D-SUP-01`/`D-SUP-02`
(cerradas), `F-S-01` (tarea de frontend) ni `S-1` (límite de tasa del asistente).
Los documentos históricos **no se tocan**: `S-01` sigue leyéndose así en ellos.

### §0.2 · Los siete campos pedidos

| Campo | Valor |
|---|---|
| `S-01_DOMAIN` | **Soporte / acceso** — política de producto, no una feature |
| `S-01_DESCRIPTION` | ¿Se acepta lanzar sin canal de contacto para quien **no puede iniciar sesión**, con `/faq` como única salida, o se abre un canal? |
| `S-01_CURRENT_BEHAVIOR` | Quien no puede entrar ve el panel del gate y, en cinco estados bloqueantes, un enlace a `/faq`. `/recuperar` existe pero **falla cerrado**. Ningún correo, formulario ni buzón. `/soporte` declara el hueco por escrito |
| `S-01_CURRENT_PRODUCT_STATE` | **La opción A está aplicada a medias**: la mitad `/faq` es real; la mitad «usa recuperación de contraseña» **no funciona en V2** (`auth.requestRecovery`: `available: false`) |
| `S-01_WHY_OWNER_DECISION_REQUIRED_NOW` | Es la única del registro cuyo contenido ya está **publicado en pantalla**: el producto declara una carencia que ningún documento del owner respalda. Y `D-SUP-02` prohíbe la alternativa obvia, así que un agente no puede ratificarla |
| `S-01_WHAT_DEPENDS_ON_IT` | (1) el copy de los cinco estados bloqueantes; (2) el párrafo de `/soporte` que declara el hueco; (3) `R-14` «canal de contacto operativo», **BLOCKED**; (4) la entrada «Ayuda y soporte» de `/faq`; (5) la promesa de `OD-S1` de no anunciar horarios |
| `S-01_BLOCKS` | **Nada.** Ni Production ni `PUBLIC_SWITCH` |

> **Frontera con `OD-S1`.** «¿Quién atiende el soporte y en qué horario?» es **otra**
> decisión y **no entra** en esta pregunta. Se nombra aquí sólo para que no se mezcle.

---

## §1 · Evidencia actual

Sólo lo medido. Cada fila dice también **qué no prueba**.

| # | `SOURCE` | `WHAT_IT_PROVES` | `WHAT_IT_DOES_NOT_PROVE` |
|---|---|---|---|
| E1 | `src/components/v2/HelpExit.tsx:18-20` | La única salida de ayuda apunta a `/faq` y **no** promete ticket ni correo | Que `/faq` responda a quien no puede entrar |
| E2 | Montajes: `EligibilityGate.tsx:94` · `incorporacion/index.tsx:76` · `incorporacion/foto.tsx:54` | Cubre los **cinco** estados bloqueantes, incluido «sin sesión» | Cobertura fuera de esas tres superficies |
| E3 | `src/components/v2/layout/InformationalSupportLayout.tsx:46` | La app **declara el hueco** por escrito: «no hay un canal de contacto alternativo disponible aquí» | Que esa frase llegue a quien no tiene sesión: requiere `bootstrap`, y `signed_out` es redirigido a `/entrar` |
| E4 | `src/contracts/capabilities.json` — sin `support.*` ni `ticket.*` | No existe **ninguna operación** de ticket: no hay nada que activar | Si el soporte debe existir en P0 (eso es la decisión) |
| E5 | `capabilities.json` → `auth.requestRecovery` / `completeRecovery`: `AVAILABLE_AFTER_BOUNDED_FIX`, `available: false`, `BACKEND_NOT_READY` | **La recuperación de contraseña no funciona en V2.** `/recuperar` se pinta y su envío devuelve fallo | Que el arreglo sea grande (el contrato ya lo acota) ni que V1 carezca de recuperación |
| E6 | `src/routes/recuperar.tsx` + `AuthForms.tsx:232` | La pantalla existe; al enviar, `ports.invoke('auth.requestRecovery')` y muestra alerta de fallo | Que alguien encuentre esa pantalla desde el punto donde se atasca |
| E7 | `src/v2/preserved-content.ts` → bloque `/faq`: **10 preguntas** | Ninguna trata «no puedo entrar», contraseña o acceso. Sí hay un enlace a `/soporte` | Que la persona no encuentre nada útil (privacidad, moderación, coste) |
| E8 | `src/test/support-preonboarding.test.tsx` (18 casos) | La postura es **deliberada y vigilada**: falla el test si el panel promete ticket o nombra un correo | Que esa postura sea la del owner |
| E9 | `V2_SUPPORT_PREONBOARDING_ACCESS_FRONTEND_FIX_R1.md:86` | El canal para quien no puede iniciar sesión sigue explícitamente **pendiente del owner** | Qué opción quiere |
| E10 | `D-SUP-02` (packet de soporte §0) | Publicar un correo **está cerrado como decisión**: prohibido hasta que el buzón exista y esté monitoreado | Que un buzón no vaya a existir nunca |
| E11 | Registro maestro §8 | `SUP-NOLOGIN-01` = `PENDING_OWNER_DECISION`; único `OWNER_ACTIONS_REQUIRED_NOW` | — |

### §1.1 · Lo que la evidencia **corrige** de los documentos previos

El packet de soporte describe la opción A como «es lo que YA está implementado».
Medido hoy: **la mitad**. El enlace a `/faq` es real; «dirige a recuperación de
contraseña» **no se cumple en V2**, porque `auth.requestRecovery` está
`BACKEND_NOT_READY` y `/faq` no tiene una sola pregunta sobre acceso. Elegir A no
cierra el caso: lo **declara**. La diferencia importa para escribir el copy, y por eso
consta como dependencia técnica en §3.

> Hallazgo lateral, no de esta decisión: el archivo llamado
> `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_OD_S1_S8_R1.md` **no contiene decisiones
> del owner**. Contiene ocho `PREGUNTA` + `RECOMENDACIÓN` sin respuesta registrada.
> No se corrige aquí —no es el alcance de este gate— pero no debe leerse como un
> acto del owner.

---

## §2 · Comportamiento actual, en lenguaje normal

**¿Qué ve hoy el usuario que no puede entrar?**

Llega a la app. El gate le dice, según el caso: «Necesitas una cuenta para entrar»,
o «Esto no está disponible por ahora». Debajo hay una línea: *«¿Necesitas ayuda?
Preguntas frecuentes»*. Si la pulsa, abre `/faq`: diez preguntas sobre privacidad,
precio, moderación, anuncios y borrado de cuenta. **Ninguna** le dice qué hacer con
su contraseña.

Si en cambio escribe `/soporte` con sesión a medias (cuenta creada, incorporación
incompleta), ve una pantalla que explica qué está habilitado y termina diciendo:
*«Esta pantalla sólo explica. El envío de mensajes de soporte todavía no está
habilitado y no hay un canal de contacto alternativo disponible aquí.»*

Si prueba `/recuperar`, encuentra un formulario de correo que dice «Te enviaremos un
enlace para crear una nueva contraseña». Al enviarlo, **recibe un error**: la
operación no está disponible en V2.

**¿Qué ocurre si no se decide nada?**

Nada se rompe y nada se desbloquea. El producto sigue publicando una carencia —y una
promesa rota en `/recuperar`— sin que conste que alguien lo haya aceptado. Es la
razón por la que esta es la única decisión con `CAN_WAIT = NO`: no por bloqueo, sino
porque **la postura ya está en pantalla**.

**¿Existe una función real o sólo UI?** Sólo UI. `capabilities.json` no declara
`support.*` ni `ticket.*`: no hay nada que activar ni encender.

**¿Está fail-closed?** Sí, y doblemente. El bypass informativo exige
`status === 'bootstrap'` y la igualdad exacta con el route id `/_app/soporte/`;
`/soporte/nuevo` y `/soporte/$ticketId` quedan fuera. Y toda operación de ticket
devuelve `ok: false`. El fallo cerrado **no** es la decisión: es la implementación.

**¿Bloquea Production?** `NO`. **¿Bloquea `PUBLIC_SWITCH`?** `NO`.

> Bloqueador técnico **independiente** y no decidible por el owner: `C-06`
> (SMTP + allowlist) deja la recuperación de contraseña sin cablear. Existe con o sin
> esta decisión, y no la convierte en bloqueante de release.

---

## §3 · Opciones reales

### `OPTION A` — Aceptar el hueco y decirlo

| Campo | Valor |
|---|---|
| `QUÉ CAMBIA` | Nada en el código de producto. El owner **ratifica** la política: quien no puede iniciar sesión no tiene canal, y el producto lo dice donde la persona se atasca |
| `BENEFICIO` | Honestidad verificable; cero infraestructura nueva; cero PII nueva; el hueco queda escrito y medible en lugar de escondido |
| `RIESGO` | Una persona atrapada se queda sin salida. Hoy lo único que encuentra es un FAQ que no habla de su caso, y una pantalla de recuperación que falla |
| `COSTE/COMPLEJIDAD` | **Cero backend.** Copy: una línea en `/faq` («si no puedes entrar…») y, si se quiere, ajustar el enlace. `REQUIRES_BOUNDED_IMPLEMENTATION` **sólo** para la mitad de recuperación |
| `REVERSIBLE` | `YES` — es una política y un texto; se cambia con un commit |
| `BLOCKS_RELEASE` | `NO` |
| `STATUS` | `PARTIALLY_IMPLEMENTED` — ver §1.1. La mitad `/faq` existe; la mitad recuperación no |

### `OPTION B` — Formulario público + correo de contacto

| Campo | Valor |
|---|---|
| `QUÉ CAMBIA` | Aparece un segundo canal, fuera de la cuenta: un formulario que recoge un correo de alguien cuya identidad **no se ha verificado**, y un buzón que responde |
| `BENEFICIO` | Cubre el caso por completo; nadie se queda sin salida |
| `RIESGO` | PII nueva con identidad no verificada y retención sin clase definida; spam sin autoría; y el riesgo mayor: alguien escribe a un buzón que nadie atiende y concluye que el producto lo ignoró |
| `COSTE/COMPLEJIDAD` | **Alto.** Buzón verificado y monitoreado (condición de `D-SUP-02`), decisión de quién responde (`OD-S1`), plazo de conservación de esa PII (materia de consejo), anti-abuso, y copy de plazos que hoy nadie puede cumplir |
| `REVERSIBLE` | `YES` para el formulario; `NO` para los correos ya recibidos |
| `BLOCKS_RELEASE` | `NO` |
| `STATUS` | `REQUIRES_IMPLEMENTATION` — no existe ninguna pieza |

### `OPTION C` — Publicar un correo ahora

```
NOT_OFFERED — cerrada por D-SUP-02 (prohibido publicar correo hasta verificar buzón)
```

No se presenta como opción: reabrirla sería revisar una decisión ya tomada, y este
gate no lo hace.

```
OPTIONS_AVAILABLE = 2   (A, B)
```

---

## §4 · Recomendación

### §4.1 · `PRODUCT_RECOMMENDATION = A`

Cuatro razones, ninguna técnica:

1. **La alternativa ya está prohibida por el propio owner.** `D-SUP-02` no admite
   publicar un correo sin buzón verificado. B no esquiva esa condición: la arrastra.
2. **B no es una pantalla, es un segundo producto.** Un formulario público obliga a
   decidir quién responde, con qué identidad se verifica a una persona que no puede
   autenticarse, qué se conserva y por cuánto tiempo. Ninguna de esas tres cosas está
   decidida, y dos son materia de consejo.
3. **Una promesa sin buzón es peor que la ausencia.** Es exactamente el fallo que
   `D-SUP-02` existe para evitar. Y hoy ya hay una promesa rota del mismo tipo:
   `/recuperar` anuncia un enlace que no llega.
4. **El hueco se puede nombrar sin dramatizarlo.** «Si no puedes entrar, hoy no hay
   canal» es una frase corta y verdadera. Fingir que existe cuesta más.

### §4.2 · `TECHNICAL_IMPLEMENTATION` — separado, y no es una decisión

Esto **no** forma parte de la pregunta y **no** se le pide al owner:

| Pieza | De quién | Estado |
|---|---|---|
| Una pregunta en `/faq` sobre no poder entrar | CIAN (copy) | propuesta |
| Copy coherente en el/los cinco puntos bloqueantes | CIAN | propuesta |
| Cablear `auth.requestRecovery` (`C-06`: SMTP + allowlist) | MORADO / CIAN | `WORK_REQUIRED` |
| Mientras no exista: `/recuperar` no debe **prometer** un enlace que no llega | CIAN | propuesta |

> La tercera fila es la que hace que A signifique algo. Si A se elige y `C-06` no se
> cierra, la persona sigue sin salida — pero al menos el producto no mentirá dos
> veces. **Se recomienda A con la cuarta fila hecha primero.**

---

## §5 · La pregunta al owner

Una sola. Sin códigos internos. Se contesta con una letra.

> **Hoy, si alguien no puede iniciar sesión —olvidó su contraseña, perdió el correo o
> su cuenta quedó bloqueada— no tiene a quién escribir; Chactivo sólo le muestra las
> preguntas frecuentes. Para el lanzamiento hay dos caminos:**
>
> **A) Aceptar ese hueco y decirlo con claridad** donde la persona se atasca: nadie se
> lleva la impresión de que puede escribir cuando no puede, y el producto reconoce una
> carencia en lugar de esconderla.
>
> **B) Abrir un formulario público** donde esa persona deje un correo, sabiendo que
> eso exige un buzón verificado y vigilado, alguien que responda, y una política de
> conservación para datos de una persona cuya identidad no hemos comprobado.
>
> **¿Cuál prefieres: A o B?**

```
READY_TO_ASK_OWNER = YES
```

---

## §6 · No bundling

Fuera de esta pregunta, explícitamente:

| Excluido | Estado |
|---|---|
| Modelo de identidad / coexistencia Firebase | `TECHNICAL_VALIDATION_REQUIRED_FIRST` |
| Contención de Firebase Hosting | `TECHNICAL_VALIDATION_REQUIRED_FIRST` |
| Receta de blur / motor de derivado | `ENGINEERING_DECISION` |
| Política de PII de observabilidad (`OBS-01`) | `TECHNICAL_VALIDATION_REQUIRED_FIRST` |
| Legal / consejo (`LC-01…05`) | `COUNSEL_DECISION_REQUIRED` |
| Vercel / dominio / `PUBLIC_SWITCH` | `OWNER_EXECUTION_AUTHORIZATION_LATER` |
| SQL de Production | `OWNER_EXECUTION_AUTHORIZATION_LATER` |
| `OD-S1` — cobertura y horario del soporte | **fuera**: otra decisión, y no bloquea código |

```
BUNDLED_ITEMS = 0
```

---

## §7 · Qué ocurre después

### `IF A`

```
NEXT_OWNER   = none para SUP-NOLOGIN-01
NEXT_AGENT   = CIAN — copy de las preguntas frecuentes + ajuste de los cinco puntos
               CIAN/MORADO — C-06: cablear auth.requestRecovery (WORK_REQUIRED)
GATE         = V2_SUPPORT_NOLOGIN_COPY_AND_RECOVERY_EXIT_R1   (propuesta, DOCUMENTATION_ONLY)
REGISTER     = SUP-NOLOGIN-01 → DECIDED_OWNER
               OWNER_ACTIONS_REQUIRED_NOW → 0
PRODUCTION   = ninguna mutación; sin SQL; sin deploy
```

### `IF B`

```
NEXT_OWNER   = none para SUP-NOLOGIN-01, pero ABRE tres asuntos nuevos:
               · buzón verificado y monitoreado (condición de D-SUP-02)
               · quién responde y en qué horario  (esto sí toca OD-S1)
               · plazo de conservación de la PII de contacto → COUNSEL (junto a LC-01)
NEXT_AGENT   = NARANJA — proposal-only del segundo canal, sin implementar
GATE         = V2_SUPPORT_PUBLIC_CONTACT_CHANNEL_PROPOSAL_R1   (propuesta)
REGISTER     = SUP-NOLOGIN-01 → DECIDED_OWNER
               OWNER_DECISION_ITEMS +3 · COUNSEL_ITEMS +1
PRODUCTION   = ninguna; y **ningún copy puede prometer el canal** hasta que exista
```

### `IF C`

```
NO DISPONIBLE — D-SUP-02 cerrada. Si el owner la pidiera, sería una revisión de
decisión cerrada, no la respuesta a esta pregunta.
```

### `IF NOT DECIDED`

```
Nada se bloquea. La postura sigue publicada sin respaldo, y /recuperar sigue
prometiendo un enlace que no llega. No es un bloqueo: es una deuda.
```

---

## §8 · No mutaciones

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO
SQL_EXECUTED       = NO
FIREBASE_CHANGED   = NO
SUPABASE_CHANGED   = NO
VERCEL_CHANGED     = NO
OWNER_SIGNED_FOR   = NO
```

---

## §9 · Salida

```
CANONICAL_DECISION_ID =
  SUP-NOLOGIN-01

LEGACY_ALIAS =
  S-01

DECISION_DOMAIN =
  SOPORTE / ACCESO (política de producto; no es una feature pendiente)

OWNER_DECISION_REQUIRED_NOW =
  YES

OPTIONS_AVAILABLE =
  2   (A · B)   — C cerrada por D-SUP-02, no se ofrece

PRODUCT_RECOMMENDATION =
  A

TECHNICAL_DEPENDENCY =
  YES, acotada a la mitad de recuperación:
  auth.requestRecovery = AVAILABLE_AFTER_BOUNDED_FIX / BACKEND_NOT_READY (C-06).
  La mitad /faq de A no tiene dependencia técnica.

BLOCKS_PRODUCTION =
  NO

BLOCKS_PUBLIC_SWITCH =
  NO

OWNER_QUESTION =
  «Hoy, si alguien no puede iniciar sesión —olvidó su contraseña, perdió el correo o
  su cuenta quedó bloqueada— no tiene a quién escribir; Chactivo sólo le muestra las
  preguntas frecuentes. Para el lanzamiento hay dos caminos: A) aceptar ese hueco y
  decirlo con claridad donde la persona se atasca, sin que nadie crea que puede
  escribir cuando no puede; o B) abrir un formulario público donde esa persona deje
  un correo, sabiendo que eso exige un buzón verificado y vigilado, alguien que
  responda, y una política de conservación para datos de una persona cuya identidad
  no hemos comprobado. ¿Cuál prefieres: A o B?»

READY_TO_ASK_OWNER =
  YES

BUNDLED_ITEMS =
  0

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

```
VEREDICTO: V2_OWNER_DECISION_S01_EXACT_PACKET_READY
```

**STOP.**

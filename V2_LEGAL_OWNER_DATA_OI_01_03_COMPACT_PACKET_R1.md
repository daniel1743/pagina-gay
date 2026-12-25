# V2 · DATOS DEL OWNER `OI-01…OI-03` — PAQUETE COMPACTO (R1)

**Gate:** `V2_LEGAL_OWNER_DATA_OI_01_03_COMPACT_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL GOVERNANCE / OWNER DATA
**Modo:** `DOCUMENTATION ONLY / READ_ONLY` · **Fecha:** 2026-10-29

```
NO SQL. NO backend. NO Production. NO deploy.
NO textos legales modificados. NINGÚN DATO DEL OWNER INVENTADO.
```

```
OI_01_IDENTIFIED                  = YES
OI_02_IDENTIFIED                  = YES
OI_03_IDENTIFIED                  = YES
OWNER_DATA_REQUIRED               = 3
CONTRADICTIONS_FOUND              = 2
PUBLIC_OWNER_DATA_FIELDS          = 3
INTERNAL_ONLY_FIELDS              = 0
LEGAL_COUNSEL_REVIEW_REQUIRED     = YES
OWNER_DECISIONS_REQUIRED          = 0
LEGAL_READY                       = NO   (hay revisión jurídica pendiente)
```

**Qué es este documento:** los tres datos que faltan, con su archivo y su línea, más
el bloque para pegarlos. **No** toma decisiones legales, **no** elige entre fuentes
en conflicto y **no** rellena ni un campo.

---

## §0 · Fuente canónica de cada dato

Tres documentos describen los `OI`. Los tres se citan; **el vigente es el de
2026-10-29**.

| OI | DEFINICIÓN VIGENTE | `SOURCE_FILE` | `SOURCE_LINE` | `CURRENT_STATUS` |
|---|---|---|---|---|
| `OI-01` | Sujeto responsable: denominación, forma jurídica, domicilio, identificación fiscal | `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | `197` | **`PENDING`** |
| `OI-02` | Proveedores reales y ubicación: hosting, base de datos, storage, correo transaccional, avisos/notificaciones si aplica | *ídem* | `198` | **`PENDING`** |
| `OI-03` | Canal publicable y monitoreado para privacidad, derechos y legal | *ídem* | `199` | **`BLOCKED`** por `D-SUP-02` |

**Corroboración independiente en el mismo día:** `V2_LEGAL_PACKAGE_CONSOLIDATED_R1.md:2087-2089`
(misma redacción, `PENDING / PENDING / BLOCKED`) y `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md:286-293`
(qué apartado consume cada uno). El consolidado vigente, `V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md:294-302`,
lista los ocho bloques afectados sin redefinir los datos.

**Para qué se usa cada uno y dónde se inserta** (`V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md:286-293`):

| OI | Documento y apartado | Qué queda sin redactar |
|---|---|---|
| `OI-01` | `B1` Términos §1 y **§16** · `B2` Privacidad §1 · decisión `D-LEG-02` | «Quiénes somos», la cláusula entera de ley aplicable y el responsable del tratamiento |
| `OI-02` | `B2` §4.3 Proveedores · `LR-09` | Hosting, base, storage, correo transaccional, avisos — y toda afirmación sobre transferencias internacionales |
| `OI-03` | `B1` §18 · `B2` §14 y §8.2 · `B3` Normas §14 · `LR-08` | Todos los apartados de contacto y el procedimiento de ejercicio de derechos |

---

## §1 · Contradicciones — `CONTRADICTION_FOUND = YES`

No se elige ganador. Se reportan las dos y se explica qué resuelve el conflicto sin
decidir por nadie.

### C-1 · `OI-01` incluye «contacto» en una fuente y no en la otra

| Fuente | Texto |
|---|---|
| `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md:428` (2026-10-28) | «Responsable legal: nombre, forma jurídica, domicilio **y contacto**» |
| `V2_LEGAL_OWNER_DECISION_PACKET_R1.md:197` (2026-10-29) | «denominación, forma jurídica, domicilio, **identificación fiscal**» — el contacto se movió a `OI-03` |

**Diferencia real:** un documento mete el contacto en `OI-01`; el otro lo separa en
`OI-03`. **No se decide cuál gana.** Se resuelve pidiendo el contacto **una sola vez**
(queda en `OI-03`) y la identificación fiscal en `OI-01`: así ambos quedan satisfechos
y el owner no responde lo mismo dos veces.

### C-2 · `OI-02` enumera proveedores distintos

| Fuente | Texto |
|---|---|
| `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md:429` | «hosting, base de datos, correo transaccional y, **si procede, procesado de imagen**» |
| `V2_LEGAL_OWNER_DECISION_PACKET_R1.md:198` | «hosting, base de datos, **storage**, correo transaccional, **avisos/notificaciones si aplica**» |

**Diferencia real:** una fuente incluye procesado de imagen y omite storage/avisos; la
otra al revés. **No se decide cuál gana.** Se resuelve con la **unión**: se pide la
lista completa de quien trate datos, y el owner marca «no aplica» donde no exista.
Es la lectura que no puede dejar un encargado fuera de la política de privacidad.

### Nota de conteo (no es contradicción de datos)

`V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md:345` (y `:692`, `:722`) y
`V2_LEGAL_OWNER_DECISION_PACKET_R1.md:248` dicen **«8 bloques en 4 documentos»**.
Medido en los borradores: **8 bloques en 3 archivos** — `B1` 3 (`§1`, `§16`, `§18`),
`B2` 4 (`§1`, `§4.3`, `§8.2`, `§14`), `B3` 1 (`§14`). El cuarto del paquete es `B4`
—`V2_SAFETY_OFF_PLATFORM_DRAFT_R1`— y declara **`BLOCKED_BY_OWNER_DATA = 0`**
(`V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md:2285`). Así que «4 documentos» cuenta un
documento que aporta cero bloques. **El número de datos no cambia: tres.**

---

## §2 · Qué NO se pide

Deliberadamente fuera del bloque de §6, porque las fuentes no lo exigen:

| NO SE PIDE | MOTIVO |
|---|---|
| Teléfono | **Cero apariciones** de «teléfono» en los tres borradores y en el consolidado |
| Delegado de protección de datos / DPO | **Cero apariciones** de «delegado de protección» o «DPO» |
| RUT ni ningún identificador nacional concreto | La fuente dice «identificación fiscal», que depende del país de constitución. **No se asume Chile** |
| Nombres de proveedores candidatos | Serían inferencia. El paquete no propone ninguno, ni siquiera como sugerencia |
| Contratos, encargos de tratamiento, facturas, credenciales o claves | Nada de eso se publica y nada de eso se redacta aquí |
| Datos personales del owner más allá de su identidad legal | No se piden |

---

## §3 · `PUBLIC_LEGAL_DATA` vs `INTERNAL_ONLY_DATA`

Los tres se **publican**. Es la consecuencia de dónde caen, no una preferencia.

| OI | Se publica | Dónde aparece publicado |
|---|---|---|
| `OI-01` | **`YES`** | Términos §1 y §16 · Privacidad §1 — páginas públicas |
| `OI-02` | **`YES`** | Privacidad §4.3 — la lista de encargados y su ubicación es texto público |
| `OI-03` | **`YES`** | Términos §18 · Privacidad §14 y §8.2 · Normas §14 |

```
PUBLIC_OWNER_DATA_FIELDS = 3
INTERNAL_ONLY_FIELDS     = 0   (para estos tres; un contrato de encargo sería interno,
                                pero no se pide)
```

> **Advertencia que no decide nada, y que el owner debe ver antes de responder.** Si el
> responsable es una **persona natural**, publicar domicilio e identificación fiscal
> publica datos personales suyos en un sitio indexable. Las fuentes exigen publicar la
> identificación del prestador; **no** exigen que el prestador sea una persona natural.
> Qué estructura use el responsable no es una decisión de este paquete.

---

## §4 · Documentos que siguen bloqueados

**No se afirma `LEGAL_READY`.** Ocho bloques siguen marcados `BLOCKED_BY_OWNER_DATA` y
los textos son borradores `v0.2` con marcas `[[LEGAL_REVIEW: …]]` abiertas.

| Documento | Apartados bloqueados | Por |
|---|---|---|
| `V2_TERMS_OF_USE_DRAFT_R1.md` (`B1`) | `§1` (línea 32), `§16` (336), `§18` (362) | `OI-01`, `OI-03` |
| `V2_PRIVACY_POLICY_DRAFT_R1.md` (`B2`) | `§1` (30), `§4.3` (77), `§8.2` (447), `§14` (537) | `OI-01`, `OI-02`, `OI-03` |
| `V2_COMMUNITY_NORMS_DRAFT_R1.md` (`B3`) | `§14` (280) | `OI-03` |
| `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` | `R-14` (66) — canal de contacto | `OI-03` |

---

## §5 · Los tres estados, separados

### `OWNER_DATA_REQUIRED` — 3, los de §6

`OI-01`, `OI-02`, `OI-03`. **Sólo el owner los tiene.** Ninguno se deduce del repo.

### `LEGAL_COUNSEL_REQUIRED` — no se resuelve con datos

| Marca abierta | Sobre qué |
|---|---|
| `[[LEGAL_REVIEW: identificación completa del prestador de servicios]]` | `B1` §1 |
| `[[LEGAL_REVIEW: identificación del responsable del tratamiento]]` | `B2` §1 |
| `[[LEGAL_REVIEW: encargados, subencargados y transferencias internacionales]]` | `B2` §4.3 |
| `[[LEGAL_REVIEW: procedimiento de ejercicio de derechos, plazos de respuesta y verificación de identidad del solicitante]]` | `B2` §8.2 |
| `[[LEGAL_REVIEW: canal para el ejercicio de derechos y para consultas sobre las condiciones]]` | `B1` §18 |

Aun con los tres datos en mano, **estas cinco revisiones siguen abiertas**: el dato
alimenta el texto, no lo aprueba.

### `ENGINEERING_REQUIRED` — tampoco son datos del owner

| Bloqueo | Qué falta |
|---|---|
| `B2` §12.3 / `C-01` | Medir Producción antes de afirmar nada sobre la edad (`D-01`) |
| `B2` §3 `C-03` | Borrado real de la foto (`R-09`) |
| `B2` §6.5 | Purga por plazo (`R-11`) |
| `B2` §8.4 | No existe exportación de datos |
| `B3` §13 / ruta | Que `/legal/normas` sirva el texto y `/normas-comunidad` redirija |

---

## §6 · Bloque para el owner — pegar y responder

```
OI-01
Qué necesito:  identificación del responsable legal del servicio.
Formato:       Denominación: <…> · Forma jurídica: <…> · Domicilio: <…> · Identificación fiscal: <…>
Se publicará:  SÍ — Términos §1 y §16 · Privacidad §1
Dónde responde: <…>   (se usa también para la ley aplicable, D-LEG-02)

OI-02
Qué necesito:  cada proveedor que trate datos, qué hace y en qué país/región está.
Formato:       Proveedor: <…> · Trata: <hosting/base de datos/storage/correo/avisos/imagen/otro> · País o región: <…> · Subcontrata: <sí/no>
Se publicará:  SÍ — Privacidad §4.3 (lista y ubicación)
Dónde responde: <…>   (si algo no existe, escriba «no aplica»; no se propone ningún proveedor)

OI-03
Qué necesito:  un canal escrito, real y atendido por una persona, para privacidad, derechos y legal.
Formato:       <buzón>@<dominio real> — o formulario que entregue a una persona (no se acepta uno que no entregue)
Se publicará:  SÍ — Términos §18 · Privacidad §14 y §8.2 · Normas §14
Dónde responde: <…>   (bloqueado por D-SUP-02: buzón verificado y monitoreado antes de publicar)
```

---

## §7 · Verificación y salida

| COMPROBACIÓN | RESULTADO |
|---|---|
| Datos identificados | **3 / 3**, cada uno con archivo y línea |
| Datos rellenados o inferidos | **0** |
| Fuentes en conflicto resueltas en silencio | **0** — las dos se reportan (§1) |
| Textos legales modificados | **0** |
| Documentos marcados `LEGAL_READY` | **0** |
| `OWNER_DECISIONS_REQUIRED` | **0** — son datos, no decisiones |
| SQL ejecutado · Producción · deploy | **NO** |

```
OI_01_IDENTIFIED              = YES
OI_02_IDENTIFIED              = YES
OI_03_IDENTIFIED              = YES
OWNER_DATA_REQUIRED           = 3
CONTRADICTIONS_FOUND          = 2      (C-1 OI-01 contacto · C-2 OI-02 proveedores)
PUBLIC_OWNER_DATA_FIELDS      = 3
LEGAL_COUNSEL_REVIEW_REQUIRED = YES
OWNER_DECISIONS_REQUIRED      = 0
LEGAL_READY                   = NO
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO

VEREDICTO: V2_LEGAL_OWNER_DATA_OI_01_03_COMPACT_PACKET_READY
```

**STOP.**

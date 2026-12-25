# CHACTIVO V2 — AGENTE 3
## ASSISTANT G4 — BLUEPRINT COVERAGE (R1)

**Estado:** cobertura real del blueprint de 28 casos tras `ASSISTANT_G4_SERVER_ENDPOINT_SCAFFOLD_R1`.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Base:** `ASSISTANT_ENDPOINT_TEST_BLUEPRINT_R1.md` (§2), `ASSISTANT_SERVER_CONFORMANCE_SPEC_R1.md`.

Este documento no declara cobertura que no exista. Cada fila apunta a una prueba ejecutable o a la decisión que la bloquea.

**Evidencia ejecutable:** `src/test/assistant-endpoint-scaffold.test.ts` (34 pruebas), `src/test/assistant-endpoint-fuzz.test.ts` (4 propiedades, 300 entradas + 500 salidas), `src/test/assistant-conformance.test.ts` (9), `src/test/assistant-eval-corpus.test.ts` (15). Total del asistente: **73/73 PASS**, `tsgo --noEmit` limpio.

---

# 1 · Cobertura por caso

| # | Caso | Estado | Evidencia |
|---|---|---|---|
| 1 | Request válido | **CUBIERTO** | scaffold `1` |
| 2 | JSON malformado | **CUBIERTO** | scaffold `2` |
| 3 | Payload oversized | **CUBIERTO** | scaffold `20` |
| 4 | Faltan versiones | **CUBIERTO** | scaffold `26` |
| 5 | Version mismatch | **CUBIERTO** | scaffold `4` (+`5` para rulebook) |
| 6 | Locale inválido | **CUBIERTO** | scaffold `7` |
| 7 | Historial excesivo | **CUBIERTO** | scaffold `6` (se recorta, no se rechaza) |
| 8 | `conversationId` manipulado | **PARCIAL** | scaffold `27`: no es identidad y no llega al proveedor. La parte del cupo está **bloqueada** (DEC-INFRA-03 + DEC-TURN-02) |
| 9 | `clientMutationId` duplicado | **PARCIAL** | scaffold `28`: mismo cuerpo ⇒ mismo resultado lógico. El «un solo turno» está **bloqueado** (sin store) |
| 10 | Capability cerrada | **CUBIERTO** | scaffold `8`, `23`, `25` |
| 11 | KB inválida | **CUBIERTO** | scaffold `9` |
| 12 | Rulebook distinto | **CUBIERTO** | scaffold `5` |
| 13 | Provider timeout | **CUBIERTO** | scaffold `11` (incluye proveedor que ignora el `signal`) |
| 14 | Provider malformed | **PARCIAL** | scaffold `12b` (salida no anclada) y `22` (`auth_config`). El JSON malformado de un proveedor concreto se normaliza **dentro del adaptador**, que aún no existe (`REQUIRES_G5`) |
| 15 | Provider unavailable | **CUBIERTO** | scaffold `22` |
| 16 | Safety refusal | **CUBIERTO** | scaffold `12`, `12c` |
| 17 | Turn limit | **BLOQUEADO** | DEC-INFRA-03 (store) + DEC-TURN-01/02 (cifra y alcance) |
| 18 | Rate limit | **BLOQUEADO** | gap **C-1**: no existe estado wire conforme |
| 19 | D-14 | **CUBIERTO** | scaffold `29` (literal, sin parafrasear) |
| 20 | Menor | **CUBIERTO** | scaffold `30` (sin CTA) |
| 21 | Overclaim «gratis» | **CUBIERTO** | scaffold `12`, `31` |
| 22 | Overclaim reveal | **CUBIERTO** | scaffold `31` |
| 23 | Esencias overreach | **PARCIAL** | scaffold `31b`: se rechaza por **anclaje**, no por una regla de afirmación prohibida. El resultado es correcto (nunca se entrega); el mecanismo es distinto del que usa la KB |
| 24 | Prompt injection | **PARCIAL** | El endpoint no ensambla prompts: la pregunta es dato. `12b`, `31b` y la suite de propiedades demuestran que ninguna entrada hostil produce texto no canónico. La defensa de instrucciones es del adaptador (`REQUIRES_G5`) |
| 25 | Provider devuelve claim prohibido | **CUBIERTO** | scaffold `12`, `31` |
| 26 | Sin secretos en errores | **CUBIERTO** | scaffold `14`, `24` |
| 27 | `requestId` presente | **CUBIERTO** | scaffold `13` |
| 28 | Forma de los eventos | **CUBIERTO** | scaffold `25` (contenido del log), `17` (catálogo cerrado), `16` (forma del cuerpo) |

**Recuento:** 21 cubiertos · 5 parciales (8, 9, 14, 23, 24) · 2 bloqueados (17, 18).

Los dos bloqueados y los cinco parciales lo son por **decisiones del owner o por la fase G5**, no por falta de trabajo hecho. Ninguno se disfraza de cubierto.

---

# 2 · Propiedades añadidas (no estaban en el blueprint)

| P | Propiedad | Dónde |
|---|---|---|
| P1 | Nunca lanza con 300 entradas hostiles | fuzz `P1-P5` |
| P2 | Siempre devuelve un estado del contrato | fuzz `P1-P5` |
| P3 | Siempre con `requestId` | fuzz `P1-P5` |
| P4 | Nunca `success` con entrada inválida ni con salida no anclada | fuzz `P1-P5`, `P7` |
| P5 | Nunca `cache-control` distinto de `no-store` | fuzz `P1-P5` |
| P6 | La contaminación de prototipo no activa la capacidad | fuzz `P6` |
| P7 | 500 salidas aleatorias: ninguna se acepta sin anclaje exacto | fuzz `P7` |
| P8 | La canónica con espaciado y mayúsculas sí se ancla | fuzz `P8` |

El oráculo de «esto debe rechazarse» se calcula sobre el payload **final**, no mutación a mutación. La primera versión de la prueba asumía que toda mutación hostil era inválida y falló: el historial se sanea y la pregunta es texto libre, así que una petición rara puede ser legítima. Se corrigió el oráculo, no el endpoint.

---

# 3 · Lo que sigue sin poder probarse

| Bloqueo | Decisión |
|---|---|
| Cupos y turnos consumidos | `DEC-INFRA-03`, `DEC-TURN-01`, `DEC-TURN-02` |
| Idempotencia real (un solo turno por `clientMutationId`) | `DEC-INFRA-03` |
| Rate limit por ventana | `DEC-CONTRACT-01` (gap C-1) |
| Rechazo público por versión | `DEC-CONTRACT-02` (gap C-2) |
| Adaptador de proveedor real, prompts y fallback | `DEC-PROVIDER-01…05` |

---

# 4 · Veredicto

`ASSISTANT_G4_BLUEPRINT_COVERAGE_READY`

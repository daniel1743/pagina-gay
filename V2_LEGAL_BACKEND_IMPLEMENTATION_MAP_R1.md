# V2_LEGAL_BACKEND_IMPLEMENTATION_MAP_R1

**Rol:** AGENTE 2 MORADO — SUPABASE / BACKEND / SECURITY / QA
**Objeto:** los 22 requisitos de `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` contra el
sustrato **real** de QA, no contra el que los documentos describen.
**Modo:** READ_ONLY. Nada se ejecuta, nada se implementa.

```
REQUISITOS          = 22
PRESENT             = 3
PARTIAL / DRIFTED   = 3
MISSING             = 16
DECIDIDOS POR OWNER = 8   (no confundir con implementados)
```

---

## §1 · Cómo leer esta tabla

`PRESENT` = existe y funciona en QA, medido.
`DRIFTED` = existe algo, pero no sirve para el requisito tal como está escrito.
`MISSING` = no existe nada; buscar en el repo no devuelve nada.

**`PRESENT` en QA no significa `PRESENT` en Production.** Nada de este sustrato legal
está en Production; su traslado es una decisión aparte (§4).

---

## §2 · Mapa completo

| Req | Qué pide | Estado | Dónde | Nota medida |
|---|---|---|---|---|
| `R-01` | Recibo de aceptación **por documento** | **DRIFTED** | `onboarding_policy_receipts` | una fila por usuario, `policy_version` único para términos+privacidad |
| `R-02` | Cinco campos del recibo | **DRIFTED** | idem | faltan `document_type` y `acceptance_source` |
| `R-03` | Consulta de aceptaciones propias | **MISSING** | — | ninguna RPC devuelve recibos |
| `R-04` | Clave `norms` en `requirements` | **MISSING** | `onboarding_requirement_state` | sólo `age` y `policy` |
| `R-05` | Versiones vigentes consultables (4) | **PARTIAL** | `product_rules` | dos claves, no cuatro |
| `R-06` | Rechazo de versión no vigente | **PRESENT (QA)** | `onboarding_accept_policy_age` | compara y lanza `POLICY_REQUIRED`; ausente en Production |
| `R-07` | Cuatro operaciones de baja | **MISSING** | — | ni tabla ni RPC; `accountDeletion` = `NOT_NEEDED_V2` |
| `R-08` | `legal_hold` prevalece en `execute` | **MISSING** | — | no hay ejecutor que pueda omitir nada |
| `R-09` | Borrado real de Storage | **MISSING** | — | ciclo de foto sólo cambia estado |
| `R-10` | Cambio de foto borra la anterior | **MISSING** | `profile_photo_versions` | `retired` = marca, no borrado |
| `R-11` | Purga por plazo y clase | **MISSING** | — | sin job, sin columna de vencimiento |
| `R-12` | Plazo del texto libre de denuncias | **MISSING** | `reports.body` | clase asignada; plazo sin decidir |
| `R-13` | Avisos de moderación, taxonomía 21 | **PARTIAL** | `notification_emit` | 15 hoy, 18 con el paquete, 21 con soporte |
| `R-14` | Canal de contacto operativo | **BLOCKED** | — | `OI-03`/`D-SUP-02`: no es técnico |
| `R-15` | No describir como activo lo apagado | **REGLA** | — | se cumple por disciplina de copy, no por código |
| `R-16` | La casilla de alta deja de ser aceptación | **MISSING** | `auth.signUp` | decisión de ingeniería |
| `R-17` | Menor sospechado / confirmado | **MISSING** | — | ver `PLAN_R2` §3–§5 |
| `R-18` | Eliminación sin ventana del menor | **MISSING** | — | depende de `R-09` |
| `R-19` | Ruta canónica de normas | **N/A backend** | — | frontend; el recibo lo cubre `R-01`/`R-04` |
| `R-20` | Registro de clases de retención | **MISSING** | — | `D-07 = B` fija clases; no hay registro |
| `R-21` | Medición de edad en Production | **PENDIENTE** | verificador §5 | no ejecutado: necesita autorización |
| `R-22` | Ninguna promesa sin certificación | **VIGENTE** | copy | 4 frases bloqueadas hoy |

---

## §3 · Las tres filas que importan más de lo que parece

### `R-01`/`R-02` → `DRIFTED` (no `MISSING`): la diferencia es de migración, no de escritura

Existe una tabla, un RPC, un `CHECK` de versión y un `default now()` de servidor. Lo que
falta es **la forma**, no el mecanismo. Pero la forma actual
(`on conflict (user_id) do update`) **destruye historial en cada aceptación**: no es un
recibo, es un estado. Convertirlo en recibo es un cambio de tabla, no un añadido de
columna, y `D-LEG-03 = A` no se puede cumplir sin ello.

**Consecuencia operativa:** hoy se puede afirmar «aceptaste la versión vigente»; no se
puede afirmar «aceptaste X el día Y». Las dos frases son legales distintas.

### `R-05` → `PARTIAL`: dos de cuatro

`product_rules` guarda lo que hay, pero el contrato pide `terms`, `privacy`, `norms`,
`age`. Sin `norms` no hay `R-04`; sin `age` no hay `R-06` completo.
`R-05` es barato de cerrar y **hasta que se cierre, `R-06` valida contra un conjunto
incompleto** — es decir, el requisito de integridad está parcialmente ciego.

### `R-13` → `PARTIAL` y por qué no bloquea Legal

`D-LEG-04` no pide taxonomía completa. Pide que el aviso de moderación exista y que la
aceptación **no** genere aviso. Con 18/21 ambas cosas se cumplen. Los tres eventos que
faltan son de soporte, y su gate es otro.

---

## §4 · Lo que este mapa NO dice

| Pregunta | Respuesta |
|---|---|
| ¿Está algo de esto en Production? | **Nada.** El sustrato legal vive en QA. Production sirve V1 desde Firebase según la arqueología `V1`, y esa afirmación **no** está re-verificada en este gate |
| ¿Puede promoverse? | **No como está**: cada artefacto es `QA_ONLY`; la promoción es un gate con su propio verificador y su propio rollback |
| ¿Cuánto falta? | **16 requisitos ausentes**, de los cuales 2 son puertas de un solo sentido (`R-09` y `R-18`) |
| ¿Qué bloquea a qué? | ver §6 |

---

## §5 · Verificador de Production para `R-21`

Entregado como `V2_PRODUCTION_AGE_READONLY_VERIFIER_R1.sql`. **No ejecutado.**

Responde seis preguntas sobre catálogo, sin leer una sola fila:

1. ¿existe `public.profiles`?
2. ¿existe la columna `age`, de qué tipo, nullable?
3. ¿hay un `CHECK` que la acote?
4. ¿existe un campo de visibilidad (`show_age` o equivalente)?
5. ¿qué funciones mencionan `age` en su cuerpo? (nombres y ocurrencias, no cuerpos)
6. ¿hay trigger de alta que copie metadatos?

**Interpretación:**

| Medición | Qué se puede escribir |
|---|---|
| no existe `profiles` | ni la frase positiva ni la negativa |
| existe, sin `age` | «no recogemos la edad» **sólo si** Firebase tampoco la guarda — segunda medición, otra autorización |
| existe, con `age` y 0 no-nulos | «no recogemos» (no «no guardamos») |
| existe, con valores | frase **prohibida** |

---

## §6 · Grafo de dependencias

```
R-05 ──► R-06 ──► R-01 ──► R-02 ──► R-04 ──► R-16
                    │
                    └────► R-03

R-07 ──► R-08 ──► R-09 ──► R-10 ──► R-22
                    │
                    ├────► R-18 ──► R-17
                    └────► (baja completa)

R-20 ──► R-11 ──► R-12
R-13  ◄── gate de soporte (3 de 21)
R-14  bloqueado por owner · R-21 bloqueado por autorización
```

**Las dos aristas que no se invierten:**

1. `R-09 → R-18`: la eliminación de un menor no puede ser más rápida que el mecanismo que
   la ejecuta (`PLAN_R2` §11).
2. `R-22 → toda promesa`: ninguna frase de borrado se publica antes de que `R-09` esté
   certificado. Hoy hay **cuatro** frases en ese estado.

---

## §7 · Estado agregado, para que nadie lo lea de más

```
IMPLEMENTADO_Y_MEDIDO_EN_QA       = 3   (R-06 y parciales declaradas aparte)
IMPLEMENTADO_PARCIAL              = 3   (R-05, R-13, R-15 regla)
AUSENTE                           = 16
BLOQUEADO_POR_OWNER               = 2   (R-14 canal, R-17 rango de confirmación)
BLOQUEADO_POR_AUTORIZACIÓN        = 1   (R-21)
PUERTAS_DE_UN_SOLO_SENTIDO        = 2   (R-09, R-18)
FRASES_DE_BORRADO_NO_SOSTENIDAS   = 4   (R-22)
```

**La lectura correcta de esta tabla:** el bloqueo del lanzamiento en materia legal no es
político —las decisiones están tomadas— sino **mecánico**: falta un borrador que borre.
Todo lo demás se puede construir encima de él, y nada debería construirse antes.

---

```
PRODUCTION_CHANGED  = NO
SQL_REMOTE_EXECUTED = NO
DEPLOY              = NO
```

**STOP.**

# V2_PRESENCE_OWNER_DECISION_PACKET_R1

**Gate:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1`
**Destinatario:** Daniel (owner)
**Estado:** `PENDING` — las tres decisiones están abiertas. **Ninguna se ha tomado por defecto.**
**Fecha:** 2026-10-29 · **Contrato:** `2.0.0-design.2`

```
PRESENCE_OWNER_DECISIONS_PENDING = 3
PRESENCE_ACTIVATED               = NO
```

**Cómo leer esto.** Cada decisión tiene un formato fijo. La recomendación es mía y no vincula. Las consecuencias de producto y privacidad están escritas para que la elección se pueda tomar sin volver a preguntarme nada.

**Lo que este packet NO reabre:** `D-MOD-05 = A`, `D-MOD-06 = B`, `D-ACCDEL-01 = A + 7 días`, `D-PRIV-01`, `D-LAUNCH-01..05`, `D-LEG-01..04`, ni las 13 decisiones legales cerradas. Ninguna de las tres preguntas de abajo las toca.

**Lo que este packet NO pregunta, porque ya está decidido por regla del gate:**
- Sin geolocalización, sin «cerca», sin distancias — **no hay datos que lo permitan**.
- Sin ranking de pago, sin premium, sin orden por proximidad.
- Sin cierre automático de cuentas por moderación (`D-MOD-05 = A`).
- Presencia no autoriza participación, ni elegibilidad, ni «disponible para conversar» (vínculo duro de `ART04:26-30`).
- Bloqueo, suspensión y no elegibilidad producen **ausencia** en la lista (requisito de seguridad, no decisión).

---

# `P-01` — ¿Vuelve la disponibilidad declarada (`availability`)?

**QUESTION**
El prototipo aprobado tiene, en cada persona, un campo de texto libre `availability` que se pinta en la segunda línea del panel: `{comuna} · {availability}`. V2 **no lo tiene**: `ProfileVM` sólo lleva `id`, `displayName`, `bio`, `city`, `photo`, `presence` y seis banderas. ¿Se recupera ese campo para esta reactivación?

**OPTIONS**

| | Opción | Qué implica |
|---|---|---|
| **A** | **No recuperarlo ahora.** El panel dice quién está en línea y nada más | Cero cambios de contrato. El panel pierde la segunda línea del prototipo y gana una afirmación que puede sostener |
| **B** | Recuperarlo como **texto libre** por persona | Campo nuevo en `ProfileVM`, operación nueva o dentro de `profile.updateOwn`, reglas de longitud en `app.getRules`, moderación de contenido libre, traducción/purga. El panel volvería a decir «comuna · qué dice la persona que hace» |
| **C** | Recuperarlo como **lista cerrada** (reutilizando el vocabulario de intención del prototipo) | Además de lo anterior, exige fijar el vocabulario. Convierte el panel en un filtro de intención por persona: la mecánica que el gate pide no construir |

**RECOMMENDATION** — **A**, y no por comodidad.

Dos razones. La primera: el texto libre reintroduce, sin que nadie lo haya decidido, el sentido que este gate existe para evitar — una línea de «disponible para…» bajo un título que dice «Disponibles ahora» es la firma visual de las apps de contacto inmediato, no de este producto. La segunda: el producto ya tiene un sitio para la intención, y es **la publicación** (`Opin.intent` en el prototipo, hoy oculta). Recuperar la disponibilidad por persona y la intención por publicación sería tener dos veces lo mismo en el sitio equivocado.

Si dentro de unos meses se quiere, la opción **B** es la correcta —nunca la **C**—, y merece su propio gate con moderación de texto libre incluida.

**PRODUCT_IMPACT**
`A`: el panel muestra avatar, nombre y punto verde. Pierde fidelidad con el prototipo en una línea; gana una afirmación verificable. Cero trabajo de backend.
`B`/`C`: el panel se acerca al prototipo y el producto se acerca a la categoría que declara no querer ser. Añade un campo editable más que moderar, y una nueva razón para que las personas compitan por atención.

**PRIVACY_IMPACT**
`A`: sin cambio. La única información que se revela es la conexión, ya gobernada por `show_online_status` y `hidden_from_discovery`.
`B`/`C`: la persona declara públicamente algo sobre sí misma, de forma persistente y legible. Es una decisión suya, pero es contenido libre en un contexto de descubrimiento: exige reglas de retención y de moderación, y conviene decidirlo junto al paquete legal, no por separado.

```
OWNER_DECISION=PENDING
```

---

# `P-02` — Alcance de la presencia: global o por sala

**QUESTION**
El único lease certificado exige una sala: `presence_join(p_room_id, p_ttl_seconds)` y `presence_leases.room_id NOT NULL`. Pero la lectura (`person_card`) **agrega cualquier lease vivo, sin mirar la sala**. Hay, por tanto, dos modelos posibles y hoy conviven sin que nadie lo haya decidido.

**OPTIONS**

| | Opción | Qué significa en la práctica |
|---|---|---|
| **A** | **Agregación global del lease por sala** | Estoy visible si estoy dentro de **alguna** conversación pública. El panel de `/ahora` lista a quien está ahora en salas |
| **B** | **Alcance estricto por sala** | Sólo veo a quien está en **mi** sala. El panel de `/ahora` desaparece (o se muda a la sala) |
| **C** | **Lease global separado** | Se puede estar visible sin estar en ninguna sala. Requiere esquema nuevo |

**RECOMMENDATION** — **A**.

Es la única que no cuesta SQL y es la que mejor encaja con el principio del producto: **momento → conversación pública → afinidad → perfil → privado**. Con `A`, toda persona que aparece en la lista está, por construcción, dentro de una conversación pública. No hay un catálogo de cuerpos: hay gente que ya está hablando. La lista deja de ser un escaparate y pasa a ser una puerta.

La consecuencia hay que decirla entera: **para aparecer en «Disponibles ahora» hay que entrar a una sala.** No se puede «estar disponible» desde la portada. Es una limitación real y, en este producto, una virtud: la visibilidad se gana participando, no activando un interruptor.

La opción **B** es la más conservadora y también defendible; su coste es que renuncia al panel de `/ahora`, que es el literal del prototipo aprobado. La **C** es la única que reproduce el modelo original (disponibilidad sin sala) y es la más cara: esquema nuevo, migración y una nueva superficie de exposición que no pasa por ninguna conversación.

**PRODUCT_IMPACT**
`A`: el panel funciona con el backend certificado + la lista nueva (`R-P-01`). El CTA natural de cada fila pasa a ser el perfil, y el contexto real es la sala.
`B`: se elimina un bloque de `/ahora` y el panel se muda; se pierde fidelidad con el prototipo.
`C`: reproduce el prototipo con exactitud y añade el trabajo más grande de los tres.

**PRIVACY_IMPACT**
`A`: quien no ha entrado a ninguna sala **no aparece**. El estado por defecto es invisible; la visibilidad exige un acto. `show_online_status` y `hidden_from_discovery` siguen siendo la última palabra.
`B`: mínima exposición: sólo te ve quien comparte sala contigo.
`C`: máxima exposición: ser visible sin haber hecho nada más que abrir la aplicación. Es exactamente el patrón que este gate pide no construir.

```
OWNER_DECISION=PENDING
```

---

# `P-03` — ¿La ciudad se sigue mostrando en el panel de `/ahora`?

**QUESTION**
El panel del prototipo pinta `{comuna ?? city} · {availability}`. V2 pinta **sólo la ciudad** (`ahora.tsx:142`), porque es lo único que `ProfileVM` tiene. `/personas` sí la muestra, con una nota de honestidad explícita («Sólo mostramos la comuna que cada persona decide compartir. Nunca distancias ni ubicación exacta.»). ¿Se mantiene la ciudad en el panel de presencia?

**OPTIONS**

| | Opción | Qué implica |
|---|---|---|
| **A** | **Mantenerla** en el panel | Fidelidad al prototipo en el único campo que sobrevive |
| **B** | **Quitarla del panel**, conservarla en `/personas` y en el perfil | El panel dice sólo «quién está en línea»; el «dónde» vive donde ya hay contexto y nota de honestidad |
| **C** | Quitarla de todas las superficies | Cambia el producto más allá de la presencia; afecta a `/personas` y al perfil |

**RECOMMENDATION** — **B**.

En una lista titulada «Disponibles ahora», una ciudad junto a cada nombre se lee como proximidad aunque no lo sea. Y lo es peor aquí que en `/personas`, porque el panel no tiene espacio para la nota que desactiva esa lectura. En `/personas` la ciudad convive con la frase que la hace honesta y con una búsqueda que la explica; en `/ahora` es un dato suelto bajo un título de disponibilidad.

`C` iría demasiado lejos: la ciudad es un dato que la persona decide compartir, tiene valor en el perfil y en el descubrimiento, y su nota de honestidad ya está escrita.

**PRODUCT_IMPACT**
`A`: fidelidad literal al prototipo en el panel.
`B`: el panel queda en avatar + nombre + estado. Más sobrio, más pequeño, y sin la lectura de proximidad. `/personas` no cambia.
`C`: elimina un campo del producto; habría que decidir qué pasa con la búsqueda por comuna.

**PRIVACY_IMPACT**
`A`: no revela ubicación precisa —es texto declarado— pero **sí produce el efecto de localidad** en la superficie de mayor visibilidad.
`B`: reduce la exposición al mínimo en el panel y la mantiene donde el contexto la explica.
`C`: máxima reducción, con pérdida funcional en descubrimiento.

```
OWNER_DECISION=PENDING
```

---

# Resumen

| ID | Pregunta | Recomendación | Coste si se elige la recomendación |
|---|---|---|---|
| `P-01` | ¿Vuelve `availability`? | **A** — no | Ninguno |
| `P-02` | ¿Presencia global o por sala? | **A** — global agregada | Lista nueva (`R-P-01`), sin SQL de esquema |
| `P-03` | ¿Ciudad en el panel? | **B** — fuera del panel | Un literal menos |

```
OWNER_DECISIONS_PENDING = 3
OWNER_DECISIONS_TAKEN   = 0
```

**Ninguna de las tres bloquea el trabajo que ya se puede hacer:** la corrección de la compuerta del panel (`F-P-01`) y las sustituciones de copy del handoff de CIAN son independientes de estas respuestas.

**Lo que sí bloquean:** la reactivación. Con `PRESENCE_CAN_BE_REACTIVATED_NOW = NO`, ninguna de las tres puede quedar en el aire mientras algo se enciende.

**STOP. NO activar Presence. NO SQL. NO Production. NO deploy.**

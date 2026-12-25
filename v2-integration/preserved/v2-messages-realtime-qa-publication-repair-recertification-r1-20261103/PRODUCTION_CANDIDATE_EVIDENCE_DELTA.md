# PRODUCTION CANDIDATE — DELTA DE EVIDENCIA

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Producción:** `uvggszuvxdrdbaaedqyr` — **NO CONTACTADA, NO MODIFICADA**
**Archivo de producción:** `PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` — **NO MODIFICADO**

---

## 1. Qué añade este gate a la evidencia

| # | Evidencia | Cambio respecto al gate anterior |
|---|---|---|
| 1 | `public.messages` añadido a `supabase_realtime` en QA | Nuevo: repair aplicado y post-verificado (`+1` miembro, sin perder miembros previos) |
| 2 | Suscripción filtrada aceptada con JWT **authenticated** | Nuevo: la validación de filtros funciona en el camino real del producto |
| 3 | Entrega real INSERT / UPDATE / combinada / reconnect **filtrada** | Nuevo: `PASS` extremo a extremo, 0 errores async, 2 fixtures |
| 4 | Suscripción filtrada como **anon** rechazada | Nuevo: explicado por la ausencia de grants de `anon`; no es el camino del producto |
| 5 | `notifications` filtrada autenticada aceptada | Nuevo: el patrón filtrado autenticado funciona también en otra tabla de producto |

## 2. Implicación para Production

En QA, la secuencia completa quedó demostrada:

1. `alter publication supabase_realtime add table public.messages`.
2. Cliente **autenticado** suscribe `postgres_changes` con
   `filter: room_id=eq.<roomId>`, eventos INSERT y UPDATE en un solo canal.
3. Los eventos se entregan con el payload correcto, sin duplicados ni errores
   asíncronos, y siguen llegando tras reconectar.

Esto respalda que el candidato de publicación es **necesario y suficiente**
para el contrato del producto **siempre que la suscripción sea autenticada**,
como lo es en el flujo real (la RLS `messages_select_public` es `to
authenticated`; `anon` no puede leer mensajes).

**Precaución metodológica:** un probe filtrado **anónimo** produce un falso
negativo (`invalid column for filter`). No debe usarse como criterio de
aceptación en Production.

## 3. Qué sigue sin verificarse

- El estado real de Production: no se ha contactado ni inspeccionado.
- Si Production tiene los mismos grants/RLS que QA.
- El comportamiento de la publicación de Production al aplicarla.

Este paquete **no** es una certificación de Production.

## 4. Condiciones antes de cualquier cambio en Production

1. Abrir un gate de Production explícitamente autorizado.
2. Aplicar el candidato de publicación (sin otras tablas).
3. Verificar `public.messages` como miembro y Principal500 intacto.
4. Certificar el contrato filtrado **con usuario autenticado**, incluida la
   reconexión y el evento posterior.
5. No interpretar un fallo de un probe anónimo como fallo del producto.

## 5. Estado del candidato de Production

```text
PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql = NO MODIFICADO
PRODUCTION_CONTACTED                          = NO
PRODUCTION_MODIFIED                           = NO
PRODUCTION_DEPLOY                             = NO
```

## 6. Delta documental resumido

```text
ANTES: "messages no está en la publicación; esa es la causa raíz."
AHORA: "messages está en la publicación (QA) y el contrato filtrado
        autenticado —INSERT, UPDATE, combinado, reconnect— está certificado.
        La publicación es necesaria y suficiente en QA para el camino del
        producto. Production sigue sin evaluar y absolutamente prohibida."
```

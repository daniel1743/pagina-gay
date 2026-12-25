# ROLLBACK_CLEANUP_PLAN — reversión selectiva por lote

```text
ROLLBACK_READY   = YES (plan preparado, NO ejecutado)
EJECUTA          = owner / MORADO
CIAN             = NO ejecuta SQL
DESTINO          = lbabocnkvdxjuddbaarn (QA)
PROHIBIDO        = uvggszuvxdrdbaaedqyr (PRODUCTION)
```

---

## 1 · Cuándo se activa

Sólo si ocurre una de estas condiciones después de un import autorizado:

1. El verificador post-import falla en cualquier campo obligatorio.
2. Aparecen filas fuera de `principal`, OPIN importado o cuentas creadas.
3. El owner ordena revertir.
4. El ejecutor deja un estado parcial inconsistente.

No se ejecuta "por si acaso" ni para limpiar fixtures de otros lotes.

---

## 2 · Reglas de seguridad

- Borrar **sólo** por `import_batch = :'batch'`.
- Nunca borrar por rango de fechas, por sala, por contenido ni por `LIKE`.
- Nunca tocar `opin_posts` / `opin_comments` (no se importaron).
- Nunca tocar otras salas ni filas sin `import_batch`.
- Nunca ejecutar en Production.
- Verificar antes que el batch existe y que su conteo es el esperado
  (500 o el conteo parcial real reportado por el ejecutor).
- Capturar `PRE_SNAPSHOT` y confirmar que el estado final coincide con él.

---

## 3 · Procedimiento (transacción única)

```sql
\set batch 'principal500-qa-r2-YYYYMMDD-HHmm'

begin;

-- 3.1 Confirmar el lote a revertir (debe ser 500 o el conteo parcial conocido)
select count(*) as rows_in_batch
from public.messages
where import_batch = :'batch';

-- 3.2 Quitar la FK de respuesta dentro del lote (evita depender del ON DELETE)
update public.messages
set reply_to_id = null
where import_batch = :'batch'
  and reply_to_id is not null;

-- 3.3 Borrar los mensajes del lote
delete from public.messages
where import_batch = :'batch';

-- 3.4 Borrar el ledger del lote
delete from public.import_ledger
where import_batch = :'batch';

-- 3.5 Verificación dentro de la misma transacción
select
  (select count(*) from public.messages
    where import_batch = :'batch')      as remaining_messages,
  (select count(*) from public.import_ledger
    where import_batch = :'batch')      as remaining_ledger,
  (select count(*) from public.opin_posts
    where import_batch = :'batch')      as opin_posts_batch,
  (select count(*) from public.opin_comments
    where import_batch = :'batch')      as opin_comments_batch;

-- Esperado: 0 / 0 / 0 / 0
-- Si no es 0/0/0/0 → rollback de la transacción (no commit)

commit;
```

Si el paso 3.1 devuelve un conteo distinto del esperado, **abortar** y
revisar antes de borrar.

---

## 4 · Verificación posterior al rollback

```sql
-- R1: salas vuelven al snapshot PRE
select room_id, count(*) as rows
from public.messages
group by room_id
order by room_id;

-- R2: OPIN intacto
select
  (select count(*) from public.opin_posts)    as opin_posts,
  (select count(*) from public.opin_comments) as opin_comments;

-- R3: ledger sin el lote
select count(*) as ledger_total from public.import_ledger;

-- R4: perfiles intactos
select count(*) as profiles from public.profiles;
```

| Comprobación | Esperado |
|---|---|
| Conteo por sala | idéntico a `PRE_SNAPSHOT` |
| `opin_posts` / `opin_comments` | idénticos a `PRE_SNAPSHOT` |
| `ledger_total` | idéntico a `PRE_SNAPSHOT` |
| `profiles` | idéntico a `PRE_SNAPSHOT` |

---

## 5 · Rollback parcial

Si el ejecutor falló a mitad:

1. Contar las filas realmente insertadas por `import_batch`.
2. Registrar el conteo parcial en el recibo de incidente.
3. Ejecutar el mismo procedimiento (borra exactamente lo que exista).
4. Confirmar 0/0/0/0 y snapshot PRE.
5. No intentar "completar" el lote con inserciones manuales.

---

## 6 · Qué NO hace este plan

- No restaura Firebase.
- No vuelve a importar.
- No borra fixtures de otros lotes (`fixtures-r1*` tienen su propio plan).
- No modifica esquema ni migraciones.
- No toca OPIN ni Production.
- No se ejecutó en este gate.

```text
ROLLBACK_EXECUTED = NO
SQL_EXECUTED      = NO
QA_CHANGED        = NO
PRODUCTION_CHANGED = NO
```

# V2_IDENTITY_MIGRATION_ROLLBACK_PLAN_R1

**Fecha:** 2026-10-31
**Alcance:** rollback de pruebas sintéticas QA (ya ejecutado) y plan para una futura importación de usuarios reales (no ejecutada).
**Regla:** Producción no se toca en esta gate. Firebase no se modifica nunca como parte del rollback.

---

## 1. Principios

1. **Firebase es la fuente de verdad histórica.** No se borran usuarios, contraseñas ni datos de Firebase.
2. **No borrar es la primera opción.** Deshabilitar (`ban_duration`) preserva perfiles, mappings y contenido; borrar puede cascadear.
3. **El mapa no es contenido.** `user_migration_map` es un ledger de identidad; se puede reconstruir desde el manifiesto.
4. **El contenido histórico no se reescribe.** OPIN histórico y Chat histórico no se enlazan automáticamente.
5. **V1 sigue disponible** mientras Firebase esté intacto. Un rollback de Supabase no requiere tocar V1.
6. **Sin correos masivos** durante el rollback salvo autorización explícita del owner.

---

## 2. Disparadores de rollback

| Disparador | Umbral / señal | Acción |
|---|---|---|
| Fallo de login del lote | Tasa alta de `invalid_credentials` en usuarios importados | Pausar import; R1 |
| Password incorrecto | Un usuario con contraseña confirmada no puede entrar | Pausar lote; investigar hash/params |
| Perfil ausente | Usuario importado sin `profiles` | Pausar; crear perfil explícito o R1 |
| Mapping duplicado | Dos filas para el mismo legacy UID o UUID | Pausar; R2 |
| Mapping huérfano | `supabase_user_id` sin `auth.users` | Pausar; R2 |
| Fuga de hash/export | Cualquier exposición | Incidente; rotación; R2 |
| Esquema incompatible | Falta columna/tabla V2 | Pausar antes de importar; R0 |
| Decisión del owner | Cambio de estrategia a re-registro | R2 |

---

## 3. Niveles de rollback

### R0 — No iniciar / detener antes de escribir

- No se creó ningún usuario Supabase real.
- Se borra el export temporal de forma segura.
- No hay nada que revertir en Producción.
- **Estado actual de esta gate: R0.**

### R1 — Pausa y contención (preferido si ya hay usuarios)

- Detener el job de importación.
- Congelar el login V2 para el lote (`migration_batch`) mediante feature flag.
- No borrar usuarios; deshabilitarlos.
- Mantener Firebase y V1 operativos.
- Investigar y corregir; reanudar sólo con GO.

### R2 — Reversión completa del lote

- Deshabilitar/aislar todos los usuarios del lote.
- Archivar contenido nuevo creado por esos usuarios.
- Borrar mappings y perfiles sólo después de preservar el contenido.
- No borrar Firebase.
- Restaurar V1 como superficie de acceso.
- Verificar conteos y estado.

---

## 4. Precondiciones antes de importar (para que el rollback sea posible)

1. **Manifiesto de lote** fuera del repo, con: `legacy_provider`, `legacy_uid`, `supabase_user_id`, email normalizado (o hash del email), `migration_status`, timestamps. **Sin hashes ni contraseñas.**
2. **Etiqueta de lote** en `app_metadata.migration_batch` y en `user_migration_map.source_collection`.
3. **Backup lógico** de `user_migration_map` (0 filas hoy) y de `profiles` antes del lote.
4. **Lista de contenido** que podría cascadear: `messages`, `private_messages`, `opin_posts`, `opin_comments`, `media_objects`, `notifications`.
5. **Feature flag** para desactivar login V2 del lote sin tocar Supabase Auth.
6. **Owner on-call** y canal de comunicación aprobado.

---

## 5. Rollback QA sintético (ya ejecutado)

| Paso | Resultado |
|---|---|
| Crear usuarios sintéticos | Autorizado |
| Crear perfiles sintéticos | Autorizado |
| Crear recibos de política sintéticos | Autorizado |
| Borrar requests/recibos de prueba | Ejecutado |
| Borrar usuarios Auth sintéticos | Ejecutado |
| Verificar perfiles | 0 residuos |
| Verificar `auth.users` / `profiles` | 36 / 36 |
| Verificar usuarios `chactivo_test` | 0 |
| Verificar recibos huérfanos | 0 |
| Sobrescribir y borrar export Firebase | Ejecutado |

No quedó contenido de prueba. QA volvió a su estado inicial.

---

## 6. Rollback de una futura importación real

### 6.1 Detener

```
1. Activar flag: V2_IMPORTED_LOGIN_ENABLED=false para migration_batch.
2. Detener el job.
3. Registrar hora, lote, último legacy_uid procesado y conteos.
```

### 6.2 Identificar

```sql
select supabase_user_id, legacy_uid, migration_status, imported_at
from public.user_migration_map
where source_collection = 'firebase_auth_export_20261031';
```

No imprimir emails ni hashes en consola compartida.

### 6.3 Contener sin borrar

Preferido:

```
admin.updateUserById(uid, { ban_duration: '876000h' })
```

- El usuario no puede iniciar sesión.
- Perfil, mapping y contenido se preservan.
- Firebase sigue intacto.

Si el owner exige borrado:

1. Archivar contenido propio del usuario (mensajes, posts, comentarios, media) en un almacén separado.
2. Revisar FKs `ON DELETE CASCADE` antes de borrar.
3. Borrar el usuario Auth sólo después del archivo.
4. Verificar que OPIN histórico no se pierde.

### 6.4 Limpiar el mapa

Sólo después de contener/archivar:

```sql
delete from public.user_migration_map
where source_collection = 'firebase_auth_export_20261031';
```

Si se borró el auth user, el FK `ON DELETE CASCADE` ya pudo haber borrado la fila. Verificar.

### 6.5 Perfiles

- Si el usuario se deshabilitó, conservar el perfil.
- Si se borró el auth user, el perfil cascadea; restaurarlo desde backup sólo si el owner decide reimportar.
- No recrear perfiles “vacíos” para ocultar el problema.

### 6.6 Restaurar acceso

- V1/Firebase sigue disponible; comunicar a soporte.
- V2 puede seguir abierto para nuevos registros si el owner lo decide.
- No enviar correos masivos sin autorización.
- No prometer recuperación de contraseña si no se importó.

### 6.7 Verificar

- `auth.users` del lote: 0 o deshabilitados, según decisión.
- `user_migration_map` del lote: 0.
- `profiles` del lote: 0 o preservados, según decisión.
- Contenido histórico OPIN/Chat: intacto.
- Firebase: sin cambios.
- V1: login operativo.
- QA: sin residuos.

---

## 7. Irreversibilidad y límites

| Acción | ¿Reversible? |
|---|---|
| Exportar Firebase (lectura) | Sí; no cambia nada |
| Crear usuario Supabase | Sí, borrando/deshabilitando |
| Importar hash | El hash no se recupera de Supabase tras borrar; Firebase lo conserva |
| Borrar usuario Supabase | No reversible; el contenido con CASCADE puede perderse |
| Borrar mapping | Reconstruible desde manifiesto |
| Borrar perfil | Reconstruible sólo si hay datos de origen |
| Borrar Firebase | **Prohibido**; no es parte del rollback |
| Cambiar contraseña Firebase | **Prohibido** en esta gate |

---

## 8. Comunicación

- El owner decide si se comunica a las personas afectadas.
- No se envía correo sin autorización.
- El mensaje de producto para usuarios sin foto es el de §5 del runbook.
- Soporte debe saber qué cuentas fueron importadas, deshabilitadas o enviadas a recuperación.
- No exponer hashes, salts, export ni detalles de seguridad en mensajes de soporte.

---

## 9. Stop

Este plan no se ejecuta contra Producción en esta gate.
La importación real sigue prohibida hasta una autorización separada.

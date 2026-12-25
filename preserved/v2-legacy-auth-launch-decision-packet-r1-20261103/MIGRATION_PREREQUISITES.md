# OPTION B — MIGRATION PREREQUISITES

Este documento enumera exactamente lo que falta para reabrir Option B. No contiene secretos ni solicita que se peguen en el repo o en el chat.

| Prerequisito | Estado actual | Requisito de salida |
|---|---|---|
| Firebase Auth export | El export histórico citado en la evidencia fue temporal y no se retiene en el repo. Un lote real no está autorizado en este paquete. | Export del proyecto Firebase correcto, con custodia temporal fuera del repo y sin impresión de filas. |
| `scrypt signer key` | No disponible en este gate. | Obtenerlo por canal autorizado de Firebase Console; custodiarlo fuera del repo y usarlo sólo en memoria/proceso controlado. |
| `salt separator` | No disponible en este gate. | Igual: requisito sensible, fuera de logs, repo y chat. |
| `rounds` | No disponible en este gate. | Valor global confirmado contra el proyecto correcto. |
| `memory cost` | No disponible en este gate. | Valor global confirmado contra el proyecto correcto. |
| Algoritmo/hash version | La forma observada es compatible con scrypt, pero la versión por usuario no quedó certificada en el export disponible. | Confirmar SCRYPT y compatibilidad por usuario/lote antes de importar. |
| Duplicate email resolution | 6 grupos, 18 cuentas; ownership ambiguo. | Cuarentena y decisión por caso; nunca elegir silenciosamente una cuenta. |
| `emailVerified` policy | Los usuarios registrados documentados aparecen como no verificados; la política de `email_confirm` está pendiente. | Decidir si se preserva estado, se confirma por continuidad o se exige verificación nueva; documentar impacto. |
| UID map | `user_migration_map` existe/diseñada, pero las constraints live no están verificadas y no hay importador runtime. | Ledger 1:1 server-only, constraints, RLS/grants certificados, idempotencia y verificador. |
| Supabase import constraints | Propuesta SQL no ejecutada; profile trigger no certificado; esquema live incompleto para V2. | Aplicar sólo tras autorización separada y certificar el estado live antes/después. |
| Profile linkage | El trigger no está certificado; perfil explícito probado sólo en QA sintético. | Elegir creación explícita o certificar trigger; mapear sólo columnas live válidas. |
| Onboarding state | Tablas/objetos V2 de onboarding/foto no están listos en Production según la evidencia. | Desplegar y certificar `onboarding_*`, `profile_photo_versions`, `product_rules` y columnas necesarias. |
| Auth→Profile trigger interaction | Admin API no creó perfil automáticamente en QA; `PROFILE_TRIGGER_CERTIFIED_QA = NO`. | Prueba controlada en entorno autorizado o eliminar la dependencia mediante upsert explícito. |

## Prerrequisitos adicionales de control

- Resolver colisiones con las cuentas Supabase preexistentes sin adoptar, borrar ni inspeccionar datos no autorizados.
- Separar cuentas anónimas: no se migran como cuentas.
- Mantener OPIN/Chat histórico como archivo hasta que exista una decisión de atribución; no enlazar por email o UID solamente.
- Piloto con cuentas autorizadas y verificación de login/logout, perfil, mapa y elegibilidad.
- Definir compensación si Auth se crea y el mapa/perfil falla.

## Regla de seguridad

La synthetic scrypt proof sólo prueba que GoTrue puede verificar un vector de prueba. No demuestra que el export real, sus parámetros, perfiles, duplicados, email policy, mapa o rollback estén listos.


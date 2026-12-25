# OPTION A — RE-REGISTER / RECOVER IN SUPABASE

**Clasificación:** camino seguro actual para la decisión de lanzamiento.  
**Estado:** `SAFE_AS_LAUNCH_STRATEGY = YES`; `TRANSPARENT_CONTINUITY = NO`.

| Campo | Evaluación |
|---|---|
| USER EXPERIENCE | La persona crea una cuenta V2 con email/contraseña nuevos o usa recuperación si el email ya colisiona en Supabase. Debe completar perfil, edad/política y foto antes de participar. |
| SECURITY RISK | Menor que importar sin resolver ownership. Riesgos residuales: recuperación asistida para colisiones y pérdida de vínculo automático con autoría legacy. No se adopta ni borra una cuenta Supabase preexistente. |
| ENGINEERING WORK | Mantener/validar el alta y recuperación V2; preparar copy y soporte para re-registro; completar el esquema V2 de perfil/onboarding/foto que también requiere el producto. No requiere export ni import Firebase. |
| REQUIRED ARTIFACTS | Flujo V2 de signup/recovery, política de email, copy de transición, runbook de soporte, tratamiento de colisiones y aceptación de continuidad histórica limitada. |
| PRODUCTION DEPENDENCIES | Supabase Auth V2, perfil V2 y gates de onboarding/foto. El paquete de identidad no necesita Firebase Auth runtime. |
| EMAIL_VERIFIED BEHAVIOR | Se aplica la política normal de Supabase. No se hereda automáticamente `emailVerified` de Firebase. |
| PASSWORD BEHAVIOR | La contraseña Firebase no se conserva. La persona elige una nueva o completa recovery. |
| UID CONTINUITY | No. Se crea un UUID Supabase nuevo; no hay equivalencia automática con el UID Firebase. |
| PROFILE CONTINUITY | Parcial/no automática. El perfil V2 se crea por el flujo normal; los datos Firestore legacy no se copian automáticamente. |
| ROLLBACK | No hay migración que deshacer. Firebase permanece intacto; se puede detener el flujo V2 y atender recuperaciones sin tocar identidades legacy. |
| LAUNCH IMPACT | Permite una decisión de identidad compatible con velocidad, con fricción visible y pérdida de continuidad automática. No elimina los prerequisitos generales de V2. |

## Fricción conocida

- Las 18 cuentas Firebase en 6 grupos de email duplicado requieren cuarentena/recuperación; no se elige una cuenta por conveniencia.
- Las cuentas que colisionen con usuarios Supabase preexistentes requieren recuperación asistida.
- Los 16.225 anónimos no se convierten en cuentas históricas.
- OPIN/Chat histórico queda como archivo o superficie legacy; no se reclama automáticamente por email o UID.

## Rollback

El rollback es operativo: detener la comunicación o el flujo de re-registro, sin borrar Firebase ni adoptar cuentas Supabase. Cualquier cuenta V2 creada por la persona sigue siendo una cuenta V2 normal y no debe eliminarse automáticamente.


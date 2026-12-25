# V2_LEGACY_AUTH_LAUNCH_DECISION_PACKET_R1

**Fecha:** 2026-11-03 (America/Santiago)  
**Modo:** `STRICT READ_ONLY`  
**Origen:** `V2_LEGACY_FIREBASE_AUTH_USER_TRANSITION_RECONCILIATION_R1`  
**Alcance:** decisión de lanzamiento para cuentas históricas Firebase frente a V2/Supabase.

## Veredicto ejecutivo

El camino seguro para lanzar la experiencia V2 es **OPTION A — RE-REGISTER / RECOVER IN SUPABASE**. Es una estrategia de continuidad operativa, no una migración histórica: no conserva automáticamente la contraseña Firebase, el UID Firebase ni la autoría histórica.

**OPTION B — CONTROLLED FIREBASE AUTH MIGRATION** sigue en `NO-GO`. La compatibilidad `$fbscrypt$` está demostrada sólo con un hash sintético en QA; eso no equivale a una importación real. Faltan insumos sensibles, decisiones de política, resolución de colisiones y prerequisitos de esquema/producción.

**OPTION C — LAZY FIRST-LOGIN MIGRATION** no se mantiene como opción ejecutable. La arquitectura/evidencia actual no demuestra un bridge Firebase→Supabase para validar la contraseña Firebase en el primer login, crear la identidad destino, enlazar perfil y hacer rollback idempotente.

## Reglas de este paquete

- No se implementa migración.
- No se exporta Firebase.
- No se toca Firebase ni Supabase.
- No se muestran secretos, hashes, salts, signer keys, tokens ni correos.
- La foundation, el patch SQL propuesto y la synthetic scrypt proof son evidencia preparatoria; no son migración real.
- El esquema V2 de perfil/onboarding/foto continúa siendo un prerequisito independiente del camino de identidad.

## Evidencia base leída

- `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1.md`
- `V2_IDENTITY_MIGRATION_RUNBOOK_R1.md`
- `V2_IDENTITY_MIGRATION_QA_SYNTHETIC_EVIDENCE_R1.md`
- `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1.md`
- `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql` (propuesta no ejecutada)
- `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql`
- `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md`
- `V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_R1.md`

## Estado de continuidad

```text
CAN_EXISTING_FIREBASE_USER_LOGIN_TODAY_IN_V2_WITH_OLD_PASSWORD = NO
CAN_EMAIL_VERIFIED_BE_PRESERVED_TODAY = POLICY_UNRESOLVED
CAN_FIREBASE_UID_BE_PRESERVED_AS_SUPABASE_UID = REQUIRES_MAP
CAN_HISTORICAL_CONTENT_BE_LINKED_TO_NEW_ACCOUNT = PARTIAL
```

“NO” significa que no existe hoy una ruta V2 certificada para hacerlo con la identidad Firebase y la contraseña antigua. No significa que la compatibilidad criptográfica sea imposible.

## Decisión que queda para el Owner

El Owner debe decidir entre velocidad con fricción de re-registro/recuperación y continuidad histórica con una migración posterior. Este paquete no elige por el Owner.


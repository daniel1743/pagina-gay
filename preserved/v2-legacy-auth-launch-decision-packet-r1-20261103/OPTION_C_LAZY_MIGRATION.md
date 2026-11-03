# OPTION C — LAZY FIRST-LOGIN MIGRATION

**Clasificación:** no mantenida como opción implementable con la evidencia actual.  
**Estado:** `IMPLEMENTED = NO`; `SAFE_TODAY = NO`; `REASON = NO_FIREBASE_TO_SUPABASE_RUNTIME_BRIDGE`.

| Campo | Evaluación |
|---|---|
| USER EXPERIENCE | En teoría: la persona entra por primera vez con credenciales Firebase, se crea/enlaza la cuenta Supabase en segundo plano y los siguientes logins usan V2. Hoy no existe ese flujo certificado. |
| SECURITY RISK | Alto: exige validar una credencial legacy sin exponerla, evitar account takeover por email/UID, resolver colisiones y hacer el intercambio de sesión sin tokens privilegiados en cliente. |
| ENGINEERING WORK | Construir y certificar bridge Firebase→Supabase, endpoint de intercambio, importación de hash o validación controlada, idempotencia, mapa, perfil, linking de sesión, observabilidad y rollback. |
| REQUIRED ARTIFACTS | Contrato de bridge, threat model, endpoint server-side, política de ownership, ledger, manejo de duplicados, pruebas de replay/race, piloto, rollback y matriz de soporte. |
| PRODUCTION DEPENDENCIES | Firebase Auth runtime o verificador server-side autorizado, Supabase Admin API, esquema de perfil/onboarding/foto, mapa seguro y política de sesión. |
| EMAIL_VERIFIED BEHAVIOR | Requiere decidir si el estado Firebase se copia, se transforma en `email_confirm`, o exige verificación nueva. No está resuelto. |
| PASSWORD BEHAVIOR | Podría conservarse sólo si el bridge valida Firebase o si se dispone de importación scrypt equivalente. No está demostrado para un primer-login real. |
| UID CONTINUITY | Requiere mapa; no convierte el UID Firebase en el UUID Supabase. |
| PROFILE CONTINUITY | Parcial como máximo; requiere fuente de perfil legacy y reglas explícitas. No hay linking automático probado. |
| ROLLBACK | Complejo: una primera entrada puede crear Auth, perfil, mapa y sesión. Requiere compensación transaccional/idempotente sin invalidar indebidamente la cuenta Firebase. |
| LAUNCH IMPACT | No es una vía segura para el switch público actual. Mantenerla como opción daría una promesa de continuidad que la arquitectura no puede cumplir hoy. |

## Qué sí existe y qué no

Existe un adaptador de sesión Supabase y un puente bearer para foto en la foundation V2. Eso no es un bridge de autenticación Firebase→Supabase. La auditoría de aislamiento legacy registra que no existe `exchangeSupabaseToken` ni equivalente y que `user_migration_map` no tiene lector/escritor en la aplicación.

**Conclusión:** C se descarta del paquete de lanzamiento actual; sólo puede reabrirse como proyecto de ingeniería separado, con un nuevo gate y evidencia end-to-end.


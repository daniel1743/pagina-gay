# OPTION B — CONTROLLED FIREBASE AUTH MIGRATION

**Clasificación:** continuidad histórica potencial; no lista para producción.  
**Estado:** `SAFE_TODAY = NO`; `BLOCKS_PUBLIC_SWITCH_IF_REQUIRED = YES`.

| Campo | Evaluación |
|---|---|
| USER EXPERIENCE | Para el subconjunto elegible, login V2 con la misma contraseña Firebase y sin reset. Casos sin hash utilizable, duplicados, colisiones o política no resuelta salen a recovery/cuarentena. |
| SECURITY RISK | Alto si se importa sin custodia de secretos, sin resolver ownership, sin mapa 1:1, sin perfil seguro o si se marca como verificado un email no verificado sin política explícita. |
| ENGINEERING WORK | Export autorizado, construcción de `$fbscrypt$` fuera del repo, import idempotente Admin API, ledger UID→UUID server-only, perfil explícito o trigger certificado, onboarding/foto, verificación post-import y rollback por lote. |
| REQUIRED ARTIFACTS | Export Auth del proyecto correcto, parámetros scrypt fuera del repo, decisión de email, resolución de duplicados, mapa, patch/DDL aprobado, importador, verificador, manifiesto de lote y plan de rollback. |
| PRODUCTION DEPENDENCIES | Acceso autorizado a Firebase Auth correcto; Admin API Supabase; esquema live compatible; `user_migration_map` con constraints/RLS/grants certificados; profile linkage; onboarding/foto; soporte y ventana controlada. |
| EMAIL_VERIFIED BEHAVIOR | `email_confirm=true` preservaría login inmediato pero convertiría también `emailVerified=false` en confirmado; `email_confirm=emailVerified` preservaría el estado pero bloquearía a los no verificados. La política está sin resolver. |
| PASSWORD BEHAVIOR | La misma contraseña es técnicamente posible para hashes Firebase scrypt compatibles. La prueba existente es sintética en QA, no una importación real. |
| UID CONTINUITY | No como `auth.users.id`: los UUID destino son nuevos. Requiere mapa privado Firebase UID→Supabase UUID y metadata espejo. |
| PROFILE CONTINUITY | Parcial. El export Auth no basta para el perfil Firestore; la creación explícita de perfil fue probada, pero el trigger no está certificado y el esquema live no está listo para todo V2. |
| ROLLBACK | Firebase permanece intacto. En Supabase se debe deshabilitar preferentemente por lote; borrar puede cascadear perfil/mapeos/contenido. Requiere snapshot/manifiesto y reglas de compensación antes del import. |
| LAUNCH IMPACT | Bloquea el switch público si la continuidad transparente es un requisito de lanzamiento. Si el Owner prioriza velocidad, la ruta A evita este bloqueo. |

## Evidencia y límites

- QA: GoTrue v2.197.0 aceptó un `$fbscrypt$` sintético; login/logout/login volvió al mismo `user.id`.
- QA: usuarios creados por Admin API no recibieron perfil automáticamente; el trigger no está certificado.
- Local: pruebas de mapa y patch son preparatorias; la estructura live no quedó certificada.
- La foundation declara `NO-GO` para producción por los bloqueadores B01–B05, además de duplicados, email no verificado y posibles colisiones.

No se debe presentar esta opción como “implementada” ni como consecuencia de la synthetic scrypt proof.


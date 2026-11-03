# OWNER DECISION MATRIX

| OPTION | SAFE_TODAY | WORK_REMAINING | BLOCKS_PUBLIC_SWITCH | USER_FRICTION | ACCOUNT_CONTINUITY | RECOMMENDED_IF_OWNER_PRIORITY_IS_SPEED | RECOMMENDED_IF_OWNER_PRIORITY_IS_CONTINUITY |
|---|---|---|---|---|---|---|---|
| A — RE-REGISTER / RECOVER IN SUPABASE | **YES, como estrategia de identidad**; depende del readiness general de V2 | Validar/operar signup y recovery, soporte de colisiones, esquema V2 de perfil/onboarding/foto | **NO**, como estrategia de identidad; el esquema V2 general sigue siendo prerequisito | Alta: nueva contraseña, perfil/foto/política; recovery para colisiones | Baja/Parcial | **SÍ** | **NO** |
| B — CONTROLLED FIREBASE AUTH MIGRATION | **NO** | Export/secretos fuera de repo, parámetros scrypt, policy email, duplicados, mapa, schema/profile/onboarding, piloto, rollback | **SÍ**, si continuidad transparente es requisito | Baja para elegibles; recovery para excepciones | Alta potencial, pero parcial y no certificada | **NO** | **SÍ, sólo después de completar prerequisitos y nuevo GO** |
| C — LAZY FIRST-LOGIN MIGRATION | **NO** | Bridge Firebase→Supabase completo, seguridad, sesión, mapa, perfil, colisiones, rollback, E2E | **SÍ** si se intenta prometer continuidad lazy | Baja en teoría; incierta en fallos | Potencial, no demostrada | **NO** | **NO todavía; proyecto separado** |

## Lectura para el Owner

- Elegir velocidad favorece A, aceptando fricción y continuidad histórica limitada.
- Elegir continuidad favorece B como objetivo futuro, pero no habilita el lanzamiento hoy.
- C no debe seleccionarse con la evidencia actual: sería una promesa de producto sin bridge implementado.


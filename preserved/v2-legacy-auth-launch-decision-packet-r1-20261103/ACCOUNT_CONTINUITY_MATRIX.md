# ACCOUNT CONTINUITY MATRIX

| Pregunta | Resultado hoy | Razón |
|---|---|---|
| `CAN_EXISTING_FIREBASE_USER_LOGIN_TODAY_IN_V2_WITH_OLD_PASSWORD` | **NO** | V2 no tiene una ruta Firebase→Supabase certificada hoy. La prueba scrypt es sintética en QA y no es importación real. |
| `CAN_EMAIL_VERIFIED_BE_PRESERVED_TODAY` | **POLICY_UNRESOLVED** | Se puede técnicamente elegir una política de `email_confirm`, pero el Owner no ha decidido el tratamiento de los no verificados. |
| `CAN_FIREBASE_UID_BE_PRESERVED_AS_SUPABASE_UID` | **REQUIRES_MAP** | El destino usa UUID Supabase; el UID Firebase no se conserva como `auth.users.id`. Se necesita ledger privado 1:1. |
| `CAN_HISTORICAL_CONTENT_BE_LINKED_TO_NEW_ACCOUNT` | **PARTIAL** | Puede conservarse como archivo y, con trabajo separado, representarse; no hay linking automático seguro de autoría a la cuenta nueva. |

## Desglose por tipo de cuenta

| Tipo | Login V2 hoy | Password antigua | Continuidad |
|---|---|---|---|
| Firebase email/password | No certificado hoy | Sólo potencialmente con Option B y prerequisitos | Parcial futura |
| Firebase anónimo | No | No aplica | No se migra como cuenta |
| Duplicado de email | No automático | Recovery/cuarentena | Requiere ownership |
| Email colisionado en Supabase | No automático | Recovery asistida | Cuenta destino intocable hasta resolver |
| Histórico OPIN/Chat | No es login | No aplica | Archivo separado; no claim automático |

## Interpretación

“Continuidad” no significa sólo que el email vuelva a abrir una sesión. Para ser completa tendría que cubrir credencial, estado de verificación, identidad, perfil, onboarding y contenido histórico con atribución segura. La evidencia actual sólo demuestra una pieza criptográfica sintética.


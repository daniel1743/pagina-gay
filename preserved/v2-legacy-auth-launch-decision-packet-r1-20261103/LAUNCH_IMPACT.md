# LAUNCH IMPACT

## Impacto común

El estado de identidad no sustituye los gates generales de V2. La evidencia previa mantiene como dependencias independientes el perfil live, onboarding, política/edad, foto y elegibilidad. Este paquete no los cambia ni los certifica.

## Option A

Permite presentar V2 como una experiencia nueva con re-registro/recuperación. El copy debe ser transparente: la persona no está “recuperando” automáticamente su cuenta Firebase salvo que complete el flujo permitido por Supabase. La fricción principal es nueva contraseña y posible soporte manual.

## Option B

No debe entrar en el public switch como comportamiento prometido. Si el Owner exige login con la contraseña antigua, la ventana pública queda bloqueada hasta cerrar los prerequisitos y obtener un GO nuevo. Importar parcialmente sería peor que declarar recuperación, porque podría crear cuentas sin perfil, sin mapa o con estado de email incorrecto.

## Option C

No debe exponerse como fallback silencioso. Sin bridge Firebase→Supabase, el primer login no puede convertirse de forma demostrable en una sesión V2. Implementarlo después requeriría un gate propio, threat model y pruebas de concurrencia/rollback.

## Comunicación mínima segura

- No prometer conservación de contraseña Firebase en el lanzamiento actual.
- No prometer conservación de UID Firebase como UUID Supabase.
- No prometer autoría histórica automática.
- No enviar resets o correos masivos sin autorización específica.
- Mantener Firebase legacy intacto mientras exista la dependencia histórica.


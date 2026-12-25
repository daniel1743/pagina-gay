# OD-L5 — EVALUACIÓN DE CANAL DE SOPORTE PRE-LOGIN (DECISIÓN S-01)
## RECONCILIACIÓN FACTUAL Y DE GOBERNANZA (R1)

- **Problema Operativo**:
  Actualmente, la ruta `/soporte` está encapsulada dentro del layout protegido `_app` y sólo admite usuarios con sesión `bootstrap` (incorporación) o `eligible`. Una persona anónima que:
  1. Intenta registrarse y recibe un error de red o credenciales;
  2. No recibe el correo de confirmación de Supabase;
  3. Olvidó su contraseña y el flujo de recuperación no le responde;
  4. Desea reportar un problema de suplantación antes de crear cuenta;
  5. Desea ejercer derechos de baja o supresión de datos (dado que el botón de baja en `/perfil` se encuentra en estado `Pendiente`);
  **no tiene hoy ningún canal de contacto en la interfaz web pública.**

---

## 1. Análisis Comparativo de Opciones Técnicas

| Opción | Descripción Técnica | IMPLEMENTATION_COST | PRIVACY_IMPACT | ABUSE_SPAM_RISK | LAUNCH_FRICTION | RECOMMENDED_FOR_MVP |
|---|---|---|---|---|---|---|
| **1. `PUBLIC_SUPPORT_EMAIL`** | Publicar una dirección de correo de contacto directo (ej. `ayuda@chactivo.com`) en el footer de la Landing y en la pantalla de login/registro. | **Bajo** (Sólo copy frontend + verificar buzón MX del dominio). | **Bajo** (El usuario decide voluntariamente qué escribir en su cliente de correo). | **Medio** (Exposición a crawlers y spam si no se ofusca el mailto). | **Mínima** (Despliegue inmediato sin código backend nuevo). | **`SÍ (RECOMENDADA TÉCNICAMENTE)`** |
| **2. `LOGIN_HELP_ROUTE`** | Crear una ruta pública informativa estática (`/ayuda-acceso`) con guía de troubleshooting y botón de correo. | **Bajo-Medio** (Crear un archivo de ruta estática + copy guiado). | **Nulo** (Página puramente informativa sin recolección de datos). | **Nulo** (No hay formulario ni endpoints expuestos). | **Baja** (Añade una pantalla simple sin dependencias de base de datos). | **`SÍ (COMPLEMENTARIA)`** |
| **3. `PUBLIC_SUPPORT_FORM`** | Crear un formulario público de tickets con captcha (hCaptcha/Cloudflare Turnstile) que envíe mensajes anónimos a backend. | **Alto** (Requiere endpoint público anónimo, integración con captcha, rate limiting estricto y buzón de tickets). | **Medio-Alto** (Almacena datos personales de personas no autenticadas en base de datos). | **Muy Alto** (Blanco constante de bots de spam si falla el captcha). | **Alta** (Retrasaría el lanzamiento por desarrollo y QA de seguridad). | **`NO (DIFERIR A V2.1)`** |
| **4. `NO_PRELOGIN_SUPPORT`** | Mantener el estado actual: no ofrecer canal pre-login; el soporte solo existe una vez iniciada la sesión. | **Cero** (No se toca nada). | **Nulo**. | **Cero**. | **Media-Alta** (Frustración y pérdida de usuarios con fallos de entrega de correo SMTP). | **`NO RECOMENDADA`** |

---

## 2. Recomendación Técnica para Decisión del Owner

Para el lanzamiento MVP V2.0, la combinación óptima es:
1. **Adoptar `PUBLIC_SUPPORT_EMAIL`**:
   Configurar y verificar previamente el buzón `ayuda@chactivo.com` (o el que defina el Owner).
2. **Añadir enlace sutil en `/entrar` y `/crear-cuenta`**:
   Un texto breve al pie: *"¿Tienes problemas para acceder? Escríbenos a ayuda@chactivo.com"*.
3. **Servir temporalmente como canal para solicitudes ARCO / Bajas manuales**:
   Hasta que en V2.1 se implemente el autoservicio completo de eliminación de cuenta.
4. **Diferir el formulario interactivo de soporte anónimo (`PUBLIC_SUPPORT_FORM`) para V2.1**, evitando complejidades de rate limiting y captchas en el lanzamiento inmediato.

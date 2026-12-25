# INVENTARIO DE SUPERFICIES DE COPY PÚBLICO — CHACTIVO V2.0 MVP

Este inventario cataloga todas las superficies de texto visibles de Chactivo V2 (`v2-integration/approved`), identificando su tipo de acceso, archivo fuente, propósito de producto y estado de gobernanza.

---

## 1. Superficies Públicas Principales

| Superficie | URL | Archivo Fuente | Componente Principal | Propósito / Alcance | Estado de Copy |
|---|---|---|---|---|---|
| **Landing Principal** | `/` | `src/routes/index.tsx` | `LandingShell`, `Assistant` | Presentación del servicio a visitantes anónimos | Contiene mención a "chat privado" y "Salas en vivo" (Requiere ajuste) |
| **SEO: Global** | `/global` | `src/routes/global.tsx` | `PreservedPage` | Entrada SEO histórica para Chile | Contiene menciones heredadas de OPIN y privado (Requiere ajuste) |
| **SEO: Santiago** | `/santiago` | `src/routes/santiago.tsx` | `PreservedPage` | Entrada SEO local para Santiago/RM | Contiene menciones heredadas de OPIN y privado (Requiere ajuste) |
| **SEO: Mayores de 30** | `/mas-30` | `src/routes/mas-30.tsx` | `PreservedPage` | Entrada temática histórica | Contiene enlaces a OPIN y salas múltiples (Requiere ajuste) |
| **SEO: Chat Gay Chile** | `/chat-gay-chile` | `src/routes/chat-gay-chile.tsx` | `PreservedPage` | Entrada histórica no indexada | Reconciliado con derivación a `/legal/normas` |
| **SEO: FAQ** | `/faq` | `src/routes/faq.tsx` | `PreservedPage` | Preguntas frecuentes públicas | Contiene mención a Premium y salas múltiples (Requiere ajuste) |
| **SEO Internacional** | `/ar/*`, `/br/*`, `/mx/*`, `/es/*` | `src/routes/(ar\|br\|mx\|es)/**` | `PreservedPage` | Entradas regionales preservadas | Contienen menciones a OPIN y salas múltiples (Requiere ajuste) |

---

## 2. Superficies de Autenticación y Acceso

| Superficie | URL | Archivo Fuente | Componente Principal | Propósito / Alcance | Estado de Copy |
|---|---|---|---|---|---|
| **Inicio de Sesión** | `/entrar` | `src/routes/entrar.tsx` | `LoginForm` (`AuthForms.tsx`) | Acceso de usuarios existentes | Head menciona "chat privado"; copy interno honesto ("cuenta V1 no continúa") |
| **Registro** | `/crear-cuenta` | `src/routes/crear-cuenta.tsx` | `RegisterForm` (`AuthForms.tsx`) | Alta de nuevos usuarios | Transparente: autodeclaración 18+, explica que términos y normas están pendientes de aprobación |
| **Recuperación** | `/recuperar` | `src/routes/recuperar.tsx` | `RecoverForm` (`AuthForms.tsx`) | Solicitud de restablecimiento | "Si el correo existe, recibirás un enlace". Servicio en backend pendiente de certificación |
| **Restablecer** | `/restablecer` | `src/routes/restablecer.tsx` | `ResetForm` (`AuthForms.tsx`) | Cambio de contraseña por token | Formulario honesto de dos campos |
| **Auth Callback** | `/auth/callback` | `src/routes/auth/callback.tsx` | Route loader | Retorno de confirmación de correo / recovery | Sin copy de marketing |

---

## 3. Proceso de Incorporación (Onboarding)

| Superficie | URL | Archivo Fuente | Componente Principal | Propósito / Alcance | Estado de Copy |
|---|---|---|---|---|---|
| **Hub de Incorporación** | `/incorporacion/` | `src/routes/incorporacion/index.tsx` | `Onboarding`, `Requirements` | Checklist de 4 pasos para nuevos usuarios | `NORMS_RECORDABLE = false`: explica explícitamente que la casilla no se puede marcar porque falta registro en backend |
| **Paso de Foto** | `/incorporacion/foto` | `src/routes/incorporacion/foto.tsx` | `PhotoStep`, `PhotoPipeline` | Subida y activación de foto obligatoria | Altamente riguroso: explica desenfoque obligatorio, foto privada y sin promesas de revelado social |

---

## 4. Superficies Legales Públicas

| Superficie | URL | Archivo Fuente | Componente Principal | Propósito / Alcance | Estado de Copy |
|---|---|---|---|---|---|
| **Términos de Uso** | `/legal/terminos` | `src/routes/legal/$slug.tsx` | `Legal` (`DOCS['terminos']`) | Términos del servicio | "Texto en preparación". No se publica borrador como vigente |
| **Privacidad** | `/legal/privacidad` | `src/routes/legal/$slug.tsx` | `Legal` (`DOCS['privacidad']`) | Política de tratamiento de datos | "Texto en preparación". No se publica borrador como vigente |
| **Normas de Comunidad** | `/legal/normas` | `src/routes/legal/$slug.tsx` | `Legal` (`DOCS['normas']`) | Reglas de convivencia | "La versión definitiva está en preparación". Sin versión inventada |
| **Centro de Seguridad** | `/legal/seguridad` | `src/routes/legal/$slug.tsx` | `Legal` (`DOCS['seguridad']`) | Medidas de moderación y protección | "Contenido en preparación". Sin afirmaciones absolutas |
| **Normas Legacy** | `/normas-comunidad` | `src/routes/normas-comunidad.tsx` | Route redirect | Redirección 301 permanente a `/legal/normas` | Texto V1 preservado sólo en forense; no se publica |

---

## 5. Superficies Autenticadas del MVP V2.0

| Superficie | URL | Archivo Fuente | Componente Principal | Propósito / Alcance | Estado de Copy |
|---|---|---|---|---|---|
| **Ahora (Resumen)** | `/ahora` | `src/routes/_app/ahora.tsx` | `AhoraBody`, `ContinueSection` | Resumen de actividad reciente | Muestra "No tienes conversaciones ni solicitudes pendientes" cuando V2.1 está inactivo |
| **Chat / Principal** | `/chat/salas/$threadId` | `src/routes/_app/chat/salas/$threadId.tsx` | `ChatShell`, `ThreadView` | Sala de conversación pública | Certificada para sala única canónica (`Principal`) |
| **Personas** | `/personas` | `src/routes/_app/personas.tsx` | `Personas`, `Filtered`, `Grid` | Directorio de usuarios activos | Limpio en gate anterior: filtros mágicos y badges eliminados; Ver perfil activo |
| **Perfil Propio** | `/perfil` | `src/routes/_app/perfil.tsx` | `OwnProfile`, `ProfileTabs` | Perfil y ajustes del usuario | Limpio en gate anterior: pestañas futuras y foto adicional ocultadas; datos y edición activos |
| **Perfil Ajeno** | `/u/$personId` | `src/routes/_app/u/$personId.tsx` | `PublicProfile`, `ProfileHeader` | Vista pública de otro usuario | Aislado en gate anterior: acciones de contacto V2.1 ocultadas; Block/Report preservados |
| **Ajustes** | `/ajustes/$section` | `src/routes/_app/ajustes/$section.tsx` | `Settings`, `Privacy`, `Blocked` | Preferencias y configuraciones | Transparente: alerta de que el servicio de actualización de privacidad no está certificado |
| **Notificaciones** | `/notificaciones` | `src/routes/_app/notificaciones.tsx` | `NotificationFeed`, `NotificationOptIn` | Historial de avisos en la app | Push declarado honestamente: activo en navegador pero entrega push pendiente de backend |
| **Soporte** | `/soporte` | `src/routes/_app/soporte/index.tsx` | `SupportUnavailable` | Canal de ayuda | "El envío de mensajes de soporte todavía no está habilitado". Enlaces a `/faq` y `/legal/normas` |

---

## 6. Asistente y Base de Conocimiento (Assistant KB)

| Componente | Archivo Fuente | Rol / Contenido | Observaciones de Reconciliación |
|---|---|---|---|
| **Asistente UI** | `src/components/v2/Assistant.tsx` | Widget de preguntas en Landing | `VISIBLE_TOPICS` oculta `opin` y `esencias`. Servicio en prod falla cerrado (`BACKEND_NOT_READY`) |
| **KB de Respuestas** | `src/proposals/assistantKb.ts` | 36 respuestas canónicas estáticas | Contiene respuestas históricas aprobadas en R3 que mencionan OPIN, salas múltiples y revelado |

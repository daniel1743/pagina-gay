# AUDITORÍA DE COPY DE AUTENTICACIÓN E INCORPORACIÓN — CHACTIVO V2.0 MVP

- **Alcance**: Superficies de acceso, registro, recuperación y flujo de incorporación (`/incorporacion/*`).
- **Archivos Auditados**:
  - `src/routes/entrar.tsx`
  - `src/routes/crear-cuenta.tsx`
  - `src/routes/recuperar.tsx`
  - `src/routes/restablecer.tsx`
  - `src/components/v2/AuthForms.tsx`
  - `src/routes/incorporacion/index.tsx`
  - `src/routes/incorporacion/foto.tsx`

---

## 1. Superficie de Inicio de Sesión (`/entrar`)

### 1.1 Metadatos de Ruta (`src/routes/entrar.tsx`)
```tsx
head: () => publicHead(
  'Entrar',
  'Entra en Chactivo para acceder a las salas, al chat privado y a las personas.',
  '/entrar',
  false
)
```
- **Hallazgo**: El `head` de la página promete «acceder a las salas, al chat privado y a las personas».
- **Diagnóstico**: Inconsistente con V2.0 MVP («chat privado» está apagado; la sala activa es `Principal`).
- **Acción (Candidate Diff)**: Proponer reemplazo por:
  `'Entra en Chactivo para acceder a la conversación en vivo y a las personas.'`

### 1.2 Formulario de Login (`LoginForm` en `AuthForms.tsx`)
- **Título**: `"Entrar"` | Subtítulo: `"Entra con tu cuenta de Chactivo."` (`CORRECTO`)
- **Manejo de Cuentas Legacy**:
  ```text
  ¿Tenías cuenta en la versión anterior?
  Esa cuenta no continúa aquí. Crea una nueva y entras en un minuto.
  ```
  *(Excelente: evita frustraciones de usuarios con contraseñas antiguas que ya no son válidas).*
- **Error de Credenciales**:
  `"El correo o la contraseña no coinciden. Si venías de la versión anterior, tu contraseña no funciona aquí."`
  *(Cumple con seguridad: no revela si el correo existe en la base de datos).*
- **Error BACKEND_NOT_READY**:
  `"El acceso aún no está habilitado. Estamos preparando las cuentas. Tus datos no se enviaron ni se guardaron; puedes intentarlo más adelante."`
  *(Honesto y no destructivo ante caídas del backend).*

---

## 2. Superficie de Registro (`/crear-cuenta`)

### 2.1 Formulario de Registro (`RegisterForm` en `AuthForms.tsx`)
- **Subtítulo**: `"Es gratis. Después completarás tu perfil con una foto."` (`CORRECTO`)
- **Aviso de Cuenta Nueva**:
  `"Esta es una cuenta nueva. No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto."` (`CORRECTO`)
- **Correo y Confirmación**:
  - `hint="Lo usaremos para confirmar tu cuenta."`
  - En caso de requerir confirmación: `"Revisa tu correo: Te enviamos un enlace para confirmar tu cuenta."`
  - **Advertencia Operacional**: La configuración de entrega de correos de Supabase en producción debe ser probada en vivo antes de dar por garantizada la confirmación por email inmediata. El texto actual es prudente pero no debe afirmar que el correo llega instantáneamente si los límites SMTP aplican.
- **Autodeclaración de Edad**:
  `"Tengo 18 años o más."` (`CORRECTO`: autodeclaración simple, no finge un contrato complejo no firmado).
- **Aviso sobre Documentos Legales**:
  ```text
  Antes de participar verás y aceptarás los términos, la privacidad y las normas cuando estén publicados.
  Todavía no hay una versión aprobada, así que ahora no te pedimos aceptar un texto que no existe.
  ```
  *(Exemplar: máxima transparencia jurídica. No finge consentimiento sobre borradores no aprobados).*

---

## 3. Recuperación de Contraseña (`/recuperar` y `/restablecer`)

- **Ruta `/recuperar`**:
  `"Si el correo existe, recibirás un enlace. Revisa también tu carpeta de spam."`
  *(Correcto: no confirma existencia del usuario).*
- **Estado de Capacidad**:
  En `capabilities.json`, las operaciones `auth.requestRecovery` y `auth.completeRecovery` figuran como `AVAILABLE_AFTER_BOUNDED_FIX` (`available: false`, `reasonCode: BACKEND_NOT_READY`). Si un usuario solicita recuperación, el formulario renderiza:
  `"El acceso aún no está habilitado... puedes intentarlo más adelante."`
  *(No inventa un éxito falso si el servicio de correo no está disponible).*

---

## 4. Hub de Incorporación (`/incorporacion/`)

### 4.1 Pasos del Onboarding
1. `Confirma tu correo`
2. `Tu edad`
3. `Las normas de la comunidad`
4. `Tu foto`

### 4.2 Gobernanza de Normas (`NORMS_RECORDABLE = false`)
En `src/routes/incorporacion/index.tsx`, el paso 3 maneja:
```tsx
const NORMS_RECORDABLE = false;
...
<Checkbox checked={normsAccepted} onChange={setNormsAccepted} disabled={!NORMS_RECORDABLE}>
  He leído y acepto las normas de la comunidad.
</Checkbox>
{!NORMS_RECORDABLE && (
  <p className="text-[13px] leading-snug text-fg-muted">
    Paso pendiente: falta aceptar las normas. La aceptación sólo cuenta cuando queda registrada en el servidor,
    y ese registro todavía no existe, así que esta casilla no se puede marcar.
  </p>
)}
```
- **Evaluación**: Cumple estrictamente con el bloqueo de Owner (`BLOCKED_OWNER_DECISION`). La UI no simula una aceptación jurídica en local que el backend de producción no persiste.

---

## 5. Paso de Foto Obligatoria (`/incorporacion/foto`)

El copy visible en `PhotoStep` de `src/routes/incorporacion/foto.tsx` ha sido auditado con el siguiente desglose:

1. **Unicidad y Política de Rostro**:
   - *Texto*: `"Pedimos una foto porque aquí cada cuenta es una persona. No es para publicarla: es para que nadie pueda tener dos cuentas y desaparecer."*
   - *Evaluación*: Alineado con la política anti-suplantación.
2. **Desenfoque y Privacidad del Original**:
   - *Texto*: `"Tu foto original es privada. Los demás ven una versión desenfocada. La foto completa no se muestra a otras personas en esta versión."*
   - *Evaluación*: Impecable. No promete revelado social V2.1.
3. **Restricción de Publicación**:
   - *Texto*: `"No se publica sola. La foto completa no se publica ni se comparte con otras personas en esta versión."*
   - *Evaluación*: Conforme a las capacidades cerradas de V2.0.
4. **Acceso de Moderación y Soporte**:
   - *Texto*: `"Acceso restringido. Sólo el equipo autorizado puede acceder al original, y únicamente para seguridad, moderación o soporte."*
   - *Evaluación*: Factual y ajustado a la realidad operativa.

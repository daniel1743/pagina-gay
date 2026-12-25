# VERIFICACIÓN DE ENLACES Y HONESTIDAD TÉCNICA EN AJUSTES — CHACTIVO V2.0 MVP

- **Superficies**: `/perfil` (`ProfileSettings`), `/ajustes/$section`, Menú de Cuenta (`AppShell`)
- **Archivos Auditados**:
  - `src/routes/_app/perfil.tsx`
  - `src/routes/_app/ajustes/$section.tsx`
  - `src/components/v2/layout/AppShell.tsx`
  - `src/components/v2/notifications/NotificationOptIn.tsx`

---

## 1. Verificación de Rutas y Enlaces en `ProfileSettings` (`/perfil`)

| Fila de Ajuste | Tipo de Control | Destino / Enlace | Estado de Ruta | Evaluación de Copy y Honestidad |
|---|---|---|---|---|
| **Privacidad** | `Link` | `/ajustes/privacidad` | `VÁLIDA (200)` | Enlace activo. Subtítulo: *"Quién ve tu perfil, fotos y presencia"*. |
| **Notificaciones** | `Link` | `/ajustes/notificaciones` | `VÁLIDA (200)` | Enlace activo. Subtítulo: *"Push, correo y qué te avisamos"*. |
| **Apariencia** | `Link` | `/ajustes/apariencia` | `VÁLIDA (200)` | Enlace activo. Subtítulo: *"Tema claro, oscuro o el del sistema"*. |
| **Personas bloqueadas** | `Link` | `/ajustes/bloqueos` | `VÁLIDA (200)` | Enlace activo. Subtítulo: *"Revisa o desbloquea"*. |
| **Seguridad y verificación** | `div` (no operable) | Ninguno (`null`) | `SIN ENLACE MUERTO` | Renderiza badge *"Pendiente"*. No finge un control ni conduce a un 404. |
| **Eliminar cuenta** | `div` (no operable) | Ninguno (`null`) | `SIN ENLACE MUERTO` | Renderiza badge *"Pendiente"*. Subtítulo honesto: *"Cerrar la cuenta y qué ocurre con tus datos"*. No promete plazos de gracia inexistentes ni inventa políticas de retención. |

---

## 2. Navegación Local de Ajustes (`SettingsNav` en `/ajustes/$section`)

Las cuatro pestañas corresponden a claves declaradas en `SECTIONS` con validación estricta en `beforeLoad`:
- `/ajustes/privacidad`: Activa, validada contra `notFound()`.
- `/ajustes/notificaciones`: Activa, validada contra `notFound()`.
- `/ajustes/bloqueos`: Activa, validada contra `notFound()`.
- `/ajustes/apariencia`: Activa, validada contra `notFound()`.
- **Rutas no reconocidas**: Cualquier otro slug (ej. `/ajustes/invalido`) arroja `notFound()` correctamente sin estados rotos.

---

## 3. Honestidad Técnica en Controles de Ajustes

### 3.1 Privacidad (`Privacy` en `ajustes/$section.tsx`)
- **Estado de Capacidad**: `preferences.updatePrivacy` está inactiva (`available: false`).
- **Comportamiento en UI**:
  - Los tres switches (`Ocultarme en Personas`, `Mostrar cuando estoy en línea`, `Recibir solicitudes de chat`) se muestran en su estado real devuelto por `preferences.get`, pero **deshabilitados**.
  - **Aviso Informativo**:
    ```text
    Todavía no puedes cambiar estas preferencias.
    El servicio de privacidad aún no está certificado. Los interruptores muestran tu estado actual y se podrán cambiar cuando lo esté.
    ```
  - **Accesibilidad**: Todos los interruptores tienen `aria-describedby` vinculado al identificador de la nota explicativa.

### 3.2 Notificaciones (`NotificationSettings` en `NotificationOptIn.tsx`)
- **Estado de Capacidad**: `notificationPreferences.read` está `NOT_IMPLEMENTED_YET`.
- **Comportamiento en UI**:
  - No se renderizan 21 switches falsos ni controles desconectados.
  - La UI explica abiertamente:
    `"Hoy no hay ningún interruptor: el servicio de preferencias por categoría todavía no está certificado."`
  - Se listan las 8 categorías canónicas sólo como texto referencial (`li` sin rol de control interactivo).

### 3.3 Menú de Cuenta en `AppShell`
- `Mi perfil` -> `/perfil` (Válido)
- `Ajustes y privacidad` -> `/ajustes/privacidad` (Válido)
- `Centro de seguridad` -> `/legal/seguridad` (Válido)
- `Ayuda y soporte` -> `/soporte` (Válido)
- `Cerrar sesión` -> `auth.signOut` (Válido)
- **Conclusión**: Cero enlaces rotos, cero dead-ends, cero promesas no operativas.

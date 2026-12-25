# RECONCILIACIÓN DE COPY: PERFIL Y PERSONAS — CHACTIVO V2.0 MVP

- **Superficies**: `/perfil`, `/personas`, `/u/$personId`
- **Archivos Auditados**:
  - `src/routes/_app/perfil.tsx`
  - `src/routes/_app/personas.tsx`
  - `src/routes/_app/u/$personId.tsx`
  - `src/components/v2/ProfileHeader.tsx`

---

## 1. Superficie de Perfil Propio (`/perfil`)

### 1.1 Controles Certificados Preservados
- **Editar perfil**: Acceso al componente modal `ProfileEditor` (edición de nombre visible, ciudad y biografía).
- **Cambiar foto principal**: Menú contextual sobre el mosaico de foto que navega a `/incorporacion/foto`.
- **Ver como otros**: Enlace a `/u/$personId` que permite verificar la proyección pública propia.
- **Datos de Perfil**: Nombre visible, ciudad elegida, biografía y estado de presencia.
- **Ajustes y Secciones**: Lista `ProfileSettings` que enlaza a las cuatro secciones funcionales de `/ajustes/$section`.

### 1.2 Limpieza de Funciones Futuras (Certificada en `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_R1`)
- **Pestañas no funcionales ocultadas**:
  Las pestañas `Comentarios`, `Mis OPIN` y `Reacciones` ya no se presentan en la vista MVP V2.0. `ProfileTabs` renderiza únicamente las pestañas listas (`Fotos`), eliminando la sensación de controles rotos o deshabilitados.
- **Mosaico de fotos adicionales ocultado**:
  El botón `AddPhotoTile` ("Agregar foto") y su copy asociado (*"Las fotos adicionales y sus «me gusta» se habilitarán cuando el servicio esté disponible"*) han quedado fuera del render de `OwnProfile`.
- **Implementación futura intacta**:
  Los componentes y la estructura de datos se mantienen en el código fuente para habilitación futura en V2.1.

---

## 2. Superficie de Personas (`/personas`)

### 2.1 Navegación y Funciones Certificadas Preservadas
- **Listado y Filtros Activos**: Filtros `Todos` y `En línea`.
- **Buscador**: Búsqueda por texto (nombre visible, comuna o palabra clave en biografía).
- **Paginación por Cursor**: Botón `Cargar más` y texto de cierre de colección: *"Has visto a todas las personas disponibles."*
- **Tarjeta de Persona (`PersonCard`)**: Fotografía desenfocada, nombre, comuna y estado de presencia.
- **Vista Rápida (`QuickView`)**: Drawer con información del perfil y botón funcional *"Ver perfil"*.

### 2.2 Limpieza de Acciones y Filtros Futuros (Certificada en `V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_R1`)
- **Filtros futuros ocultados**: `Interés mutuo`, `Favoritos` y `Siguiendo` han sido retirados de la barra de filtros visible.
- **Badges sobre tarjeta retirados**: Los iconos desactivados de `HeartIcon` ("Interés") y `StarIcon` ("Favorito") en la esquina superior de `PersonCard` fueron removidos.
- **Botones de acción en QuickView retirados**: La fila de tres botones deshabilitados (`Interés`, `Favorito`, `Seguir`) quedó fuera del drawer.
- **Aislamiento V2.1 preservado**: Las acciones de contacto (`requests.send` y `privateChat.open`) se mantienen cerradas y no se ofrecen al usuario.

---

## 3. Superficie de Perfil Público (`/u/$personId`)

### 3.1 Información y Acciones Visibles
- **Cabecera**: Fotografía desenfocada (`PhotoAvatar`), nombre visible, comuna, biografía y punto de presencia en vivo.
- **Acciones de Seguridad y Moderación**:
  - `BlockAction`: Botón *"Bloquear"* / *"Desbloquear"* con modal de confirmación.
  - `ReportAction`: Botón *"Denunciar"* con diálogo de motivos (`ReportDialog`).

### 3.2 Aislamiento V2.1 Verificado
- Ningún botón de *"Solicitar chat"*.
- Ningún botón de *"Abrir chat privado"*.
- Ningún flujo de *"Solicitar ver foto original"* (Reveal diferido a V2.1).

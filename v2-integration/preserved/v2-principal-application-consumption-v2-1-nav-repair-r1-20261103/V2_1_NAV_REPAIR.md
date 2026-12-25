# Reparación de Navegación V2.1 en Principal

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Superficie**: `/chat/salas`, `/chat`, `ChatParts.tsx`, `ChatShell.tsx`

---

## 1. Problema Identificado

La auditoría previa identificó que en la cabecera de la sección de Chat (`ChatTabs`), renderizada desde `ChatShell.tsx`, se exponían activamente tres pestañas:
1. `Salas` (`/chat/salas`)
2. `Privados` (`/chat/privados`)
3. `Solicitudes` (`/chat/solicitudes`)

Además, `ChatShell.tsx` inyectaba componentes de contadores dinámicos (`badges`):
- `UnreadChatsBadge`: ejecutaba la operación `privateChat.list` en segundo plano.
- `PendingRequestsBadge`: ejecutaba la operación `requests.list` en segundo plano.

Adicionalmente, el copy del placeholder de salas vacías sugería al usuario:
*"Salas públicas por tema. Desde ahí puedes invitar a alguien a privado."*

---

## 2. Reparación Aplicada

### A. Filtrado de Pestañas en `ChatParts.tsx`
Se modificó la constante `TABS` para incluir exclusivamente la pestaña canónica del MVP:
```tsx
// V2.1 / DEFERRED TO POST-MVP:
// Preserved tab definitions for V2.1:
//   { to: '/chat/privados', label: 'Privados', key: 'privados' },
//   { to: '/chat/solicitudes', label: 'Solicitudes', key: 'solicitudes' },
// MVP V2.0 renders only active rooms ('salas'):
const TABS: ReadonlyArray<{ to: '/chat/salas' | '/chat/privados' | '/chat/solicitudes'; label: string; key: 'salas' | 'privados' | 'solicitudes' }> = [
  { to: '/chat/salas', label: 'Salas', key: 'salas' },
];
```
Las definiciones de tipos y rutas preservan compatibilidad completa para la activación futura en V2.1, sin eliminar código ni romper interfaces.

### B. Retiro de Badges de Consulta en `ChatShell.tsx`
Se cambió la invocación de `ChatTabs` en `ChatShell`:
```tsx
// Antes:
<ChatTabs badges={{ privados: <UnreadChatsBadge />, solicitudes: <PendingRequestsBadge /> }} />

// Después:
<ChatTabs />
```
Las funciones `UnreadChatsBadge` y `PendingRequestsBadge` se conservan en el archivo como componentes preservados para V2.1, pero no se montan en el árbol React durante la experiencia MVP V2.0. Con esto se asegura que `privateChat.list` y `requests.list` nunca sean invocados desde Principal.

### C. Reconciliación de Copy en `ChatPlaceholder`
Se ajustó el texto descriptivo de las salas públicas:
```tsx
// Antes:
'Salas públicas por tema. Desde ahí puedes invitar a alguien a privado.'

// Después:
'Salas públicas por tema.'
```

### D. Preservación de Rutas Profundas
Las rutas profundas `/chat/privados/*` y `/chat/solicitudes` continúan existiendo en el árbol de rutas y están protegidas con el componente `HiddenSurface` (`FAIL_CLOSED`), asegurando que ningún acceso directo pueda exponer vistas incompletas y proveyendo un botón de redirección seguro hacia `/chat/salas`.

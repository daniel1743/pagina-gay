# Matriz de Preservación MVP V2.0 vs. Funciones V2.1

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  

---

| Característica / Superficie | Clasificación | Estado en MVP V2.0 | Mecanismo de Preservación V2.1 |
|---|---|---|---|
| **Salas de Chat (`/chat/salas`)** | MVP V2.0 Core | Visible y funcional. Única pestaña visible en `ChatTabs`. | Núcleo de chat público. |
| **Pestaña Privados (`/chat/privados`)** | V2.1 Deferred | Oculta en navegación (`ChatTabs`). No accesible desde menú de salas. | Definición preservada en código para reactivación V2.1. |
| **Pestaña Solicitudes (`/chat/solicitudes`)** | V2.1 Deferred | Oculta en navegación (`ChatTabs`). No accesible desde menú de salas. | Definición preservada en código para reactivación V2.1. |
| **Badge de Privados (`UnreadChatsBadge`)** | V2.1 Deferred | No montado en `ChatShell`. No ejecuta `privateChat.list`. | Componente y hook preservados en `ChatShell.tsx`. |
| **Badge de Solicitudes (`PendingRequestsBadge`)** | V2.1 Deferred | No montado en `ChatShell`. No ejecuta `requests.list`. | Componente y hook preservados en `ChatShell.tsx`. |
| **Rutas directas `/chat/privados/*`** | V2.1 Deferred | Fail-closed vía `HiddenSurface`. Salida a `/chat/salas`. | Rutas conservadas en router TanStack. |
| **Rutas directas `/chat/solicitudes`** | V2.1 Deferred | Fail-closed vía `HiddenSurface`. Salida a `/chat/salas`. | Rutas conservadas en router TanStack. |
| **Reacciones a Mensajes (`message_reactions`)** | V2.1 Deferred | Fail-soft: ausencia de tabla no interrumpe chat ni vacía sala. | Funciones listas para hidratar cuando la tabla exista. |
| **Historial 500 Mensajes en Principal** | MVP V2.0 Core | Totalmente accesible mediante paginación con cursor temporal. | 100% de filas alcanzables sin duplicados. |
| **Citas/Respuestas (`reply_to_id`)** | MVP V2.0 Core | Escritura y lectura relacional por UUID. 33/33 citas resueltas. | Compatible con esquema PostgreSQL canónico. |
| **Copy de salas** | MVP V2.0 Core | Factual: "Salas públicas por tema." Sin promesas de privados. | Sin claims contradictorios o engañosos. |

# Búsqueda de Residuales de Navegación V2.1 en Principal

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Objetivo**: Verificar que no existan residuales visibles o enlaces activos que lleven accidentalmente a superficies V2.1 desde Principal.

---

## 1. Búsqueda de Enlaces a Rutas Diferidas

Búsqueda en componentes activos de `v2-integration/approved/src/components/v2/`:
```text
Pattern: '/chat/privados' | '/chat/solicitudes'
```

### Hallazgos y Clasificación:
1. `ChatParts.tsx`:
   - `TABS`: Contiene únicamente `{ to: '/chat/salas', label: 'Salas', key: 'salas' }`.
   - Comentarios: Preservan las definiciones de V2.1 para Privados y Solicitudes.
   - Resultado: **LIMPIO (0 enlaces expuestos en navegación)**.
2. `ChatShell.tsx`:
   - `ChatTabs`: Montado como `<ChatTabs />` sin badges.
   - `InboxList` / `RequestsPane`: Montados sólo si `section === 'privados'` o `section === 'solicitudes'`. En el flujo MVP, `section` en Principal es exclusivamente `'salas'`.
   - `UnreadChatsBadge` / `PendingRequestsBadge`: Funciones preservadas para V2.1; no montadas en JSX.
   - Resultado: **LIMPIO (0 badges montados, 0 lecturas de background ejecutadas)**.
3. `RequestActions.tsx`:
   - Contiene `<Link to="/chat/privados/$threadId" />` dentro de la superficie diferida de Solicitudes (la cual ya está en `HiddenSurface`). No es accesible desde Principal.
   - Resultado: **AISLADO**.

---

## 2. Búsqueda de Llamadas de Background en Principal

1. `privateChat.list`: Invocado exclusivamente dentro de `UnreadChatsBadge` e `InboxList`. Como ninguno de los dos componentes se monta en la sección `'salas'`, no se dispara ninguna llamada a `privateChat.list`.
2. `requests.list`: Invocado exclusivamente dentro de `PendingRequestsBadge` y `RequestsPane`. Ninguno se monta en la sección `'salas'`, por lo que no se dispara ninguna llamada a `requests.list`.

---

## 3. Estado de Rutas Profundas
- `GET /chat/privados`: Renderiza `HiddenSurface` con texto *"El chat privado todavía no está disponible."* y botón *"Ir a Salas"*.
- `GET /chat/privados/$threadId`: Renderiza `HiddenSurface` con texto *"El chat privado todavía no está disponible."* y botón *"Ir a Salas"*.
- `GET /chat/solicitudes`: Renderiza `HiddenSurface` con texto *"Las solicitudes de chat todavía no están disponibles."* y botón *"Ir a Salas"*.

Conclusión: **CERO RESIDUALES VISIBLES EN PRINCIPAL. AISLAMIENTO 100% CUMPLIDO.**

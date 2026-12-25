# CHACTIVO — ÍNDICE DE UX OLVIDADA DE V1 (R1)

**Estado:** `DESIGN/RESEARCH ONLY` · sin implementación, sin cambios en V1 ni V2, sin SQL, sin backend, sin Production, sin deploy, sin commit.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`.
**Documento hermano (detalle y evidencia):** `CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_R1.md` (U-01…U-51).
**Auditoría previa de funcionalidades:** `CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_R1.md` (F-01…F-26). Este índice es **distinto**: mira navegación, interacción y pantallas.

> V1 es **referencia histórica**, no fuente canónica. Se recuperan **ideas**, no código. Nada se implementa sin autorización explícita.

---

## 1 · Tabla resumen

Leyenda — **V1**: `ACTIVE` · `PARTIAL` · `DEAD_CODE` · `ARCHIVED` · `N/A`. **V2**: `EXISTS` · `PARTIAL` · `MISSING` · `REPLACED` · `NOT_READY` (declarado en el manifiesto, sin adaptador). **Rec.**: `RECOVER` · `REIMAGINE` · `MERGE` · `DISCARD` · `NEEDS_OWNER_RECALL`.

### Navegación, shell y sesión

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-01 | Privados persistentes (máx. 3, minimizar) | ACTIVE | MISSING | HIGH | RECOVER |
| U-02 | Hub «Conecta» (chats + solicitudes + sugerencias) | ACTIVE | REPLACED | HIGH | RECOVER |
| U-03 | Badges de pendientes en la nav | ACTIVE | MISSING | MEDIUM | RECOVER |
| U-04 | Notificaciones accionables (marcar/borrar/aceptar) | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-05 | Opt-in de push por intereses | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-06 | Toasts de invitación y mensaje privado | ACTIVE | MISSING | HIGH | RECOVER |
| U-07 | Modo privacidad / ocultar chat | ACTIVE | MISSING | MEDIUM | REIMAGINE |
| U-08 | Franja «En privado ahora» | ACTIVE | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| U-09 | Invitado + onboarding de apodo | ACTIVE | MISSING | HIGH | NEEDS_OWNER_RECALL |
| U-10 | PWA: instalación, splash, app badge | ACTIVE | MISSING | MEDIUM | RECOVER |
| U-11 | Aviso de nueva versión | ACTIVE | PARTIAL | MEDIUM | REIMAGINE |
| U-12 | Tema personalizado (color y tipografía) | ACTIVE | PARTIAL | MEDIUM | REIMAGINE |

### Chat y mensajería

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-13 | Composer rico: emoji reciente e imagen | ACTIVE | PARTIAL | MEDIUM | RECOVER |
| U-14 | «Antes de enviar»: entrenador de primer mensaje | ACTIVE | MISSING | HIGH | REIMAGINE |
| U-15 | Scroll inteligente / mensajes nuevos | ACTIVE | MISSING | MEDIUM | RECOVER |
| U-16 | Sonidos con agrupación y silencio | ACTIVE | MISSING | MEDIUM | REIMAGINE |
| U-17 | Privados grupales | PARTIAL | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| U-18 | Filtro de seguridad en contacto temprano | ACTIVE | MISSING | HIGH | REIMAGINE |
| U-19 | Compartir contacto con consentimiento | ACTIVE | PARTIAL | MEDIUM | MERGE |
| U-20 | «Está escribiendo» | PARTIAL | MISSING | LOW | NEEDS_OWNER_RECALL |

### Descubrimiento y comunidad

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-21 | Estados de sala de 24 h | DEAD_CODE | MISSING | HIGH | RECOVER |
| U-22 | Foro anónimo de apoyo | PARTIAL | MISSING | HIGH | RECOVER |
| U-23 | Salas por intención | ARCHIVED | PARTIAL | MEDIUM | NEEDS_OWNER_RECALL |
| U-24 | Canales destacados (publicidad) | PARTIAL | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| U-25 | Rondas temáticas programadas | DEAD_CODE | MISSING | MEDIUM | RECOVER |
| U-26 | Favoritos de personas (máx. 15) | ACTIVE | PARTIAL | LOW | MERGE |
| U-27 | Señales de vida de sala | ACTIVE | MISSING | MEDIUM | REIMAGINE |

### Perfil, identidad y confianza

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-28 | Perfil expresivo: rol, estado, intereses | ACTIVE | MISSING | HIGH | REIMAGINE |
| U-29 | Interruptor «Mi perfil visible» | ACTIVE | PARTIAL | MEDIUM | MERGE |
| U-30 | Tickets de soporte | ACTIVE | MISSING | HIGH | RECOVER |
| U-31 | Sanción explicada al iniciar sesión | ACTIVE | MISSING | MEDIUM | REIMAGINE |
| U-32 | Consola de administración y moderación | ACTIVE | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| U-33 | Insignias, progreso 30 días, comentarios | PARTIAL | MISSING | LOW | DISCARD |

### Presencia, disponibilidad y oportunidad

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-34 | Columna «Usuarios conectados» | ACTIVE | MISSING | HIGH | RECOVER |
| U-35 | Disponibilidad con caducidad | ACTIVE | NOT_READY | HIGH | RECOVER |
| U-36 | «Radar express»: intención declarada | ACTIVE | MISSING | HIGH | REIMAGINE |
| U-37 | «Disponible ahora»: oportunidades | ACTIVE | MISSING | HIGH | RECOVER |
| U-38 | «Resolución rápida» en sala principal | ACTIVE | MISSING | HIGH | MERGE |
| U-39 | Ficha de acciones con límites diarios | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-40 | Reacciones, swipe y respuestas no leídas | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-41 | «Sala sugerida» / «Conectar al azar» | DEAD/ACTIVE | MISSING | MEDIUM | NEEDS_OWNER_RECALL |

### Lobby, notificaciones y OPIN

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-42 | Bandeja «Conversaciones» completa | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-43 | Lobby: recientes + «Tu Actividad» | ACTIVE | MISSING | MEDIUM | REIMAGINE |
| U-44 | «Próximamente» con copy de privacidad | ACTIVE | MISSING | MEDIUM | NEEDS_OWNER_RECALL |
| U-45 | OPIN: ciclo de vida de la intención | ACTIVE | PARTIAL | HIGH | RECOVER |
| U-46 | OPIN: buzón, seguir, digest | ACTIVE | PARTIAL | MEDIUM | RECOVER |
| U-47 | Baúl: tarjeta, match, actividad | PARTIAL | PARTIAL | MEDIUM | NEEDS_OWNER_RECALL |

### Plataforma

| ID | Superficie | V1 | V2 | Valor | Rec. |
|---|---|---|---|---|---|
| U-48 | Pantalla de ruta legacy | ACTIVE | MISSING | MEDIUM | RECOVER |
| U-49 | Aviso «sin conexión» | ACTIVE | MISSING | MEDIUM | RECOVER |
| U-50 | Atajos / paleta de comandos | N/A | MISSING | LOW | NEEDS_OWNER_RECALL |
| U-51 | Footer y centro de seguridad | PARTIAL | PARTIAL | LOW | MERGE |

**Totales:** 51 hallazgos · 23 `RECOVER` · 11 `REIMAGINE` · 11 `NEEDS_OWNER_RECALL` · 5 `MERGE` / ya cubiertos · 1 `DISCARD`.
Varios de los hallazgos más valiosos (`U-21`, `U-22`, `U-25`, `U-41`, `U-44`) existen como **código muerto o detrás de un modal «Próximamente»**: están construidos, no rotos.

---

## 2 · Las cinco ideas que mejor definen la diferencia V1 → V2

1. **Presencia declarada, no inferida** (U-34, U-35, U-36, U-37). V1 tenía un sistema completo: quién está conectado, quién está disponible por cuánto tiempo, para qué está abierto y a quién conviene hablar. V2 tiene `app.getAvailability` declarado y **sin adaptador**.
2. **Un chat que no expulsa de la sala** (U-01, U-02, U-06). En V1 podías tener tres privados minimizados; en V2 mirar un privado te saca del contexto.
3. **Identidad expresiva** (U-28). V1 mostraba rol, estado e intereses a primera vista. V2 sólo nombre, ciudad y bio: la foto vuelve a ser el criterio principal, que es lo que V2 quería evitar.
4. **Prevención antes del silencio** (U-14, U-18, U-39). V1 avisaba antes de enviar un «hola» que se perdería, filtraba el contacto temprano y limitaba aperturas diarias. Es la capa de seguridad **proactiva** que V2 no tiene.
5. **Cierre del bucle de OPIN** (U-45, U-46). Publicar, ver quién se interesó, invitar a privado y cerrar la intención. Sin retorno visible, publicar no tiene sentido.

---

## 3 · Lo que el owner debe decidir

| Pregunta | IDs | Por qué bloquea |
|---|---|---|
| ¿El invitado sigue siendo puerta de entrada? | U-09 | Define onboarding, límites y todo el funnel |
| ¿Privados 1:1 por diseño o grupos también? | U-17 | Es una decisión de modelo, no de UI |
| ¿Publicidad sí o no? | U-24 | Si sí, hace falta inventario real y política |
| ¿Moderación con qué herramienta? | U-32 | Sin panel, foro/tickets/reportes no escalan |
| ¿Descubrimiento por like mutuo o por consentimiento? | U-47 | Decide si vuelve el Baúl |
| ¿Se muestra que alguien está en un privado? | U-08 | Privacidad vs. señal social |
| ¿Conexión aleatoria? | U-41 | Si sí, el motivo debe ser verificable |
| ¿GPS y eventos se retoman? | U-44 | V1 ya eligió privacidad; confirmar |
| ¿Typing y atajos son alcance? | U-20, U-50 | Ninguno funcionó en V1; son capacidad nueva |

---

### Decisiones del owner (2026-10-27)

Prevalecen sobre la columna **Rec.** de la tabla resumen. No se reescribe la auditoría aceptada: se registra el destino decidido.

| Decisión | IDs afectados | Efecto |
|---|---|---|
| BAÚL reemplazado por PERSONAS; no recuperar | `U-47` | Cerrado: no vuelve el like/match |
| Canales destacados = `ADVERTISING_LEGACY` | `U-24` | Fuera del producto social; no es feature |
| Estados 24 h = `RECOVER_CANDIDATE` | `U-21` | Candidato, sin fecha |
| Foro anónimo = `RECOVER_LATER` | `U-22` | Reconocido, no prioritario |
| Rondas temáticas = `DEFER` | `U-25` | Aparcado |
| Salud mental / foro psicológico = no prioridad | `F-02`, `F-04`, `F-05` | Aparcado |
| Tickets/soporte deben existir | `U-30` | **Confirmado**; se especifica en `V2_SUPPORT_TICKETS_UX_SPEC_R1` |
| Notificaciones = `PRODUCT_CRITICAL` | `U-04`, `U-42`, `U-05` | Prioridad alta |
| GPS/distancia, bots legacy, chat viejo, gaming/videochat, verificación por participación | `F-21`, `F-23`, `F-25`, `F-18`, `U-33` | **Descartados** |

---

## 4 · Advertencias antes de reutilizar algo de V1

1. **La mayoría no está roto: está desconectado.** Componentes completos sin importadores y servicios vivos. Recuperar suele ser montar, no reconstruir.
2. **Hay datos y fechas falsos en el legado.** `formatTime` siempre «Hace un momento»; la tarjeta de match afirma un motivo no calculado; el lobby alternativo fabrica «50+ activos» y un testimonio. Nada de eso puede pasar a V2.
3. **Hay contradicciones de seguridad.** OPIN ofrece WhatsApp/SMS y a la vez advierte no publicar teléfonos. Decidir antes de copiar.
4. **La taxonomía de V1 es cerrada.** «Activo/Pasivo/Versátil» deja fuera identidades; el rediseño es obligatorio, no opcional.
5. **No heredar la arquitectura.** V1 usa eventos globales frágiles (denuncia por `CustomEvent`), permisos de cliente y mocks. La idea sí; el mecanismo, no.
6. **Fidelidad de paleta.** Cualquier superficie recuperada debe usar los tokens de V2; varios componentes de V1 usan `cyan`/`fuchsia` fuera de paleta.

---

## 5 · Cobertura

- **Auditado con lectura directa:** rutas (`App.jsx`), shell (`Header`, `AvatarMenu`, `ChatBottomNav`, `ChatHeader`, `ChatSidebar`), chat (composer, mensajes, scroll, privados, presencia), lobby, notificaciones, OPIN, Baúl, perfil, tickets, admin, PWA y avisos de sistema.
- **Contrastado con V2:** árbol de 28 rutas, `AppShell`, `ChatParts`, `models.ts`, `ProfileEditor`, `OpinActions`, `NotificationOptIn` y manifiesto de capacidades.
- **No cubierto:** ejecución real de V1 (sin credenciales), push real, pagos, correo, comportamiento en dispositivo. Todo lo no verificado se marca `INFERENCE_ONLY` en el audit.

---

## 6 · Veredicto

`CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_READY`

Índice y auditoría entregados. **Ninguna funcionalidad implementada; ningún archivo de V1 o V2 modificado; sin SQL, sin backend, sin Production, sin deploy, sin commit.** Cualquier recuperación requiere autorización explícita del owner.

**Se detiene aquí.**

# Auditoría de disponibilidad — Revisión 5

## Enforcement y presentación

`gatePorts.invoke` exige clasificación CERTIFIED_AVAILABLE, available=true, evidencia no nula, scope no vacío y capacidades adicionales de modo. `opin.list({mode:historical})` exige además opin.historical; live/all no habilitan histórico. `subscribe` consulta explícitamente realtime.auth/conversation/room/notifications/opin/presence/requests/reveal; sin certificación devuelve BACKEND_NOT_READY, cero llamadas al adapter y ningún estado connected. Abort reporta SESSION_CHANGED.

`OperationalButton` conserva Button aprobado y añade disabled por operación/scope; los can* se conservan en condiciones de render o disabled existentes. Original de foto, Composer, switches y logout usan useCapability explícito. No se espera al fallo después del click.

| Superficie | Operaciones / permiso de entidad | Gate visual actual |
|---|---|---|
| AuthForms | signIn/signUp/requestRecovery/completeRecovery; validación formulario | submit OperationalButton |
| AppShell | auth.signOut | item disabled + guard en handler; navegación intacta |
| Onboarding | acceptPolicyAge stage/attestation/version; complete canComplete/photoVersion | OperationalButton |
| Foto pipeline | beginUpload/upload/cancel/activate/getOperation; state/canRetry/rules | OperationalButton; picker disabled si begin/upload no certificados; inspect guard |
| Original/reveal | requestReveal canRequestReveal; readOriginal canOpenOriginal/granted | botones disabled y original desmontado si gate falla |
| Requests/RevealActions | respond/cancel/revoke y canAccept/canReject/canGrant/canCancel/canRevoke | can* condicionan render; OperationalButton condiciona operación/scope |
| Perfil ajeno | requests.send canRequestPrivateChat; privateChat.open canStartPrivateChat | disabled/send; link open oculto sin certificación |
| Chat privado | send canSend; delivered/read IDs recibidos | Composer/reply disabled; receipts no llaman sin capability |
| Salas | rooms.send y RoomVM.canSend de rooms.list con límite remoto | Composer/reply disabled sin ambos; sala fuera de página no se presume permitida |
| Presencia | join/heartbeat/leave, lease recibida | useCapability; cleanup leave guard |
| Notifications | markRead canMarkRead y !isRead | OperationalButton; prompt de permiso nativo no cambia |
| ProfileEditor | updateOwn canEdit | trigger y submit OperationalButton |
| Preferencias | updatePrivacy; no can* en DTO | switches disabled; tema local intacto |
| Safety | block/unblock/report; can* en host | OperationalButton en trigger/confirm |
| OPIN | create/addComment + entity; actions/comment actions certificados existentes | OperationalButton create/comment; useCapability existente en resto; safety report gate compartido |
| OPIN modes | opin.list + historical adicional | tabs disabled según modo; invoke revalida |
| Álbum propuesto | grant/revoke/all/pass por receptor, canManage/canUsePass y certification por acción | disabled antes del click; viewer sólo lectura |

Permisos sin flag específico en contrato no se inventan: formulario/etapa son validación adicional; server authorization sigue obligatoria. canSetDiscussionState permanece conservador bajo canEdit como convención previamente documentada. Catálogo congelado: todas las acciones/streams de producción indisponibles.

Pruebas: revision5-gates (modo, streams y botones por área), album/album-pass-ui (relaciones, versiones, coste, dirección y gating); tests positivos existentes usan certificación explícita **sólo en mocks aislados**. Sin filtros globales de React.

## Auditoría histórica de revisión 4 (superada)

# Auditoría del gate de disponibilidad — Revisión 4

Fecha: 2026-10-22. Alcance: todas las superficies de acción canónicas.

## Modelo

1. **Gate central** (`src/v2/availability.ts: gatePorts`): envuelve los puertos de
   producción en `src/v2/runtime.tsx`. Toda invocación — lectura o mutación, venga
   de `useOp`, `useMutation` o `ports.invoke` directo — pasa por el gate.
   - Si el contexto está abortado → `SESSION_CHANGED` (la semántica de sesión tiene
     precedencia sobre el gate).
   - Si la operación no está `CERTIFIED_AVAILABLE` con evidencia en
     `capabilities.json` y el scope es válido → `BACKEND_NOT_READY` (fail-closed).
   - Sólo si ambas condiciones se cumplen se delega al adapter interno.
2. **Capability de entidad** (por superficie): cada componente sigue consultando
   los flags `can*` del view-model / `useCapability` para decidir si la acción se
   renderiza operable. El gate central no sustituye esta capa; la complementa.

## Superficies auditadas

| Superficie | Operaciones | Capa de entidad | Resultado |
|---|---|---|---|
| AuthForms (entrar, crear-cuenta, recuperar, restablecer) | auth.signIn/signUp/requestRecovery/completeRecovery | estados de formulario | gate central: BACKEND_NOT_READY |
| AppShell (cerrar sesión) | auth.signOut | — | gate central |
| Onboarding (incorporacion/index, foto) | onboarding.acceptPolicyAge/complete, photo.beginUpload/upload/activate/cancel | canComplete | gate central |
| OPIN (lista, detalle, new, OpinActions) | opin.* (16 ops) | canEdit/canLike/canReact/canFavorite/canShare/canSetState/canReply/canRemove/canReport/canRemoveComment + useCapability('opin.remove'/'opin.reply') | gate central |
| Salas (rooms) | rooms.list/listMessages/send | canSend | gate central |
| Chat privado | privateChat.list/open/getMessages/send/markDelivered/markRead | canSend | gate central |
| Solicitudes (RequestActions) | requests.send/respond/cancel/list | flags del VM | gate central |
| Presencia (PresenceControls) | presence.join/leave/heartbeat | canJoin/canLeave/canHeartbeat + useCapability por op | gate central |
| Foto (PhotoPipeline, PhotoPresentation) | photo.* (13 ops) | flags del VM | gate central |
| Notificaciones (campana + bandeja) | notifications.list/markRead | campana: badge sólo si certified + conteo conocido; bandeja: canMarkRead | gate central |
| Perfil (ProfileEditor) | profile.get/getOwn/updateOwn | canEdit | gate central |
| Preferencias (ajustes) | preferences.get/updatePrivacy/updateTheme | — | gate central |
| Seguridad (SafetyActions) | safety.report/block/unblock/listBlocked/listOwnReports | flags del VM | gate central |
| Personas / Ahora / Reglas | people.list, ahora.getSummary, app.getRules, app.getAvailability | ResourceView declara errores | gate central |

## Prueba ejecutable

`src/test/revision4.test.tsx → all_canonical_action_surfaces_fail_closed_when_uncertified`
invoca las **70 operaciones canónicas** de `src/contracts/ports.ts` con scope válido
y verifica que todas devuelven `BACKEND_NOT_READY` en producción (adapter
`createUnavailablePorts` envuelto por el gate). Regresión cubierta: una petición
abortada reporta `SESSION_CHANGED`, nunca `BACKEND_NOT_READY` (`src/test/contracts.test.ts`).

## Conclusión

Ninguna superficie puede ejecutar una acción canónica con éxito mientras la
capacidad no esté certificada: el gate es central e infalible por construcción,
independientemente de la superficie que invoque la operación.

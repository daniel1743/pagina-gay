# Entrega de bindings para Lovable

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Consumir contrato 1.0.0 de la entrega anterior, ahora a través de host.ports preparado por ingeniería. El kit todavía no está montado en la app y el frontend visual sigue pendiente de Lovable.

La presentación recibe datos normalizados, callbacks ya ligados y capabilities. No recibe readAuth, loadServices, módulos, configuración, SDK, tokens, nombres de tablas/RPC o metadata de almacenamiento. No importar servicios desde un componente para suplir un flag false.

Funciones con binding disponible: sesión/política, login/registro/logout según sus resultados reales, perfil propio/edición permitida, avatar, favoritos de perfil, tarjetas/interés Baúl confirmado, bloqueo/desbloqueo, reportes de usuario/mensaje público/privado y lectura propia de reportes, lectura de actividad y tema. Navegación devuelve una intención: el router actual sigue siendo autoridad. La creación de Esencia está enlazada; su lectura y agregación no.

OPIN, salas/presencia, privados/solicitudes, inbox de notificaciones, privacidad prometida sin enforcement, ciclo de cuenta, nuevos permisos admin y funciones unsupported conservan sus flags false. El puente PWA sólo se habilita cuando el host entrega el evento/estado reales; no deducir disponibilidad del hecho de tener un wrapper.

Ejemplo de consumo de vista:

```js
const flags = callbacks.profile.getCapabilities();
if (!flags.canUpdateOwn || pending) return;
setPending(true);
const result = await callbacks.profile.updateOwn(draftPermitido);
setPending(false);
if (!result.ok) { showError(result.message); return; }
await ownResource.load();
showSaved();
```

Resultado de acción sigue siendo {ok:true,data} o {ok:false,code,message}. false/{error}/undefined del origen nunca produce éxito. REGISTRATION_UNCONFIRMED no afirma email enviado o cuenta fallida; revisar correo y no reintentar automáticamente. Un avatar subido no confirma que el perfil se guardó: llamar setAvatar con su ref efímera y esperar la segunda confirmación. No persistir la URL firmada o el handle como ID de negocio.

Read resources conservan idle/loading/populated/empty/error; mantener drafts tras error. Un cambio de sesión limpia los recursos que provee el host. La vista debe retirar datos privados renderizados al cambiar scope/desmontar y no conservar copias de personas o conversaciones en un store paralelo. Un callback de reporte y uno de bloqueo son dos operaciones y pueden tener resultados distintos.

No recrear proveedores, router, store de notificaciones, heartbeat o listeners. Tema sólo lectura en este kit; no prometer dark persistente. PWA accepted no significa instalada. activity verification no significa identidad/selfie. Interés Baúl, favorito de perfil y follow/save son acciones distintas.

El detalle por pantalla, props, loading/error/vacío, acciones unsupported e intenciones permanece en [CHAT2_LOVABLE_CALLBACK_CONTRACT.md](CHAT2_LOVABLE_CALLBACK_CONTRACT.md), sin ediciones. Las formas de datos permanecen en [CHAT2_VIEW_MODEL_REFERENCE.md](CHAT2_VIEW_MODEL_REFERENCE.md). Leer además [matriz de bindings](CHAT2_HOST_BINDING_MATRIX.md) y [capabilities reales](CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md).

Antes del montaje, ingeniería publica los getters del host, entrega los contenedores con lifecycle correcto y resuelve contratos pendientes con sus dueños. Esta entrega no declara CHAT2 listo para producción ni modifica guards/SEO/rutas.

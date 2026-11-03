# Composición del host CHAT2

CHATACTIVO 2 · REAL_HOST_BINDING_KIT · contrato público preservado 1.0.0 · evidencia 2026-10-20T01:55:12.310Z.

Kit aislado, sin montar en App.jsx, rutas, providers o componentes. Su entrada carga referencias de módulos existentes y compone el contrato; la presentación recibe sólo host.ports y recursos normalizados. No se construyó UI ni se certificó el backend remoto.

Entrada única: createChat2HostBindings desde src/integration/chat2/index.js. Devuelve Promise<HostKit>. La carga es asíncrona porque reutiliza módulos del toolchain/browser existente; sus aliases y configuración no se ejecutan como un backend nuevo en Node. Importar el entry no ejecuta las importaciones dinámicas hasta crear el kit.

## Fuentes y ciclo de vida

```js
const host = await createChat2HostBindings({
  readAuth: () => canonicalAuthRef.current, // valor completo del useAuth existente
  readTheme: () => canonicalThemeRef.current, // valor del useTheme existente
  // Opcional. Sólo tras forwarding desde el dueño del estado PWA actual:
  readPwa: () => ({
    deferredPrompt: existingPwaRef.current.deferredPrompt,
    isInstalled: existingPwaRef.current.isInstalled,
  }),
});

// Al publicar cada transición del contexto de auth:
host.sync();
// Si un evento canónico de cambio de sesión conserva el mismo ID o fue agrupado por React:
host.sync({ sessionChanged: true });

// Sólo esta superficie se pasa a Lovable:
const callbacks = host.ports;
const own = host.createReadResource('profile.getOwn');
await own.load();
// Al desmontar el host (también si su creación async terminó después del desmontaje):
host.dispose();
```

Es pseudocódigo de montaje futuro, no código registrado en App.jsx. El dueño debe actualizar las refs desde los contextos actuales y llamar sync en cada transición, incluidas salida/entrada del mismo usuario. Se puede reenviar un evento ya observado por el sistema actual; el kit no instala otro observer de auth. sessionChanged sólo invalida recursos, jamás concede capacidades ni cambia de actor.

readAuth devuelve {user,loading:boolean,authReady:boolean,login?,register?,logout?,updateProfile?,...}. user=null en sesión cerrada; para usuario mapeado, id/uid y _authProvider provienen del provider real. El marcador se valida, no se transforma. No pasar un AuthUser de SDK sin mapear, un objeto Person del prototipo ni una sesión provista por la vista. El kit no recibe credenciales privilegiadas o tokens. readTheme devuelve el valor existente {theme,...}; readPwa, si está habilitado, devuelve el evento nativo original y el booleano de señal real. Getters son síncronos y siempre vigentes.

HostKit sólo tiene ports, sync, createReadResource y dispose. sync devuelve Result<{synchronized:true}> o fallo seguro. createReadResource y creación/disposición son APIs de composición de ingeniería, no acciones de negocio; argumentos inválidos de composición pueden lanzar ContractError. No enviar loadServices o módulos a presentación. loadServices es un seam de pruebas/embedding de ingeniería; la ruta productiva usa el loader real por defecto y no acepta un flag de certificación.

## Binding de módulos existente

| Binding | Archivo existente | Métodos enlazados |
| --- | --- | --- |
| esencias | src/services/esenciasService.js | createEsencia |
| baul | src/services/supabaseBaulService.js | obtenerTarjetasRecientes, darLike |
| favorites | src/services/supabasePrivateChatService.js | getFavorites, addToFavorites, removeFromFavorites |
| blocks | src/services/blockService.js | blockUser, unblockUser |
| reports | src/services/reportService.js | createReport, getUserReports |
| verification | src/services/verificationService.js | getUserVerificationStatus |
| media | src/services/supabaseMediaService.js | validateSupabaseImage, uploadProfilePhotoToSupabase |

Auth es dinámico sobre useAuth: login(email,password), register(userData), logout(), updateProfile(patch). Theme/PWA son getters sobre estado ya poseído por el host. El loader comparte los módulos/singletons del grafo existente; sólo copia referencias de funciones aprobadas. Importar el módulo de favoritos no registra un inbox ni llama APIs privadas: sólo se enlazan sus tres métodos de favoritos.

## Aislamiento y recursos

createReadResource admite auth.getSnapshot, policy.getSnapshot, profile.getOwn, people.listBaulCards, people.getFavorites, safety.listOwnReports, security.getActivityVerification, navigation.getTheme e install.getSnapshot. No admite mutaciones ni flujos bloqueados. Devuelve getSnapshot/subscribe/load/clear/dispose del controlador 1.0.0, con el mismo ámbito de sesión del host; options sólo puede ajustar isEmpty, no reemplazar getScope. Una instancia por consulta/argumentos; limpiar o crear otra al cambiar filtro. load concurrente comparte el pending actual.

Estados {status:idle|loading|populated|empty|error,data,error}. Sólo [] confirmado es empty por defecto. Un error de origen conserva error hasta retry real. No existe caché de negocio, listener realtime o store de persistencia nuevo. El Set de recursos sólo permite clear/dispose de controladores locales.

Las lecturas son pull: sync invalida por ciclo de sesión, no hace refetch de todas las fuentes al cambiar cualquier campo. Tras guardar perfil, el contenedor vuelve a leer perfil/auth cuando el provider canónico publique el usuario actualizado; no debe confundir true del servicio con la confirmación de que un render React ya terminó. No se agrega un observer para resolver esa sincronización de presentación.

Los cambios observados en hidratación/actor/guest y acciones login/register/logout rotan una revisión local opaca. Su alcance es invalidar resultados, no autenticar. sync limpia datos ya publicados; las comprobaciones al terminar llamadas impiden publicar respuestas de otra sesión. Si el getter de auth falla, el ámbito anterior también se invalida. Dispose es idempotente, limpia recursos y referencias de media del adapter, impide nuevas acciones e ignora respuestas pendientes. No cancela una escritura remota ni aborta Storage ya enviado; ante SESSION_CHANGED/DISPOSED, comprobar su resultado antes de reintentar.

## Tema y PWA

No se cambia ThemeContext, DOM, CSS, bootstrap ni preferencias globales. Sólo se lee el tema canónico. El puente PWA no crea evento, listener, banner, manifest, SW o localStorage. PWAInstallBanner conserva actualmente deferredPrompt/isInstalled como estado privado; sin una referencia que ese dueño publique en una fase posterior no se puede activar el puente automáticamente. Mantener flags false. Al habilitarlo, debe existir un único dueño del prompt/CTA, actualizarse la fuente cuando se consume y conservarse la misma identidad del evento. No montar dos controles de instalación sobre el mismo evento ni recrear el kit por render.

Las pruebas de prompts usan dobles de la API nativa; no son una instalación real en navegador. La confirmación accepted se mantiene separada de la señal isInstalled.

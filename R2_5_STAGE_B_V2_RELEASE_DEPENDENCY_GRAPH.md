# R2.5 Stage B — Grafo de dependencias del release Chactivo V2

- Tarea: `R2_5_STAGE_B_CLEAN_RELEASE_BASELINE_PREPARATION`
- Modo: `LOCAL_RELEASE_BASELINE_PREPARATION_ONLY`
- Base: rama `integrar-cambios`, HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` (2026-09-27)
- Entrada analizada: `src/main.jsx`
- Resultado del trazado: **273 módulos alcanzables, 90 no alcanzables, 0 imports sin resolver**

El trazado se hizo resolviendo `import`, `export … from`, `import()` dinámico y `require()` sobre
extensiones `.jsx/.js/.tsx/.ts/.json/.css/.mjs`, con el alias `@` → `src` tal como lo declara
`vite.config.js`. Cero especificadores sin resolver significa que el grafo no tiene huecos: si un
archivo no aparece, es porque nadie lo importa.

---

## 1. Cadena de arranque

```
index.html
  └─ <script type="module" src="/src/main.jsx">
       └─ src/main.jsx
            ├─ src/index.css
            ├─ src/utils/logFilter → errorLogger → performanceMonitor
            └─ import('@/App')            ← dinámico, a propósito
                 └─ src/App.jsx
                      ├─ layout: Header, Footer, LandingLayout
                      ├─ contexts: AuthContext, ThemeContext, PrivateChatContext, OpinFiltersContext
                      ├─ chat: GlobalPrivateChatWindow, ChatBottomNav, PrivateChatWindowV2
                      ├─ seo: SEOLanding (11 variantes), NoindexMeta, NoindexRouteNotice
                      └─ 23 páginas cargadas con lazy()
```

`App.jsx` es el único punto donde conviven **las dos pilas**: importa `@/config/firebase` (Firestore)
y `@/config/supabase` (selector de identidad) en el mismo módulo.

## 2. Capas del grafo (273 módulos)

| Capa | Módulos | Rol |
| --- | --- | --- |
| `src/components` | 152 | UI, modales, paneles, toasts |
| `src/services` | 52 | acceso a datos y efectos secundarios |
| `src/pages` | 23 | rutas cargadas en diferido |
| `src/utils` | 20 | helpers puros |
| `src/config` | 8 | firebase, supabase, authProvider, rooms, featureFlags, roles, comunas, eventos |
| `src/contexts` | 5 | Auth, Theme, PrivateChat, OpinFilters, SupabaseAuthProvider |
| `src/hooks` | 5 | scroll, sesión, versión, engagement, canónica |
| `src/lib`, `content`, `data`, `routing`, `App.jsx`, `main.jsx`, `index.css` | 10 | base |

## 3. El interruptor de backend

Toda la selección de backend pasa por **una sola función**:

```js
// src/config/supabase.js
isSupabaseAuthEnabled() = (VITE_AUTH_PROVIDER === 'supabase') && isSupabaseConfigured()
isSupabaseConfigured()  = VITE_ENABLE_SUPABASE === 'true' && URL && ANON_KEY
```

- `VITE_AUTH_PROVIDER` **no existe** en el proyecto de Vercel → por contrato cae a `firebase`.
- Ningún módulo usa `isSupabaseConfigured()` por su cuenta: verificado, 0 consumidores fuera de
  `config/supabase.js`. Por tanto no hay caminos que se activen a medias.

Consecuencia operativa, y es la conclusión más importante de este documento:

> **Desplegar este árbol no cambia la identidad.** El cliente de Supabase puede crearse, pero
> `isSupabaseAuthEnabled()` sigue en `false`, así que los llamadores migrados conservan sus ramas
> Firebase y `r25_safe_profile_list` / `r25_safe_top_participants` quedan sin uso hasta que el owner
> cambie `VITE_AUTH_PROVIDER`. El release es, por defecto, seguro; el cutover de identidad es un
> gate aparte.

Consumidores del selector (36 llamadas en 20 módulos): `App.jsx`, `ChatPage`, `ChatInput`,
`PrivateChatWindowV2`, `TarjetaEditor`, `Header`, `AvatarMenu`, `LobbyPage`, `DenunciaModal`,
`AdminChatWindow`, `EventoBanner`, `BaulPromoCard`, `supabase*Service`, entre otros.

## 4. Dual stack: qué queda en Firebase

| Dominio | Backend | Motivo |
| --- | --- | --- |
| Identidad (por defecto) | Firebase Auth | `VITE_AUTH_PROVIDER` ausente |
| OPIN | Firestore | `isSupabaseOpinEnabled()` fijo en `false`: el corpus histórico vive en Firestore y las reglas no aceptan un token de Supabase |
| Chat público y privado | Firestore **o** Supabase | rama por `isSupabaseAuthEnabled()` |
| Presencia | Firestore **o** `r25_safe_*` | idem |
| Notificaciones push | Firebase (SW) | `public/firebase-messaging-sw.js` |
| Moderación IA | Supabase Edge Function | `POST /functions/v1/ai-moderate` |

El bundle nuevo conserva `firebase-vendor` (691 kB) porque Firebase sigue siendo obligatorio, no
por residuo.

## 5. Dónde viven los 25 archivos congelados de Stage B

| Estado | Archivos |
| --- | --- |
| Alcanzables desde `main.jsx` (13 código) | `r25SafeReadService`, `topParticipantsService`, `supabasePresenceService`, `userService`, `supabaseProfileService`, `supabaseBaulService`, `supabaseOpinService`, `badgeService`, `analyticsService`, `eventosService`, `supabaseChatService`, `supabasePrivateChatService`, `PrivateChatWindowV2` |
| **No alcanzables (3 código)** | `chatStatesService.js`, `esenciasService.js`, `baul/BaulPromoCard.jsx` |
| No aplica (9) | 1 SQL + 6 tests + 3 scripts de certificación |

Los tres no alcanzables están certificados y viajan en el árbol de código, pero **nunca entran al
bundle**: su migración es correcta y es inerte. No es un defecto del release; conviene que quede
escrito antes de que alguien afirme que "los 25 callers consumen las RPC seguras en producción".

## 6. Código muerto y capas ajenas (90 módulos no alcanzables)

| Grupo | Cuenta | Ejemplos |
| --- | --- | --- |
| Copias obsoletas | 4 | `AuthContext.backup.jsx`, `ChatPage.backup.jsx`, `LobbyPage.new.jsx`, `photoUploadService.OPTIMIZADO.js` |
| Suplantadas por el rediseño | 12 | `LandingPage`, `SpainLandingPage`, `GamingLandingPage`, `LandingCaptureToast`, `PremiumCTA`, `PremiumLandingHero`, `NotificationPrompt` |
| Componentes de chat retirados | 12 | `PrivateChatWindow` (sustituido por `V2`), `LoginGate`, `GuestBanner`, `CompanionWidget`, `TarjetaPromoBanner` |
| Resto de UI/páginas no enlazadas | 25 | `RoomCard`, `RoomPreviewCard`, `EventoBanner`, `ChangeIdentityModal`, `PerformanceDashboard`, `AnonymousForumPage` |
| Marca nueva sin cablear | 5 | `brand/BrandAvatar`, `brand/SplashScreen`, `brand/TypingIndicator`, `auth/AuthLayout`, `config/chactivoBrandTokens` |
| Capa CHAT2 (proyecto aparte) | 27 | `src/{adapters,bridges,contracts,controllers,integration,viewmodels}/chat2/*`, `tests/chat2/*`, `scripts/chat2-runtime-cert/*` |
| Servicios/hooks sin consumidor | 5 | `useCompanionAI`, `geolocationService`, `geohash`, `profileUtils`, `humanResponses` |

## 7. Lo que el build realmente lee

```
index.html ─┐
src/**      ├─→ vite build ─→ dist/ (133 archivos)
public/**   │                   ├─ assets/index-*.js  + App-*.js (1.92 MB)
plugins/** ─┘                   ├─ 5 chunks vendor
                                └─ 12 rutas SEO estáticas
```

`scripts/verify-no-secrets.mjs` recorre además `v2-integration/approved/src` (177 archivos). Es una
salvaguarda de secretos, no una dependencia: si ese sandbox no se versiona, el guard sigue pasando
porque recorre solo lo que existe.

## 8. Discrepancia conocida del freeze B

`R2_5_STAGE_B_CALLER_MIGRATION_CANDIDATE_V1.json` declara `hashMethod: "sha256 over sorted …"`,
pero la lista guardada está agrupada por tipo de artefacto y **solo el orden almacenado** reproduce
`bead985f…`. Recalculado en esta pasada: coincide, 25/25, 0 discrepancias. El método se documenta
aquí tal como se comporta, no como se describe.

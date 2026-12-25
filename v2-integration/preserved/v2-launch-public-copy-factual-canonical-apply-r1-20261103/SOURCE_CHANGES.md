# CHACTIVO V2 — SOURCE CHANGES
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Modified Files

1. `src/routes/index.tsx`
2. `src/routes/entrar.tsx`
3. `src/v2/public-routes.json`
4. `src/v2/preserved-content.ts`
5. `src/test/public-copy-factual-reconciliation.test.tsx` (New test file)

---

## 2. Diffs

### `src/routes/index.tsx`

```diff
--- a/src/routes/index.tsx
+++ b/src/routes/index.tsx
@@ -16,7 +16,7 @@ export const Route = createFileRoute('/')({
 // Sólo funciones que existen: OPIN y Esencias quedan fuera hasta estar habilitadas.
 const shortcuts = [
   { icon: MessagesSquareIcon, label: 'Chat' },
-  { icon: RadioIcon, label: 'Salas en vivo' },
+  { icon: RadioIcon, label: 'Sala principal' },
   { icon: UsersIcon, label: 'Personas' },
 ];
 
@@ -23,7 +23,7 @@ const shortcuts = [
 // Copy aprobado (CP-LAND-05/06/07): qué es ahora, qué pasa con la foto y qué se promete.
 const promises = [
   { title: 'Aquí se conversa con personas, no con perfiles inventados.', detail: 'Por eso cada cuenta tiene una foto.' },
-  { title: 'Tu foto se ve desenfocada.', detail: 'Tú decides a quién mostrarla.' },
+  { title: 'Tu foto se ve desenfocada.', detail: 'Tu imagen original es privada.' },
   { title: 'Una cuenta, una persona.', detail: 'Sin cuentas paralelas ni suplantaciones.' },
 ];
 
@@ -81,7 +81,7 @@ export function LandingShell({ conversation, children }: { conversation: boolean
           <h1 className="text-[30px] font-extrabold leading-[1.05] tracking-tight text-white sm:text-5xl">
             Conecta, conversa y <span className="text-accent">comparte.</span>
           </h1>
-          <p className="mt-2 text-[15px] font-semibold text-white sm:text-lg">Salas en vivo, chat privado y personas reales.</p>
+          <p className="mt-2 text-[15px] font-semibold text-white sm:text-lg">Conversación en vivo y personas reales.</p>
           <ul className="mt-3 w-full space-y-1 text-[13px] leading-snug text-white/75 sm:text-sm" aria-label="Cómo funciona Chactivo">
```

### `src/routes/entrar.tsx`

```diff
--- a/src/routes/entrar.tsx
+++ b/src/routes/entrar.tsx
@@ -3,6 +3,6 @@ import { LoginForm } from '@/components/v2/AuthForms';
 import { publicHead } from '@/v2/seo';
 export const Route = createFileRoute('/entrar')({
   // Superficie de acceso: canónica, pero nunca indexable (paridad con V1 /auth).
-  head: () => publicHead('Entrar', 'Entra en Chactivo para acceder a las salas, al chat privado y a las personas.', '/entrar', false),
+  head: () => publicHead('Entrar', 'Entra en Chactivo para acceder a la conversación en vivo y a las personas.', '/entrar', false),
   component: LoginForm,
 });
```

### `src/v2/public-routes.json`

```diff
--- a/src/v2/public-routes.json
+++ b/src/v2/public-routes.json
@@ -5,7 +5,7 @@
     {
       "path": "/",
       "title": "Conecta, conversa y comparte",
-      "description": "Chactivo: salas en vivo, chat privado y personas reales. Sólo para mayores de 18 años.",
+      "description": "Chactivo: conversación en vivo y personas reales. Sólo para mayores de 18 años.",
       "indexable": true,
       "hreflang": true,
```

### `src/v2/preserved-content.ts`

```diff
--- a/src/v2/preserved-content.ts
+++ b/src/v2/preserved-content.ts
@@ -38,7 +38,7 @@ const regionalSteps = {
   items: [
     {
       title: 'Elige cómo entrar',
-      text: 'Puedes ir al chat para conversar o revisar OPIN para leer publicaciones de la comunidad.',
+      text: 'Puedes ir al chat para conversar con personas reales de la comunidad.',
     },
     {
       title: 'Comprueba la actividad real',
@@ -73,7 +73,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         },
         {
           title: 'Conversación primero',
-          text: 'Chactivo concentra chat, publicaciones y continuidad privada sin obligarte a completar un perfil largo antes de entrar.',
+          text: 'Chactivo concentra conversación en vivo y personas reales sin obligarte a completar un perfil largo antes de entrar.',
         },
       ],
     },
@@ -81,6 +81,5 @@ export const preservedLandings: Record<string, PreservedLanding> = {
     links: {
       heading: 'Elige la entrada que más te sirva',
       items: [
         { href: '/santiago', label: 'Santiago', description: 'Entrada local para la comunidad de Santiago.' },
         { href: '/mas-30', label: 'Mayores de 30', description: 'Una entrada temática para conversación madura.' },
-        { href: '/opin', label: 'OPIN', description: 'Lee publicaciones e intenciones de la comunidad.' },
         { href: '/faq', label: 'Preguntas frecuentes', description: 'Privacidad, registro, moderación y seguridad.' },
       ],
     },
@@ -125,7 +124,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         },
         {
           title: 'Continúa con control',
-          text: 'Usa bloqueo y reporte cuando estén disponibles y decide con calma si pasas a privado.',
+          text: 'Usa bloqueo y reporte cuando estén disponibles y decide con calma qué información compartes.',
         },
       ],
     },
@@ -166,7 +165,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         },
         {
           title: 'Continúa con control',
-          text: 'Si conectas con alguien, usa el privado y decide qué información compartir.',
+          text: 'Si conectas con alguien, decide con calma qué información compartir.',
         },
       ],
     },
@@ -173,4 +172,4 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-      'Si la sala está tranquila: es un estado real, no un error que debamos ocultar. Puedes revisar OPIN, volver más tarde o iniciar una conversación con un mensaje que explique qué buscas.',
+      'Si la sala está tranquila: es un estado real, no un error que debamos ocultar. Puedes volver más tarde o iniciar una conversación con un mensaje que explique qué buscas.',
     faqs: {
@@ -183,7 +182,8 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         {
           q: '¿Qué ocurre si no hay personas conectadas?',
-          a: 'La sala puede estar vacía o tener poca actividad. Chactivo no simula usuarios para aparentar movimiento; puedes revisar OPIN, volver más tarde o publicar una intención cuando la función esté habilitada para tu cuenta.',
+          a:
+            'La sala puede estar vacía o tener poca actividad. Chactivo no simula usuarios para aparentar movimiento; puedes volver más tarde o iniciar una conversación con un saludo.',
         },
@@ -237,7 +237,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         { title: 'Entrada regional para México', text: 'Sin prometer actividad constante.' },
-        { title: 'Rutas visibles', text: 'Chat, OPIN y ayuda siempre a un enlace de distancia.' },
+        { title: 'Rutas visibles', text: 'Chat, personas y ayuda siempre a un enlace de distancia.' },
         { title: 'Sin actividad fabricada', text: 'Si no hay participación, la interfaz lo dice.' },
@@ -264,7 +264,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
         { title: 'Entrada regional para Argentina', text: 'Actividad visible cuando hay participación.' },
         { title: 'Sin mapas de usuarios', text: 'La ubicación orienta la entrada, no dibuja personas.' },
-        { title: 'Continuidad', text: 'Puedes continuar hacia OPIN o la FAQ.' },
+        { title: 'Continuidad', text: 'Puedes consultar la sección de FAQ o el directorio de personas.' },
@@ -290,15 +290,15 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-        { title: 'Links claros', text: 'Chat, OPIN e ajuda em rotas visíveis.' },
+        { title: 'Links claros', text: 'Chat, pessoas e ajuda em rotas visíveis.' },
@@ -298,7 +298,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-          text: 'Você pode ir ao chat para conversar ou revisar o OPIN para ler publicações da comunidade.',
+          text: 'Você pode ir ao chat para conversar com pessoas reais da comunidade.',
@@ -410,7 +410,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-        { title: 'Rutas distintas', text: 'Chat y OPIN siguen siendo rutas diferentes.' },
+        { title: 'Rutas distintas', text: 'Chat y personas siguen siendo rutas diferentes.' },
@@ -445,7 +445,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-          text: 'Você pode ir ao chat para conversar ou revisar o OPIN para ler publicações da comunidade.',
+          text: 'Você pode ir ao chat para conversar com pessoas reais da comunidade.',
@@ -477,7 +477,7 @@ export const preservedLandings: Record<string, PreservedLanding> = {
-          a: 'El chat público está disponible sin pago y algunas salas pueden solicitar registro. Las funciones Premium, si están habilitadas, son opcionales y deben revisarse en la pantalla correspondiente.',
+          a: 'El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos.',
```

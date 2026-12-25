# CHACTIVO V2 — COPY SURFACE MATRIX
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Canonical Worktree**: `v2-integration/approved`
- **Total Surfaces Audited**: 12

---

### Audit & Application Matrix

| Surface / Route | File Location | Previous Copy / Claim | Applied Canonical Copy | Status | Rationale |
|---|---|---|---|---|---|
| **Landing Shortcut** | `src/routes/index.tsx:19` | `{ icon: RadioIcon, label: 'Salas en vivo' }` | `{ icon: RadioIcon, label: 'Sala principal' }` | `APPLIED_FACTUAL` | Reflects single canonical certified Principal room instead of plural room catalog. |
| **Landing Promise** | `src/routes/index.tsx:26` | `Tu foto se ve desenfocada. Tú decides a quién mostrarla.` | `Tu foto se ve desenfocada. Tu imagen original es privada.` | `APPLIED_FACTUAL` | Removes reveal mechanism promise (`reveal.*` deferred to V2.1). |
| **Landing Hero** | `src/routes/index.tsx:84` | `Salas en vivo, chat privado y personas reales.` | `Conversación en vivo y personas reales.` | `APPLIED_FACTUAL` | Erradicates private chat promise (`privateChat.*` is OFF) and plural rooms claim. |
| **Login Head** | `src/routes/entrar.tsx:6` | `Entra en Chactivo para acceder a las salas, al chat privado y a las personas.` | `Entra en Chactivo para acceder a la conversación en vivo y a las personas.` | `APPLIED_FACTUAL` | Aligns login SEO snippet with factual MVP entrypoints. |
| **SEO Meta Config** | `src/v2/public-routes.json:8` | `Chactivo: salas en vivo, chat privado y personas reales.` | `Chactivo: conversación en vivo y personas reales. Sólo para mayores de 18 años.` | `APPLIED_FACTUAL` | Aligns sitemap & public metadata with truthful MVP features. |
| **Preserved Regional Steps** | `src/v2/preserved-content.ts:41` | `revisar OPIN para leer publicaciones de la comunidad.` | `Puedes ir al chat para conversar con personas reales de la comunidad.` | `APPLIED_FACTUAL` | Removes OPIN navigation prompt from regional onboarding steps. |
| **Preserved `/global` Card** | `src/v2/preserved-content.ts:76` | `chat, publicaciones y continuidad privada` | `conversación en vivo y personas reales` | `APPLIED_FACTUAL` | Erradicates OPIN (publicaciones) and private chat (continuidad privada). |
| **Preserved `/global` Links** | `src/v2/preserved-content.ts:85` | `{ href: '/opin', label: 'OPIN' }` | *(Removed entry)* | `APPLIED_FACTUAL` | Removes dead link to hidden OPIN surface from global preserved page. |
| **Preserved `/santiago` Step** | `src/v2/preserved-content.ts:128` | `decide con calma si pasas a privado.` | `decide con calma qué información compartes.` | `APPLIED_FACTUAL` | Replaces private chat suggestion with general privacy advice. |
| **Preserved `/mas-30` Step** | `src/v2/preserved-content.ts:169` | `usa el privado y decide qué información compartir.` | `decide con calma qué información compartir.` | `APPLIED_FACTUAL` | Replaces private chat advice with privacy prudence. |
| **Preserved `/mas-30` Note** | `src/v2/preserved-content.ts:174` | `Puedes revisar OPIN, volver más tarde o iniciar una conversación...` | `Puedes volver más tarde o iniciar una conversación...` | `APPLIED_FACTUAL` | Removes OPIN fallback suggestion. |
| **Preserved `/mas-30` FAQ** | `src/v2/preserved-content.ts:189` | `puedes revisar OPIN, volver más tarde o publicar una intención...` | `puedes volver más tarde o iniciar una conversación con un saludo.` | `APPLIED_FACTUAL` | Removes OPIN and publication mentions. |
| **Preserved `/mx` Card** | `src/v2/preserved-content.ts:240` | `Chat, OPIN y ayuda siempre a un enlace de distancia.` | `Chat, personas y ayuda siempre a un enlace de distancia.` | `APPLIED_FACTUAL` | Replaces OPIN with People directory. |
| **Preserved `/ar` Card** | `src/v2/preserved-content.ts:267` | `Puedes continuar hacia OPIN o la FAQ.` | `Puedes consultar la sección de FAQ o el directorio de personas.` | `APPLIED_FACTUAL` | Replaces OPIN with People directory and FAQ. |
| **Preserved `/br` Card & Step** | `src/v2/preserved-content.ts:293,301` | `Chat, OPIN e ajuda`, `revisar o OPIN` | `Chat, pessoas e ajuda`, `conversar com pessoas reais` | `APPLIED_FACTUAL` | Eliminates OPIN mentions in Brazilian Portuguese entries. |
| **Preserved `/es/madrid` Card** | `src/v2/preserved-content.ts:413` | `Chat y OPIN siguen siendo rutas diferentes.` | `Chat y personas siguen siendo rutas diferentes.` | `APPLIED_FACTUAL` | Replaces OPIN with People directory. |
| **Preserved `/br/sao-paulo` Step** | `src/v2/preserved-content.ts:448` | `revisar o OPIN para ler publicações` | `conversar com pessoas reais da comunidade.` | `APPLIED_FACTUAL` | Eliminates OPIN mention in São Paulo regional entry. |
| **Preserved `/faq` Pricing** | `src/v2/preserved-content.ts:480` | `Las funciones Premium, si están habilitadas, son opcionales...` | `El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos.` | `APPLIED_FACTUAL` | Erradicates uncertified Premium tier references. |
| **Onboarding / Foto** | `src/routes/incorporacion/foto.tsx:38` | `Tu foto original es privada. Los demás ven una versión desenfocada.` | *(Unchanged - Verified Factual)* | `VERIFIED_INTACT` | Strictly truthful; no uncertified purge or biometrics promises. |
| **Legal Placeholders** | `src/routes/legal/$slug.tsx:21-42` | `Texto en preparación... No mostramos borradores como si fueran el texto en vigor.` | *(Unchanged - Verified Factual)* | `VERIFIED_INTACT` | Honest pending state; no premature publication of unapproved drafts. |
| **Dashboard / Ahora** | `src/routes/_app/ahora.tsx:153` | `Lo que está pasando en Chactivo en este momento.` | *(Unchanged - Verified Factual)* | `VERIFIED_INTACT` | Strictly truthful presence and active rooms overview. |
| **Room Thread / Notice** | `src/components/v2/ChatRoomInfo.tsx:25` | `Normas de la comunidad · versión definitiva en preparación` | *(Unchanged - Verified Factual)* | `VERIFIED_INTACT` | Explicit notice of non-definitive status for Norms. |

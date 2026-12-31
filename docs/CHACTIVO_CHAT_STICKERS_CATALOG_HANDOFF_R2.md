# CHACTIVO_CHAT_STICKERS_CATALOG_HANDOFF_R2

**Orden:** `CHACTIVO_CHAT_STICKERS_CATALOG_RECONCILIATION_R2`  
**Agente emisor:** Antigravity  
**Agente receptor:** Codex / Zeus  
**Autoridad:** Daniel Falcón  
**Estado:** `PASS_CHAT_STICKERS_CATALOG_122_READY_FOR_CODEX`

---

## 1. Identificación Git y Worktree

| Campo | Valor exacto |
|---|---|
| **Rama** | `antigravity/chactivo-v2-chat-stickers-prototype-r1` |
| **SHA base** | `f9b3cf3b633142a4170e363249a3bb87fd57503c` |
| **SHA final** | Ver último commit de `antigravity/chactivo-v2-chat-stickers-prototype-r1` (reportado en la entrega de cierre) |
| **Ruta absoluta del worktree** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo-v2-role-stickers-profile-r3` |
| **Carpeta de assets (worktree)** | `v2-integration/approved/public/stickers/v1/chat/` |
| **Manifiesto fuente única de verdad** | `v2-integration/approved/public/stickers/v1/chat/chat-stickers-manifest.json` |
| **Manifiesto secundario reconciliado** | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved\public\stickers\v1\chat\chat-stickers-manifest.json` (sincronizado a 122 sin tocar commits de `gay chat`) |

---

## 2. Conteo Final Reconciliado

| Métrica | Valor |
|---|---|
| **`total_final`** | **122** |
| **`free`** | **57** |
| **`plus`** | **65** |
| **`eliminados`** | **3** |
| **`motivo_eliminacion`** | Stickers defectuosos o mal recortados (retirados manualmente por Daniel) |
| **Mosaicos / grids (> 1024px)** | **0** |
| **Huérfanos en disco / faltantes en manifiesto** | **0 / 0** (paridad 1:1 exacta) |

**Regla de oro:** `chat-stickers-manifest.json` es la **única fuente de verdad**. La clasificación `free` / `plus` se lee exclusivamente del campo explícito `tier` de cada entrada y **nunca** se deduce por número de archivo.

---

## 3. Lista de IDs Eliminados (3)

Estos 3 IDs fueron eliminados por Daniel por estar defectuosos o mal recortados y **NO existen** ni en disco ni en ningún manifiesto:

- `chat_neutro_049` (`/stickers/v1/chat/chat-neutro-049.png`)
- `chat_neutro_050` (`/stickers/v1/chat/chat-neutro-050.png`)
- `chat_neutro_051` (`/stickers/v1/chat/chat-neutro-051.png`)

---

## 4. Lista Completa de IDs Activos (122)

### Tier `free` (57 IDs)
`chat_neutro_001`, `chat_neutro_002`, `chat_neutro_003`, `chat_neutro_004`, `chat_neutro_005`, `chat_neutro_006`, `chat_neutro_007`, `chat_neutro_008`, `chat_neutro_009`, `chat_neutro_010`, `chat_neutro_011`, `chat_neutro_012`, `chat_neutro_013`, `chat_neutro_014`, `chat_neutro_015`, `chat_neutro_016`, `chat_neutro_017`, `chat_neutro_018`, `chat_neutro_019`, `chat_neutro_020`, `chat_neutro_021`, `chat_neutro_022`, `chat_neutro_023`, `chat_neutro_024`, `chat_neutro_025`, `chat_neutro_026`, `chat_neutro_027`, `chat_neutro_028`, `chat_neutro_029`, `chat_neutro_030`, `chat_neutro_031`, `chat_neutro_032`, `chat_neutro_033`, `chat_neutro_034`, `chat_neutro_035`, `chat_neutro_036`, `chat_neutro_037`, `chat_neutro_038`, `chat_neutro_039`, `chat_neutro_040`, `chat_neutro_041`, `chat_neutro_042`, `chat_neutro_043`, `chat_neutro_044`, `chat_neutro_045`, `chat_neutro_046`, `chat_neutro_047`, `chat_neutro_048`, `chat_neutro_052`, `chat_neutro_053`, `chat_neutro_054`, `chat_neutro_055`, `chat_neutro_056`, `chat_neutro_057`, `chat_neutro_058`, `chat_neutro_059`, `chat_neutro_060`

### Tier `plus` (65 IDs — desbloqueados por el futuro entitlement `stickers_plus`)
`chat_neutro_061`, `chat_neutro_062`, `chat_neutro_063`, `chat_neutro_064`, `chat_neutro_065`, `chat_neutro_066`, `chat_neutro_067`, `chat_neutro_068`, `chat_neutro_069`, `chat_neutro_070`, `chat_neutro_071`, `chat_neutro_072`, `chat_neutro_073`, `chat_neutro_074`, `chat_neutro_075`, `chat_neutro_076`, `chat_neutro_077`, `chat_neutro_078`, `chat_neutro_079`, `chat_neutro_080`, `chat_neutro_081`, `chat_neutro_082`, `chat_neutro_083`, `chat_neutro_084`, `chat_neutro_085`, `chat_neutro_086`, `chat_neutro_087`, `chat_neutro_088`, `chat_neutro_089`, `chat_neutro_090`, `chat_neutro_091`, `chat_neutro_092`, `chat_neutro_093`, `chat_neutro_094`, `chat_neutro_095`, `chat_neutro_096`, `chat_neutro_097`, `chat_neutro_098`, `chat_neutro_099`, `chat_neutro_100`, `chat_neutro_101`, `chat_neutro_102`, `chat_neutro_103`, `chat_neutro_104`, `chat_neutro_105`, `chat_neutro_106`, `chat_neutro_107`, `chat_neutro_108`, `chat_neutro_109`, `chat_neutro_110`, `chat_neutro_111`, `chat_neutro_112`, `chat_neutro_113`, `chat_neutro_114`, `chat_neutro_115`, `chat_neutro_116`, `chat_neutro_117`, `chat_neutro_118`, `chat_neutro_119`, `chat_neutro_120`, `chat_neutro_121`, `chat_neutro_122`, `chat_neutro_123`, `chat_neutro_124`, `chat_neutro_125`

---

## 5. Preservado sin alteraciones

- Selector visual `ChatStickerPicker` (`Gratis (57)` / `Chactivo Plus (65)`), botón de llama junto a emoticones y bloqueo visual de stickers `plus`.
- Tamaños aprobados en chat: **`128×128px` desktop** y **`112×112px` móvil** con transparencia pura.
- Assets PNG vigentes sin reprocesar y sin recrear los 3 stickers eliminados.
- `tier` editable por entrada en `chat-stickers-manifest.json`.

---

## 6. Restricciones cumplidas

- Sin cambios en SQL ni Supabase.
- Sin abrir `capabilities`.
- Sin persistencia de mensajes sticker todavía.
- Sin generar los 50 códigos de desbloqueo todavía.
- Sin tocar Auth, OPIN, Esencias, Ahora ni dependencias.
- Sin `git push`, sin Preview, sin deploy y sin eliminar worktrees.

---

## 7. Pendientes de Fase 2 (Zeus + Codex)

1. **Persistencia real de mensajes sticker** en el chat.
2. **Validación server-side por `sticker_id`** contra el catálogo de 122 stickers aprobados (rechazar IDs eliminados o inexistentes).
3. **Entitlement `stickers_plus`** que desbloquee en servidor los 65 stickers `plus` activos.
4. **Canje de códigos de desbloqueo** (transacción atómica de un solo uso, códigos almacenados únicamente por hash en DB).
5. **Rate limit** anti fuerza bruta en canje y envío.
6. **Idempotencia** (`client_mutation_id`) en envío de stickers y canje.
7. **Integración con Realtime o `REST_POLL`** en Sala Principal.
8. **Generación segura de 50 códigos fuera de Git** para entrega privada a Daniel.

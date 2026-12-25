# FREEZE_HASH_PLAN

Método y script del manifiesto que `G0` ejecutará. **No ejecutado como release.** Lo que se produjo
hoy para validar el instrumento está marcado `PRE_FREEZE_NON_AUTHORITATIVE`.

---

## §1 · Qué tiene que responder el manifiesto

El freeze no es un commit: es **un árbol único, quieto, hasheado y reproducible**. El manifiesto
tiene que permitir, meses después y en otra máquina, responder tres preguntas:

1. ¿el árbol de release es exactamente el que se certificó?
2. ¿qué archivo cambió, si algo cambió?
3. ¿qué se pierde si esta copia local desaparece?

Por eso el manifiesto no depende de Git (el árbol tiene 0 archivos trackeados) ni del estado del
build (`.output/` es un artefacto regenerable).

## §2 · Formato

Dos salidas, mismo contenido:

```
G0_TREE_MANIFEST.json      array de entradas, ordenado por ruta POSIX ascendente
G0_TREE_HASH.txt           un solo SHA-256 agregado + conteos
```

Entrada:

```json
{
  "path": "src/server.ts",          // relativo a approved/, siempre con "/"
  "size": 7372,
  "sha256": "b6564893…",
  "mtime": "2026-11-02T19:31:42.000Z",
  "category": "PRODUCT"             // PRODUCT | EVIDENCE | DELIVERY | TOOLING | CONFIG | OTHER
}
```

Hash agregado (determinista, sin timestamps dentro del material hasheado):

```
TREE_HASH = sha256( concat( path + "\0" + size + "\0" + sha256 + "\n" ) sobre las entradas ordenadas )
```

El `mtime` viaja en el manifiesto como información, **no** entra en el hash: un `touch` no debe
invalidar un árbol que no cambió de contenido.

## §3 · Reglas de exclusión (y lo que NO se excluye)

Se excluye **sólo** lo regenerable o sensible, con las reglas que el repo ya usa:

| excluido | por qué | origen de la regla |
|---|---|---|
| `node_modules/` (cualquier nivel) | dependencias reinstalables desde `bun.lock` | `approved/.gitignore:10`, `v2-integration/.gitignore` |
| `.output/`, `.wrangler/`, `.tanstack/`, `.vercel/`, `dist/` | artefactos de build | `approved/.gitignore:11-21` |
| `.env`, `.env.*`, `*.local`, `.dev.vars` | pueden contener secretos | `approved/.gitignore:17,21` |
| `*.log`, `.dev-server-*.log*` | ruido de ejecución | `approved/.gitignore:2-7` |
| `.DS_Store`, `*.sw?`, `.idea/`, `.vscode/*` | basura de editor | `approved/.gitignore:24-32` |

**NO se excluye:**

- un archivo de producto por estar **untracked** — el árbol entero lo está;
- `tools/**` — no está en Git, pero es herramienta de producción y el manifiesto la cubre;
- `evidence/**` y `delivery/evidence/**` — fuera de Git por decisión, pero son la prueba del
  release: se hashean y se marcan `EVIDENCE` / `DELIVERY`, no se descartan;
- `delivery/**` (los 16 archivos que sí están contemplados);
- cualquier `.md` de la raíz de `approved/` (`V2_*.md` incluidos).

El manifiesto registra las tres categorías por separado, de modo que quien lea sepa qué es producto
y qué es evidencia, sin que nada desaparezca del recuento.

## §4 · `GENERATE_G0_TREE_MANIFEST` — script completo

Node ≥ 20, sin dependencias. Sin `--freeze` escribe un archivo marcado y **no** produce artefacto de
release; con `--freeze` escribe el manifiesto definitivo y exige `--reason`.

```js
#!/usr/bin/env node
// GENERATE_G0_TREE_MANIFEST · V2 G0
// Uso:
//   node GENERATE_G0_TREE_MANIFEST.mjs --root v2-integration/approved --out <dir>
//   node GENERATE_G0_TREE_MANIFEST.mjs --root v2-integration/approved --out <dir> --freeze --reason "G0 freeze"
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const args = process.argv.slice(2);
const argOf = (n, d = null) => { const i = args.indexOf(n); return i === -1 ? d : (args[i + 1] ?? d); };
const has = (n) => args.includes(n);

const root = argOf('--root');
const outDir = argOf('--out');
const freeze = has('--freeze');
const reason = argOf('--reason');
if (!root || !outDir) { console.error('uso: --root <dir> --out <dir> [--freeze --reason <txt>]'); process.exit(2); }
if (freeze && !reason) { console.error('✗ --freeze exige --reason: un freeze sin motivo no es auditable.'); process.exit(2); }

const EXCLUDED_DIRS = new Set(['node_modules', '.output', '.wrangler', '.tanstack', '.vercel', 'dist', '.git', '.vinxi', '.nitro']);
const EXCLUDED_FILE = [
  /(^|\/)\.env(\..*)?$/, /\.local$/, /(^|\/)\.dev\.vars$/, /\.log$/,
  /^\.DS_Store$/, /\.sw[a-z]$/, /(^|\/)nul$/,
];

function category(rel) {
  if (rel.startsWith('src/')) return 'PRODUCT';
  if (rel.startsWith('public/')) return 'PRODUCT';
  if (rel.startsWith('scripts/')) return 'PRODUCT';
  if (rel.startsWith('tools/')) return 'TOOLING';
  if (rel.startsWith('evidence/')) return 'EVIDENCE';
  if (rel.startsWith('delivery/')) return 'DELIVERY';
  if (rel.startsWith('docs/')) return 'DOCS';
  if (!rel.includes('/')) return 'CONFIG';
  return 'OTHER';
}

const entries = [];
function walk(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, item.name);
    const rel = relative(root, abs).split(sep).join('/');
    if (item.isDirectory()) { if (!EXCLUDED_DIRS.has(item.name)) walk(abs); continue; }
    if (!item.isFile()) continue;
    if (EXCLUDED_FILE.some((re) => re.test(rel))) continue;
    const st = statSync(abs);
    entries.push({
      path: rel,
      size: st.size,
      sha256: createHash('sha256').update(readFileSync(abs)).digest('hex'),
      mtime: st.mtime.toISOString(),
      category: category(rel),
    });
  }
}
walk(root);
entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

const material = entries.map((e) => `${e.path}\0${e.size}\0${e.sha256}\n`).join('');
const treeHash = createHash('sha256').update(material).digest('hex');

const counts = entries.reduce((acc, e) => { acc[e.category] = (acc[e.category] ?? 0) + 1; return acc; }, {});
const header = {
  gate: 'V2_G0_FREEZE_READINESS_PRECHECK_R1',
  authoritative: freeze,
  marker: freeze ? 'G0_FREEZE_AUTHORITATIVE' : 'PRE_FREEZE_NON_AUTHORITATIVE',
  generated_at: new Date().toISOString(),
  root,
  reason: reason ?? null,
  total_files: entries.length,
  counts_by_category: counts,
  tree_hash: treeHash,
  hash_rule: 'sha256( concat( path \\0 size \\0 sha256 \\n ) ) con entradas ordenadas por path',
};

mkdirSync(outDir, { recursive: true });
const base = freeze ? 'G0_TREE_MANIFEST' : 'PRE_FREEZE_NON_AUTHORITATIVE_TREE_MANIFEST';
writeFileSync(join(outDir, base + '.json'), JSON.stringify({ header, entries }, null, 2) + '\n', 'utf8');
writeFileSync(join(outDir, base + '.tsv'),
  ['path\tsize\tsha256\tmtime\tcategory', ...entries.map((e) => `${e.path}\t${e.size}\t${e.sha256}\t${e.mtime}\t${e.category}`)].join('\n') + '\n', 'utf8');

console.log(header.marker);
console.log(`root        = ${root}`);
console.log(`total_files = ${entries.length}  (${Object.entries(counts).map(([k, v]) => `${k}:${v}`).join(' ')})`);
console.log(`tree_hash   = ${treeHash}`);
console.log(`salida      = ${join(outDir, base + '.json')}`);
```

## §5 · Cómo se usa en `G0`

```powershell
# 1 · congelar: sólo cuando ACTIVE_PRODUCT_WRITERS = 0 y el árbol está quieto
node GENERATE_G0_TREE_MANIFEST.mjs `
     --root 'v2-integration/approved' `
     --out  'v2-integration/preserved/v2-g0-freeze-r1-<fecha>' `
     --freeze --reason 'G0 freeze aprobado por el owner'

# 2 · verificar después, en cualquier momento, desde cualquier copia
node GENERATE_G0_TREE_MANIFEST.mjs --root 'v2-integration/approved' --out "$env:TEMP\g0verify"
# comparar tree_hash con G0_TREE_MANIFEST.json
```

## §6 · Validación del instrumento (hecha hoy, no autoritativa)

El script se ejecutó contra el árbol real en modo **no-freeze**, con salida fuera del paquete
(`%TEMP%`). Resultado:

```
PRE_FREEZE_NON_AUTHORITATIVE
root        = v2-integration/approved
total_files = 873
categories  = PRODUCT:359  EVIDENCE:335  DELIVERY:144  CONFIG:24  TOOLING:6  DOCS:4  OTHER:1
tree_hash   = 2f05a3beae536cdf4d0fbdc14bdcaadfbb684da70e3d7a8d57560e513ff95cb0
```

Dos comprobaciones más, ejecutadas:

- **determinismo:** dos pasadas seguidas → **el mismo** `tree_hash`.
- **guarda de freeze:** `--freeze` sin `--reason` → `exit 2`, «un freeze sin motivo no es auditable».

### Reconciliación con el inventario (cuadra al archivo)

| paso | archivos |
|---|---|
| total del inventario (excl. node_modules) | 1130 |
| − `.output/` (artefacto de build) | −246 |
| − `.wrangler/` (artefacto de Cloudflare) | −1 |
| − 9 `*.log` de `evidence/codex-magic-chat-r1/` | −9 |
| − 1 `.dev-server-5173.log` de la raíz | −1 |
| **= entradas del manifiesto** | **873** |

Los 10 archivos que el manifiesto deja fuera son **todos** artefactos o logs regenerables; ninguno es
producto, ninguno es evidencia con contenido (los `.log` de build/test se pueden repetir). Se listan
explícitamente para que la diferencia no sea un misterio:

```
evidence/codex-magic-chat-r1/build-final.log
evidence/codex-magic-chat-r1/build.log
evidence/codex-magic-chat-r1/chat-tests-final.log
evidence/codex-magic-chat-r1/chat-tests.log
evidence/codex-magic-chat-r1/full-suite-final.log
evidence/codex-magic-chat-r1/full-suite.log
evidence/codex-magic-chat-r1/selected-state-tests.log
evidence/codex-magic-chat-r1/typecheck-final.log
evidence/codex-magic-chat-r1/typecheck.log
.dev-server-5173.log
```

`OTHER:1` es `.lovable/project.json` (metadato de proyecto, se hashea igual). `CONFIG:24` son los
archivos de la raíz de `approved/` que no son logs.

> El `tree_hash` de arriba describe el árbol **de hoy**. No es el hash de release y no debe citarse
> como tal: entre hoy y `G0` puede escribir alguien. Cuando se congele, el número saldrá del mismo
> script con `--freeze` y quedará en `G0_TREE_MANIFEST.json`.

## §7 · Reproducibilidad: qué puede hacer fallar el hash

| causa | efecto | cómo se evita |
|---|---|---|
| `touch` sin cambio de contenido | `mtime` cambia, `tree_hash` **no** | el mtime no entra en el material |
| CRLF/LF distinto al copiar | `sha256` cambia | copiar en binario; el repo usa LF |
| un archivo nuevo sin excluir | `tree_hash` cambia | es lo correcto: detecta la escritura |
| orden del sistema de archivos | ninguno | se ordena por `path` antes de hashear |
| rutas con acentos | ninguno | se usa `relative()` con `/`, UTF-8 |


const fs = require('fs');
const path = require('path');
const root = process.argv[2];
const patterns = process.argv.slice(3);
const skip = new Set(['node_modules', '.git', 'dist', 'build', '.vite', '_bak']);
const results = [];
function walk(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of entries) {
    if (skip.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { walk(full); continue; }
    if (!/\.(js|jsx|ts|tsx|mjs|cjs)$/.test(e.name)) continue;
    let text;
    try { text = fs.readFileSync(full, 'utf8'); } catch (err) { continue; }
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      for (const p of patterns) {
        if (lines[i].includes(p)) { results.push(full + ':' + (i + 1) + ': ' + lines[i].trim().slice(0, 160)); break; }
      }
    }
  }
}
walk(root);
console.log(results.join('\n') || '(sin coincidencias)');

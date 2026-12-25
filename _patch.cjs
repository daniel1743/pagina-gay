const fs = require('fs');

const target = process.argv[2];
const editsFile = process.argv[3];

const raw = fs.readFileSync(target, 'utf8');
const crlf = raw.split('\r\n').length - 1;
const bareLf = raw.split('\n').length - 1 - crlf;
const eol = crlf > 0 ? '\r\n' : '\n';
const lines = raw.split(/\r?\n/);
const edits = JSON.parse(fs.readFileSync(editsFile, 'utf8'));

const sorted = [...edits].sort((a, b) => b.start - a.start);

for (const edit of sorted) {
  const insert = edit.insert || [];
  const removeCount = Math.max(0, edit.end - edit.start + 1);
  lines.splice(edit.start - 1, removeCount, ...insert);
}

fs.writeFileSync(target, lines.join(eol));
console.log('PATCHED ' + target);
console.log('  edits=' + edits.length + ' lines=' + lines.length);
console.log('  eol=' + (eol === '\r\n' ? 'CRLF' : 'LF') + ' (was CRLF=' + crlf + ' bareLF=' + bareLf + ')');

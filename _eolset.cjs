const fs = require('fs');
const f = process.argv[2];
const mode = process.argv[3];
const lines = fs.readFileSync(f, 'utf8').split(/\r?\n/);
fs.writeFileSync(f, lines.join(mode === 'lf' ? '\n' : '\r\n'));
console.log('EOL ' + f + ' set to ' + mode);

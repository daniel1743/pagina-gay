const fs = require('fs');
const crypto = require('crypto');

const f = process.argv[2];
const raw = fs.readFileSync(f);
const text = raw.toString('utf8');
console.log('file   ' + f);
console.log('sha256 ' + crypto.createHash('sha256').update(raw).digest('hex'));
console.log('bytes  ' + raw.length);
console.log('lines  ' + text.split('\n').length);

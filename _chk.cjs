const fs = require('fs');
const parser = require('@babel/parser');

const files = process.argv.slice(2);
let failed = false;

for (const f of files) {
  try {
    const code = fs.readFileSync(f, 'utf8');
    parser.parse(code, { sourceType: 'module', plugins: ['jsx'] });
    console.log('OK   ' + f);
  } catch (e) {
    failed = true;
    console.log('FAIL ' + f);
    console.log('     ' + e.message);
  }
}

process.exit(failed ? 1 : 0);

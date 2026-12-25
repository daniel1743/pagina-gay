import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve('v2-integration/approved/.vercel/output');
const destination = resolve('.vercel/output');

if (!existsSync(source)) {
  throw new Error(`V2 Nitro output not found: ${source}`);
}

rmSync(destination, { force: true, recursive: true });
mkdirSync(destination, { recursive: true });
cpSync(source, destination, { recursive: true });
console.log(`[vercel] copied V2 Nitro output to ${destination}`);

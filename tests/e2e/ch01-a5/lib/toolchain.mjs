/**
 * CH-01 A5 — resolución de herramientas de harness (sin dependencias nuevas).
 *
 * El repositorio NO instala Playwright/Puppeteer ni `ws`. En esta máquina ya
 * existen binarios de navegador y módulos en cachés locales fuera del repo.
 * Este módulo los localiza por ruta absoluta y falla con un mensaje explícito
 * si no están. No modifica `package.json` ni `node_modules`.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export const REPO_ROOT = path.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));

/** Rutas candidatas (todas fuera del repo): caché npx de Playwright y binarios ms-playwright. */
const PLAYWRIGHT_CANDIDATES = [
  process.env.CH01_A5_PLAYWRIGHT_CORE,
  'C:/Users/Lenovo/AppData/Local/npm-cache/_npx/705bc6b22212b352/node_modules/playwright-core',
  'C:/Users/Lenovo/AppData/Local/npm-cache/_npx/db89d7302a373f10/node_modules/playwright-core',
  'C:/Users/Lenovo/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core',
].filter(Boolean);

const WS_CANDIDATES = [
  process.env.CH01_A5_WS,
  'C:/Users/Lenovo/AppData/Local/npm-cache/_npx/67eb4586ca667318/node_modules/ws',
  path.join(REPO_ROOT, 'node_modules/ws'),
].filter(Boolean);

const CHROME_CANDIDATES = [
  process.env.CH01_A5_CHROME,
  'C:/Users/Lenovo/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe',
  'C:/Users/Lenovo/AppData/Local/ms-playwright/chromium-1234/chrome-win64/chrome.exe',
  'C:/Users/Lenovo/AppData/Local/ms-playwright/chromium-1208/chrome-win64/chrome.exe',
  'C:/Users/Lenovo/.cache/puppeteer/chrome/win64-121.0.6167.85/chrome-win64/chrome.exe',
].filter(Boolean);

const firstExisting = (candidates, kind) => {
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`CH01_A5_TOOLCHAIN_MISSING: no se encontró ${kind}. Candidatos:\n${candidates.join('\n')}`);
};

export const resolvePlaywrightCore = () => {
  const dir = firstExisting(PLAYWRIGHT_CANDIDATES, 'playwright-core (harness)');
  return { dir, module: require(dir), version: require(path.join(dir, 'package.json')).version };
};

export const resolveWs = () => {
  const dir = firstExisting(WS_CANDIDATES, 'paquete ws (servidor Realtime del fixture)');
  return { dir, module: require(dir), version: require(path.join(dir, 'package.json')).version };
};

export const resolveChromium = () => firstExisting(CHROME_CANDIDATES, 'binario Chromium');

/**
 * Certificado autofirmado local (PFX) para poder servir el fixture Supabase por
 * HTTPS. Es necesario porque `supabaseMediaService` exige URLs `https://` para
 * el resultado de storage; con `http://` la prueba de media daría un falso
 * negativo provocado por el harness, no por el producto.
 *
 * Se usa `pfx` directamente en `https.createServer` (Node abandonó el soporte
 * pkcs12 en `crypto.createPrivateKey`, pero `tls` sí acepta el contenedor PFX).
 */
export const FIXTURE_CERT_PFX = path.join(os.tmpdir(), 'ch01-a5-fixture.pfx');
export const FIXTURE_CERT_PASSWORD = 'ch01-a5-fixture';

export const ensureFixtureCertificate = (spawnSync) => {
  if (fs.existsSync(FIXTURE_CERT_PFX)) return FIXTURE_CERT_PFX;
  const pfxWin = FIXTURE_CERT_PFX.replace(/\//g, '\\');
  const script = [
    "$ErrorActionPreference='Stop'",
    "$cert = New-SelfSignedCertificate -DnsName 'localhost','127.0.0.1' -CertStoreLocation 'Cert:\\CurrentUser\\My' -NotAfter (Get-Date).AddYears(1) -FriendlyName 'ch01-a5-fixture'",
    `$pwd = ConvertTo-SecureString -String '${FIXTURE_CERT_PASSWORD}' -Force -AsPlainText`,
    `Export-PfxCertificate -Cert $cert -FilePath '${pfxWin}' -Password $pwd | Out-Null`,
    'Remove-Item ("Cert:\\CurrentUser\\My\\" + $cert.Thumbprint) -Force',
  ].join('; ');
  const result = spawnSync('pwsh', ['-NoProfile', '-Command', script], { encoding: 'utf8' });
  if (result.status !== 0 || !fs.existsSync(FIXTURE_CERT_PFX)) {
    throw new Error(`CH01_A5_CERT_FAILED: ${result.stderr || result.stdout || 'sin salida'}`);
  }
  return FIXTURE_CERT_PFX;
};

import { createServer } from 'vite';
import path from 'node:path';
import os from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';

/** Offline Node/Vite SSR harness. No application/SDK modules are replaced. */
export async function openRuntime({ configured = true } = {}) {
  const audit = { network: [], listeners: [], storageWrites: [], intervals: [], loaded: [] };
  const restores = [];
  const replace = (object, key, value) => {
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    Object.defineProperty(object, key, { configurable: true, writable: true, value });
    restores.push(() => descriptor ? Object.defineProperty(object, key, descriptor) : delete object[key]);
  };
  const deny = (transport) => (...args) => {
    // Record transport only: never credentials, request bodies or URLs from config.
    audit.network.push({ transport });
    throw new Error('CHAT2_RUNTIME_NETWORK_DENIED');
  };
  replace(globalThis, 'fetch', async (...args) => deny('fetch')(...args));
  replace(globalThis, 'WebSocket', class { constructor() { deny('WebSocket')(); } });
  replace(globalThis, 'XMLHttpRequest', class { constructor() { deny('XMLHttpRequest')(); } });
  for (const object of [http, https]) for (const key of ['request', 'get']) replace(object, key, deny(key));
  replace(net.Socket.prototype, 'connect', deny('socket'));
  replace(tls, 'connect', deny('tls'));
  const storage = () => {
    const data = new Map();
    return { getItem: (key) => data.get(key) ?? null,
      setItem: (key, value) => { audit.storageWrites.push(String(key)); data.set(key, String(value)); },
      removeItem: (key) => { audit.storageWrites.push(String(key)); data.delete(key); },
      clear: () => data.clear(), key: (i) => [...data.keys()][i] ?? null, get length() { return data.size; } };
  };
  const localStorage = storage(), sessionStorage = storage();
  replace(globalThis, 'localStorage', localStorage);
  replace(globalThis, 'sessionStorage', sessionStorage);
  replace(globalThis, 'window', { localStorage, sessionStorage, location: { hostname: 'localhost', search: '', hash: '', href: 'http://localhost/' },
    addEventListener: (type) => audit.listeners.push(String(type)), removeEventListener: () => {} });
  const nativeInterval = globalThis.setInterval;
  const intervals = new Set();
  replace(globalThis, 'setInterval', (...args) => {
    audit.intervals.push({ milliseconds: args[1] });
    const interval = nativeInterval(...args); interval.unref?.(); intervals.add(interval); return interval;
  });
  const cacheDir = await mkdtemp(path.join(os.tmpdir(), 'chat2-runtime-vite-'));
  const cleanupCache = async () => {
    const resolved = path.resolve(cacheDir), tempRoot = path.resolve(os.tmpdir());
    if (path.dirname(resolved) !== tempRoot || !path.basename(resolved).startsWith('chat2-runtime-vite-')) {
      throw new Error('CHAT2_RUNTIME_CACHE_OUTSIDE_TEMP');
    }
    await rm(resolved, { recursive: true, force: true });
  };
  // Explicit synthetic configuration. No .env file or saved login is loaded.
  const env = {
    VITE_ENABLE_SUPABASE: configured ? 'true' : 'false',
    VITE_AUTH_PROVIDER: 'supabase',
    VITE_SUPABASE_URL: configured ? 'https://chat2-runtime.invalid' : '',
    VITE_SUPABASE_ANON_KEY: configured ? 'runtime-offline-noncredential-key' : '',
  };
  const firebaseKeys = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID', 'MEASUREMENT_ID'];
  for (const key of firebaseKeys) env[`VITE_FIREBASE_${key}`] = '';
  const define = Object.fromEntries(Object.entries(env).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]));
  Object.assign(define, { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true' });
  let server;
  try {
    server = await createServer({ configFile: false, root: process.cwd(), cacheDir, envDir: cacheDir,
      envPrefix: '__CHAT2_RUNTIME_UNUSED_', define, logLevel: 'silent',
      resolve: { alias: { '@': path.resolve('src') }, extensions: ['.jsx', '.js', '.tsx', '.ts', '.json'] },
      server: { middlewareMode: true, hmr: false, watch: { ignored: ['**/*'] } },
      optimizeDeps: { disabled: true },
    });
    return { audit,
      async load(id) { const module = await server.ssrLoadModule(id); audit.loaded.push(id); return module; },
      async close() {
        await server.close();
        for (const interval of intervals) clearInterval(interval);
        restores.reverse().forEach((restore) => restore());
        await cleanupCache();
      },
    };
  } catch (error) {
    if (server) await server.close();
    for (const interval of intervals) clearInterval(interval);
    restores.reverse().forEach((restore) => restore());
    await cleanupCache();
    throw error;
  }
}

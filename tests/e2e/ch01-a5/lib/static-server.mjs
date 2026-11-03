/**
 * CH-01 A5 — Servidor estático local para el artefacto compilado (`dist`).
 *
 * Sirve el build Supabase fuera del repo (sin tocar `dist/`) con fallback SPA,
 * que es lo que necesita React Router para las rutas profundas.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

export const startStaticServer = async ({ distDir, port = 4180, host = '127.0.0.1' }) => {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`CH01_A5_DIST_MISSING: no hay index.html en ${distDir}`);
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${host}:${port}`);
    const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    let filePath = path.join(distDir, relative);

    if (!filePath.startsWith(distDir)) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }

    if (relative && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { 'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    if (relative && fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      const indexPath = path.join(filePath, 'index.html');
      if (fs.existsSync(indexPath)) {
        filePath = indexPath;
        res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' });
    fs.createReadStream(path.join(distDir, 'index.html')).pipe(res);
  });

  await new Promise((resolve) => server.listen(port, host, resolve));
  return {
    origin: `http://${host}:${port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
};

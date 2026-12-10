import http from 'node:http';
import https from 'node:https';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createAuthServer } from '../auth/server.mjs';
import { connectUserStore } from '../auth/users.mjs';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

export function createWebServer({ dist = fileURLToPath(new URL('../../dist', import.meta.url)), predictionUrl = process.env.PREDICTION_URL, userStore } = {}) {
  const root = resolve(dist);
  const auth = createAuthServer({ userStore });
  return http.createServer(async (req, res) => {
    const send = (status, message) => {
      if (res.destroyed || res.writableEnded) return;
      if (res.headersSent) return res.destroy();
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ message }));
    };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === '/health') return send(200, 'ready');
      if (pathname.startsWith('/api/auth/')) return auth.emit('request', req, res);
      if (pathname.startsWith('/api/prediction/')) {
        if (!predictionUrl) return send(503, 'Prediction service is not configured.');
        const target = new URL(predictionUrl);
        if (!['http:', 'https:'].includes(target.protocol)) return send(503, 'Invalid prediction service configuration.');
        const headers = { ...req.headers, host: target.host };
        delete headers.cookie;
        delete headers.authorization;
        const upstream = (target.protocol === 'https:' ? https : http).request(target, {
          method: req.method, path: req.url, headers,
        }, response => {
          res.writeHead(response.statusCode, response.headers);
          response.on('error', () => res.destroy());
          response.pipe(res);
        });
        upstream.setTimeout(120000, () => upstream.destroy(new Error('Prediction timeout')));
        upstream.on('error', () => send(502, 'Prediction service is unavailable. Please retry.'));
        req.on('aborted', () => upstream.destroy());
        res.on('close', () => { if (!res.writableEnded) upstream.destroy(); });
        req.pipe(upstream);
        return;
      }
      if (pathname === '/api' || pathname.startsWith('/api/')) return send(404, 'API not found.');
      if (!['GET', 'HEAD'].includes(req.method)) return send(405, 'Method not allowed.');
      let file = resolve(root, `.${pathname}`);
      if (file !== root && !file.startsWith(root + sep)) return send(403, 'Forbidden.');
      if (pathname.split('/').some(part => part.startsWith('.'))) return send(404, 'Not found.');
      try {
        if (!(await stat(file)).isFile()) throw new Error('Not a file');
      } catch {
        if (extname(pathname) || pathname.startsWith('/assets/')) return send(404, 'Not found.');
        file = resolve(root, 'index.html');
      }
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': mime[extname(file)] || 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (error) {
      send(error instanceof URIError ? 400 : 500, 'Could not serve request.');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.FRONTEND_ORIGIN && process.env.RENDER_EXTERNAL_URL) process.env.FRONTEND_ORIGIN = process.env.RENDER_EXTERNAL_URL;
  let userStore;
  try {
    userStore = await connectUserStore();
    console.log('StudentAI user database connected');
  } catch {
    console.error(process.env.MONGODB_URI
      ? 'MongoDB is unavailable; the website will start, but account login and registration are disabled until the database is reachable.'
      : 'MONGODB_URI is not configured; the website will start, but account login and registration are disabled.');
  }
  const server = createWebServer({ userStore });
  server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('StudentAI web server ready'));
}

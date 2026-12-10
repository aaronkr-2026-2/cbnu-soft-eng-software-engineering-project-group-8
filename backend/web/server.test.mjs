import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWebServer } from './server.mjs';
import { createTestStore } from '../auth/test-store.mjs';

async function listen(server, t) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('production server: SPA, assets, auth sessions, prediction proxy', async t => {
  const dist = await mkdtemp(join(tmpdir(), 'studentai-web-'));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await writeFile(join(dist, 'index.html'), '<html>StudentAI</html>');
  await writeFile(join(dist, 'main.js'), 'console.log("ready")');
  const predictionUrl = await listen(http.createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    res.writeHead(201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ path: req.url, method: req.method, body, cookie: req.headers.cookie ?? null }));
  }), t);
  const base = await listen(createWebServer({ dist, predictionUrl, userStore: await createTestStore() }), t);
  for (const path of ['/', '/detect', '/grade-goal', '/study-sprint']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '<html>StudentAI</html>');
  }
  assert.match((await fetch(base + '/main.js')).headers.get('content-type'), /javascript/);
  for (const path of ['/assets/missing.js', '/api/missing', '/.env']) assert.equal((await fetch(base + path)).status, 404);
  const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'student@demo.com', password: 'Student123!' }) });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(base + '/api/auth/me', { headers: { cookie } })).status, 200);
  assert.equal((await fetch(base + '/api/auth/logout', { method: 'POST', headers: { cookie } })).status, 200);
  assert.equal((await fetch(base + '/api/auth/me', { headers: { cookie } })).status, 401);
  assert.equal((await fetch(base + '/api/study-planner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 404);
  const response = await fetch(base + '/api/prediction/predict?test=1', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: '{"age":18}' });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { path: '/api/prediction/predict?test=1', method: 'POST', body: '{"age":18}', cookie: null });
});

test('unconfigured prediction service returns JSON instead of the SPA', async t => {
  const base = await listen(createWebServer({ predictionUrl: '' }), t);
  const response = await fetch(base + '/api/prediction/health');
  assert.equal(response.status, 503);
  assert.match((await response.json()).message, /not configured/);
});

test('website stays available when MongoDB-backed accounts are not configured', async t => {
  const dist = await mkdtemp(join(tmpdir(), 'studentai-web-no-db-'));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await writeFile(join(dist, 'index.html'), '<html>StudentAI</html>');
  const base = await listen(createWebServer({ dist }), t);
  const page = await fetch(base + '/study-sprint');
  assert.equal(page.status, 200);
  assert.equal(await page.text(), '<html>StudentAI</html>');
  const response = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Student', email: 'student@example.com', password: 'safe-password-123' }) });
  assert.equal(response.status, 503);
  assert.match((await response.json()).message, /cơ sở dữ liệu/);
});

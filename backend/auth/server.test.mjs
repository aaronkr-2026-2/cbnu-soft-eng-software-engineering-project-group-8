import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthServer } from './server.mjs';
import { createTestStore } from './test-store.mjs';

async function setup(t) {
  const server = createAuthServer({ userStore: await createTestStore() });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api/auth`;
  return (path, options) => fetch(`${base}/${path}`, options);
}
const credentials = { email: 'student@demo.com', password: 'Student123!' };
const post = data => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

test('login, restore session, logout and invalidate previous cookie', async t => {
  const request = await setup(t);
  assert.equal((await request('me')).status, 401);
  const login = await request('login', post(credentials));
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  const data = await login.json();
  assert.equal(data.user.email, credentials.email);
  assert.equal(data.user.password, undefined);
  const options = { headers: { cookie: cookie.split(';')[0] } };
  assert.equal((await request('me', options)).status, 200);
  assert.equal((await request('logout', { ...options, method: 'POST' })).status, 200);
  assert.equal((await request('me', options)).status, 401);
});

test('incorrect credentials and forged cookies are rejected', async t => {
  const request = await setup(t);
  assert.equal((await request('login', post({ ...credentials, password: 'wrong' }))).status, 401);
  assert.equal((await request('login', post({ ...credentials, email: 'unknown@demo.com' }))).status, 401);
  assert.equal((await request('me', { headers: { cookie: 'studentai_session=forged' } })).status, 401);
});

test('validates JSON, content type, field types, body size and origin', async t => {
  const request = await setup(t);
  assert.equal((await request('login', post(null))).status, 400);
  assert.equal((await request('login', post({ email: [], password: 123 }))).status, 400);
  assert.equal((await request('login', { ...post({}), body: '{' })).status, 400);
  assert.equal((await request('login', { method: 'POST', body: '{}' })).status, 415);
  assert.equal((await request('login', post({ password: 'a'.repeat(5000) }))).status, 413);
  assert.equal((await request('login', { ...post(credentials), headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.example' } })).status, 403);
});

test('normalizes email and rotates a previously authenticated session', async t => {
  const request = await setup(t);
  const first = await request('login', post({ ...credentials, email: ' STUDENT@DEMO.COM ' }));
  assert.equal(first.status, 200);
  const oldCookie = first.headers.get('set-cookie').split(';')[0];
  const second = await request('login', { ...post(credentials), headers: { 'Content-Type': 'application/json', cookie: oldCookie } });
  assert.equal(second.status, 200);
  assert.notEqual(second.headers.get('set-cookie').split(';')[0], oldCookie);
  assert.equal((await request('me', { headers: { cookie: oldCookie } })).status, 401);
});

test('rate limits repeated failed login attempts', async t => {
  const request = await setup(t);
  for (let i = 0; i < 10; i++) assert.equal((await request('login', post({ ...credentials, password: 'wrong' }))).status, 401);
  assert.equal((await request('login', post(credentials))).status, 429);
});

test('registration normalizes email, signs in, rejects duplicates and supports later login', async t => {
  const request = await setup(t);
  const account = { name: ' New Student ', email: ' NEW@EXAMPLE.COM ', password: 'Secure123!' };
  const response = await request('register', post(account));
  assert.equal(response.status, 201);
  const { user } = await response.json();
  assert.deepEqual(Object.keys(user).sort(), ['email', 'id', 'name']);
  assert.equal(user.name, 'New Student');
  assert.equal(user.email, 'new@example.com');
  const cookie = response.headers.get('set-cookie').split(';')[0];
  assert.deepEqual((await (await request('me', { headers: { cookie } })).json()).user, user);
  assert.equal((await request('register', post({ ...account, email: 'new@example.com' }))).status, 409);
  await request('logout', { method: 'POST', headers: { cookie } });
  const login = await request('login', post(account));
  assert.equal(login.status, 200);
  assert.deepEqual((await login.json()).user, user);
});

test('registration rejects invalid names, emails and passwords', async t => {
  const request = await setup(t);
  const valid = { name: 'Student', email: 'new@example.com', password: 'Secure123!' };
  for (const invalid of [{ name: '' }, { name: ' ' }, { name: 'a'.repeat(101) }, { email: 'invalid' }, { password: 'short' }, { password: 'a'.repeat(129) }, { name: {} }]) {
    assert.equal((await request('register', post({ ...valid, ...invalid }))).status, 400);
  }
});

test('stored passwords are salted hashes and do not survive in plaintext', async () => {
  const store = await createTestStore();
  const first = await store.findByEmail(credentials.email);
  const second = await store.create({ name: 'Second', email: 'second@example.com', password: credentials.password });
  assert.equal(first.password, undefined);
  assert.equal(first.credentials.hash.length, 128);
  assert.notEqual(first.credentials.hash, credentials.password);
  assert.notEqual(first.credentials.salt, second.credentials.salt);
  assert.notEqual(first.credentials.hash, second.credentials.hash);
});

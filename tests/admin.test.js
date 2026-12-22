import test from 'node:test';
import assert from 'node:assert/strict';
import admin, { makeSession, validSession } from '../api/admin.js';
import feedback from '../api/feedback.js';

Object.assign(process.env, { ADMIN_EMAIL: 'boss@example.com', ADMIN_PASSWORD: 'test-only', SUPABASE_SERVICE_ROLE_KEY: 'test-key', SUPABASE_URL: 'http://db.test' });
const call = async (handler, body, headers = {}, method = 'POST') => {
  const out = { headers: {} }; const res = { status: (c) => { out.code = c; return res; }, json: (d) => { out.data = d; }, setHeader: (k, v) => { out.headers[k] = v; } };
  await handler({ method, headers: { host: 'game.example', ...headers }, body }, res); return out;
};
const from = (ip) => ({ 'x-forwarded-for': ip });

test('a session works until it expires and cannot be forged', () => {
  const s = makeSession(); assert.ok(validSession(`a=1; admin=${s}`));
  assert.ok(!validSession(`admin=${s}`, Date.now() + 9 * 3600_000)); assert.ok(!validSession('')); assert.ok(!validSession(`admin=${Date.now() + 1e9}.${s.split('.')[1]}`));
  process.env.ADMIN_PASSWORD = 'changed'; assert.ok(!validSession(`admin=${s}`)); process.env.ADMIN_PASSWORD = ''; assert.ok(!validSession(`admin=${makeSession()}`)); process.env.ADMIN_PASSWORD = 'test-only';
});
test('only the right email and password log in, and the cookie is locked down', async () => {
  const bad = await call(admin, { action: 'login', email: 'boss@example.com', password: 'nope' }, from('1')); assert.equal(bad.code, 401); assert.ok(!bad.headers['Set-Cookie']);
  const ok = await call(admin, { action: 'login', email: ' Boss@Example.com ', password: 'test-only' }, from('1')); assert.equal(ok.code, 200); assert.match(ok.headers['Set-Cookie'], /HttpOnly; SameSite=Strict; .*Secure/);
  assert.equal((await call(admin, { action: 'list' }, from('1'))).code, 401);
});
test('login is off while no password is set, and guessing is slowed down', async () => {
  process.env.ADMIN_PASSWORD = ''; assert.equal((await call(admin, { action: 'login', email: 'boss@example.com', password: '' }, from('2'))).code, 503); process.env.ADMIN_PASSWORD = 'test-only';
  let last; for (let i = 0; i < 7; i++) last = await call(admin, { action: 'login', email: 'x', password: 'y' }, from('3')); assert.equal(last.code, 429);
});
test('feedback is tidied, checked and saved', async (t) => {
  const calls = []; t.mock.method(globalThis, 'fetch', async (url, o) => { calls.push([url, JSON.parse(o.body)]); return { ok: true, status: 201 }; });
  assert.equal((await call(feedback, { name: '', message: ' \n ' }, from('4'))).code, 400);
  assert.equal((await call(feedback, { message: 'spam spam', website: 'x' }, from('4'))).code, 200); assert.equal(calls.length, 0);
  assert.equal((await call(feedback, { name: ' ', message: 'Loved it' }, from('4'))).code, 200); assert.equal((await call(feedback, { message: '👍' }, from('4'))).code, 200);
  assert.deepEqual(calls[0], ['http://db.test/rest/v1/feedback', { name: null, message: 'Loved it' }]); assert.equal(calls[1][1].message, '👍');
});

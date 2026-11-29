// Run with the API server already running:  npm --prefix server run test:security
// Optional role tests: temporarily add TEST_STUDENT_EMAIL / TEST_STUDENT_PASSWORD and
// TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD to the root .env (delete them afterwards).
import { env } from '../src/config/env.js';

const BASE = process.env.API_URL || `http://localhost:${env.port}/api`;
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : ` ${extra}`}`);
  if (!ok) failed++;
};
const call = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, headers: res.headers, json: await res.json().catch(() => ({})) };
};
async function login(email, password) {
  const r = await fetch(`${env.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  return j.access_token || null;
}

console.log(`Security check against ${BASE}\n`);
const id = '123e4567-e89b-12d3-a456-426614174000';

console.log('Server basics');
const health = await call('/health').catch(() => null);
if (!health) { console.log('  ✗ Cannot reach the server. Start it with: npm run dev:server'); process.exit(1); }
check('Health endpoint responds', health.status === 200);
check('X-Powered-By header is hidden', !health.headers.get('x-powered-by'));
check('Unknown API route returns 404 JSON', (await call('/nope')).status === 404);

console.log('\nNo token: every protected route must refuse');
for (const [method, path] of [
  ['GET', '/auth/me'], ['GET', '/students/me'], ['PATCH', '/students/me'],
  ['GET', '/admin/stats'], ['GET', '/admin/students'], ['GET', '/admin/students/export'],
  ['GET', `/admin/students/${id}`], ['PATCH', `/admin/students/${id}`], ['DELETE', `/admin/students/${id}`],
]) {
  const r = await call(path, { method });
  check(`${method} ${path} -> 401`, r.status === 401, `(got ${r.status})`);
}

console.log('\nFake token');
check('Garbage token on admin route -> 401', (await call('/admin/stats', { token: 'abc.def.ghi' })).status === 401);

console.log('\nRegistration input rules');
const bad = await call('/auth/register', { method: 'POST', body: { firstName: '', email: 'x', password: '1', role: 'admin' } });
check('Invalid registration -> 400 with field errors', bad.status === 400 && bad.json.details && bad.json.details.passport);

if (process.env.TEST_STUDENT_EMAIL && process.env.TEST_STUDENT_PASSWORD) {
  console.log('\nStudent account');
  const t = await login(process.env.TEST_STUDENT_EMAIL, process.env.TEST_STUDENT_PASSWORD);
  check('Student can sign in', !!t);
  if (t) {
    check('Student can read own record', (await call('/students/me', { token: t })).status === 200);
    check('Student is BLOCKED from admin stats (403)', (await call('/admin/stats', { token: t })).status === 403);
    check('Student is BLOCKED from the student list (403)', (await call('/admin/students', { token: t })).status === 403);
    check('Student is BLOCKED from deleting (403)', (await call(`/admin/students/${id}`, { method: 'DELETE', token: t })).status === 403);
  }
}
if (process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD) {
  console.log('\nAdmin account');
  const t = await login(process.env.TEST_ADMIN_EMAIL, process.env.TEST_ADMIN_PASSWORD);
  check('Admin can sign in', !!t);
  if (t) {
    check('Admin can read stats', (await call('/admin/stats', { token: t })).status === 200);
    check('Admin can list students', (await call('/admin/students', { token: t })).status === 200);
    check('Admin cannot use student-only route (403)', (await call('/students/me', { token: t })).status === 403);
    check('Bad student id -> 404', (await call('/admin/students/not-a-uuid', { token: t })).status === 404);
  }
}

console.log(failed ? `\n${failed} check(s) FAILED.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);

import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.AUTH_ACCESS_TOKEN_SECRET = 'test-only-auth-secret-that-is-long-enough';

const {
  createAccessToken,
  createOpaqueToken,
  hashToken,
  verifyAccessToken,
} = await import('../src/modules/auth/auth.tokens.js');
const { registerSchema } = await import('../src/modules/auth/auth.schemas.js');

test('access tokens contain the authenticated subject and role', async () => {
  const token = await createAccessToken({
    id: 'a82a45c7-8585-41a3-b2e1-9c2f875b25e7',
    role: 'student',
  });

  assert.deepEqual(await verifyAccessToken(token), {
    id: 'a82a45c7-8585-41a3-b2e1-9c2f875b25e7',
    role: 'student',
  });
  await assert.rejects(() => verifyAccessToken(`${token}invalid`));
});

test('opaque refresh tokens are random and only deterministic hashes are stored', () => {
  const firstToken = createOpaqueToken();
  const secondToken = createOpaqueToken();

  assert.notEqual(firstToken, secondToken);
  assert.notEqual(hashToken(firstToken), firstToken);
  assert.equal(hashToken(firstToken), hashToken(firstToken));
});

test('registration normalizes email and rejects weak passwords', () => {
  const parsed = registerSchema.parse({
    name: 'Student',
    email: '  Student@Example.com ',
    password: 'a-secure-password',
  });

  assert.equal(parsed.email, 'student@example.com');
  assert.equal(registerSchema.safeParse({
    name: 'Student',
    email: 'student@example.com',
    password: 'short',
  }).success, false);
});

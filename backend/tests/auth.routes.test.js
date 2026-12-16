import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DOTENV_CONFIG_PATH = '.env.test';
process.env.AUTH_ACCESS_TOKEN_SECRET = 'test-only-auth-secret-that-is-long-enough';
const { default: app } = await import('../src/app.js');

async function withServer(run) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('refresh rejects untrusted origins before reading cookie credentials', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Origin: 'https://untrusted.example' },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.errors[0].code, 'UNTRUSTED_ORIGIN');
  });
});

test('refresh requires the HttpOnly refresh cookie', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173' },
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.errors[0].code, 'AUTHENTICATION_REQUIRED');
  });
});

test('Google OAuth fails explicitly when credentials are not configured', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/auth/google/login`, { redirect: 'manual' });
    const body = await response.json();

    assert.equal(response.status, 503);
    assert.equal(body.errors[0].code, 'GOOGLE_AUTH_NOT_CONFIGURED');
  });
});

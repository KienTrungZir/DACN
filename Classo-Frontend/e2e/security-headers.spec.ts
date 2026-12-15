import { expect, test } from '@playwright/test';

const API_BASE = process.env.E2E_API_URL || 'http://localhost:4100/api/v1';

test.describe('HTTP Security Headers & API Auth Guard E2E', () => {
  test('Frontend returns hardened security headers and omits X-Powered-By', async ({ request }) => {
    const res = await request.get('/login');
    expect(res.status()).toBe(200);
    const headers = res.headers();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['x-powered-by']).toBeUndefined();
  });

  test('Backend health endpoint responds ok and protected routes reject unauthenticated calls with 401', async ({
    request,
  }) => {
    const health = await request.get(`${API_BASE}/health`);
    expect(health.status()).toBe(200);
    const healthHeaders = health.headers();
    expect(healthHeaders['x-content-type-options']).toBe('nosniff');
    expect(healthHeaders['x-frame-options']).toBe('DENY');
    expect(healthHeaders['x-powered-by']).toBeUndefined();

    const unauth = await request.get(`${API_BASE}/students`);
    expect(unauth.status()).toBe(401);
  });
});

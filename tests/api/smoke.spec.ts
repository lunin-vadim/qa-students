import { test, expect } from '@playwright/test';

test.describe('Smoke: сервис жив', () => {
  test('ping отвечает 201', async ({ request }) => {
    const res = await request.get('/ping');
    expect(res.status()).toBe(201);
  });

  test('ответ содержит версию сборки в заголовке', async ({ request }) => {
    const res = await request.get('/version');
    expect(res.headers()['x-app-version']).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('список броней открывается', async ({ request }) => {
    const res = await request.get('/booking');
    expect(res.status()).toBe(200);
    expect(Array.isArray(await res.json())).toBe(true);
  });
});

import { test, expect } from '@playwright/test';
import { createBooking, getToken, validBooking } from '../helpers/data';

test.describe('Авторизация и права', () => {
  test('неверный пароль — токен не выдаётся', async ({ request }) => {
    const res = await request.post('/auth', { data: { username: 'admin', password: 'неверный' } });
    const body = await res.json();
    expect(body.token).toBeUndefined();
  });

  test('DELETE без токена → 401', async ({ request }) => {
    const id = await createBooking(request);
    const res = await request.delete(`/booking/${id}`);
    expect(res.status()).toBe(401);
  });

  test('admin может отменить любую бронь', async ({ request }) => {
    const id = await createBooking(request);
    const token = await getToken(request);
    const res = await request.delete(`/booking/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(201);
  });

  test('гость отменяет свою бронь', async ({ request }) => {
    const token = await getToken(request, 'guest', 'guest123');
    const id = await createBooking(request, validBooking({ firstname: 'Гость' }), token);
    const res = await request.delete(`/booking/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    expect(res.status()).toBe(201);
  });

  test('гость не может отменить чужую бронь → 403', async ({ request }) => {
    const adminToken = await getToken(request);
    const id = await createBooking(request, validBooking({ firstname: 'Чужая' }), adminToken);
    const guestToken = await getToken(request, 'guest', 'guest123');
    const res = await request.delete(`/booking/${id}`, { headers: { Authorization: `Bearer ${guestToken}` } });
    expect(res.status()).toBe(403);
    const still = await request.get(`/booking/${id}`);
    expect(still.status()).toBe(200);
  });
});

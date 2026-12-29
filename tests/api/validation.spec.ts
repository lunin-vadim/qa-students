import { test, expect } from '@playwright/test';
import { validBooking, day, today } from '../helpers/data';

// Классы эквивалентности и граничные значения из лекции 3.
test.describe('Валидация: количество ночей', () => {
  const cases: { nights: number; status: number }[] = [
    { nights: 0, status: 400 },
    { nights: 1, status: 200 },
    { nights: 7, status: 200 },
    { nights: 30, status: 200 },
    { nights: 31, status: 400 },
  ];
  for (const { nights, status } of cases) {
    test(`${nights} ноч. → ${status}`, async ({ request }) => {
      const res = await request.post('/booking', { data: validBooking({}, nights) });
      expect(res.status()).toBe(status);
    });
  }

  test('заезд сегодня → 200', async ({ request }) => {
    const res = await request.post('/booking', {
      data: validBooking({ bookingdates: { checkin: today(), checkout: today(2) } }),
    });
    expect(res.status()).toBe(200);
  });

  test('заезд вчера → 400', async ({ request }) => {
    const res = await request.post('/booking', {
      data: validBooking({ bookingdates: { checkin: today(-1), checkout: today(2) } }),
    });
    expect(res.status()).toBe(400);
  });

  test('выезд раньше заезда → 400', async ({ request }) => {
    const res = await request.post('/booking', {
      data: validBooking({ bookingdates: { checkin: day(10), checkout: day(7) } }),
    });
    expect(res.status()).toBe(400);
  });
});

test.describe('Валидация: имя и фамилия', () => {
  test('фамилия из 50 символов принимается', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ lastname: 'Я'.repeat(50) }) });
    expect(res.status()).toBe(200);
  });

  test('фамилия из 51 символа → 400', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ lastname: 'Я'.repeat(51) }) });
    expect(res.status()).toBe(400);
  });

  test('пустое имя → 400', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ firstname: '' }) });
    expect(res.status()).toBe(400);
  });

  test('цифры в имени → 400', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ firstname: 'Анна2' }) });
    expect(res.status()).toBe(400);
  });
});

// Негативные проверки API из лекции 6.
test.describe('Негативные проверки', () => {
  test('телефон с буквами → 400', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ phone: 'позвоните маме' }) });
    expect(res.status()).toBe(400);
  });

  test('цена текстом → 400, а не 500', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ totalprice: 'сто' }) });
    expect(res.status()).toBe(400);
  });

  test('отрицательная цена → 400', async ({ request }) => {
    const res = await request.post('/booking', { data: validBooking({ totalprice: -500 }) });
    expect(res.status()).toBe(400);
  });

  test('битый JSON → 400, а не 500', async ({ request }) => {
    const res = await request.post('/booking', {
      headers: { 'Content-Type': 'application/json' },
      data: '{"firstname": "Анна",',
    });
    expect(res.status()).toBe(400);
  });

  test('без обязательного поля bookingdates → 400 с понятным сообщением', async ({ request }) => {
    const { bookingdates, ...rest } = validBooking();
    const res = await request.post('/booking', { data: rest });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.errors.join(' ')).toContain('bookingdates');
  });
});

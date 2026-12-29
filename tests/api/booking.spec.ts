import { test, expect } from '@playwright/test';
import { validBooking, createBooking, getToken, day, uniqueName } from '../helpers/data';

test.describe('Бронь: создание и чтение', () => {
  // Тот же сценарий, что TC-014 из лекции 4, только без интерфейса
  test('TC-014 API: созданная бронь возвращается с теми же данными', async ({ request }) => {
    const booking = validBooking();
    const res = await request.post('/booking', { data: booking });
    expect(res.status()).toBe(200);
    const { bookingid } = await res.json();
    expect(bookingid).toBeGreaterThan(0);

    const got = await request.get(`/booking/${bookingid}`);
    expect(got.status()).toBe(200);
    expect(await got.json()).toMatchObject({
      firstname: booking.firstname,
      lastname: booking.lastname,
      phone: booking.phone,
      totalprice: booking.totalprice,
      bookingdates: booking.bookingdates,
    });
  });

  test('кириллица и буква ё в имени не портятся', async ({ request }) => {
    const id = await createBooking(request, validBooking({ firstname: 'Пётр', lastname: "Д'Артаньян-Ёлкин" }));
    const got = await (await request.get(`/booking/${id}`)).json();
    expect(got.firstname).toBe('Пётр');
    expect(got.lastname).toBe("Д'Артаньян-Ёлкин");
  });

  test('несуществующая бронь — 404', async ({ request }) => {
    const res = await request.get('/booking/999999');
    expect(res.status()).toBe(404);
  });

  test('фильтр по имени возвращает только подходящие брони', async ({ request }) => {
    const unique = uniqueName('Фильтр');
    const id = await createBooking(request, validBooking({ firstname: unique }));
    const list: { bookingid: number }[] = await (await request.get(`/booking?firstname=${encodeURIComponent(unique)}`)).json();
    expect(list.map((b) => b.bookingid)).toEqual([id]);
  });

  test('PATCH меняет только даты, остальное не трогает', async ({ request }) => {
    const token = await getToken(request);
    const booking = validBooking({ firstname: 'Патч' });
    const id = await createBooking(request, booking, token);
    const res = await request.patch(`/booking/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { bookingdates: { checkin: day(40), checkout: day(43) } },
    });
    expect(res.status()).toBe(200);
    const got = await res.json();
    expect(got.bookingdates).toEqual({ checkin: day(40), checkout: day(43) });
    expect(got.firstname).toBe('Патч');
    expect(got.phone).toBe(booking.phone);
  });
});

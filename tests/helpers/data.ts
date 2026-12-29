import { APIRequestContext, expect } from '@playwright/test';

export type Booking = {
  firstname: string;
  lastname: string;
  phone: string;
  email?: string;
  club?: boolean;
  totalprice: number | string;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds?: string;
};

const HOTEL_TZ = process.env.HOTEL_TZ || 'Europe/Minsk';

/** Сегодняшняя дата по времени отеля со сдвигом в днях, ГГГГ-ММ-ДД. */
export function today(shiftDays = 0): string {
  const d = new Date(Date.now() + shiftDays * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOTEL_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Дата в будущем: через месяц от сегодня плюс N дней. Так тесты не упираются в «сегодня». */
export function day(offset: number): string {
  return today(30 + offset);
}

/** Корректная бронь на `nights` ночей. Поля можно переопределить. */
export function validBooking(overrides: Partial<Booking> = {}, nights = 8): Booking {
  return {
    firstname: 'Анна',
    lastname: 'Ли',
    phone: '+375291234567',
    email: 'anna@example.com',
    club: false,
    totalprice: nights * 50,
    depositpaid: true,
    bookingdates: { checkin: day(9), checkout: day(9 + nights) },
    additionalneeds: 'Завтрак',
    ...overrides,
  };
}

/** Имя с случайным хвостом из букв: поиск по нему не зацепит чужие брони. */
export function uniqueName(base: string): string {
  const letters = 'абвгдежзиклмнопрстуфхцчшщэюя';
  let tail = '';
  for (let i = 0; i < 6; i++) tail += letters[Math.floor(Math.random() * letters.length)];
  return base + tail;
}

/** Пароль admin: на облачных стендах свой, его передают через ADMIN_PASSWORD. */
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'password123';

export async function getToken(request: APIRequestContext, username = 'admin', password = ADMIN_PASSWORD) {
  const res = await request.post('/auth', { data: { username, password } });
  const body = await res.json();
  expect(body.token, `не удалось получить токен для ${username}`).toBeTruthy();
  return body.token as string;
}

export async function createBooking(request: APIRequestContext, booking: Booking = validBooking(), token?: string) {
  const res = await request.post('/booking', {
    data: booking,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  expect(res.status(), 'бронь должна создаться').toBe(200);
  const body = await res.json();
  return body.bookingid as number;
}

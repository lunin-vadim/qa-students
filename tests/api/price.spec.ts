import { test, expect } from '@playwright/test';
import { day } from '../helpers/data';

// Таблица решений из лекции 3: клуб × длина проживания.
const table = [
  { club: false, nights: 6, discount: 0, total: 300 },
  { club: false, nights: 7, discount: 0, total: 350 },
  { club: true, nights: 6, discount: 5, total: 285 },
  { club: true, nights: 7, discount: 10, total: 315 },
  { club: true, nights: 8, discount: 10, total: 360 },
];

test.describe('Цена и скидка клуба', () => {
  for (const row of table) {
    test(`клуб: ${row.club ? 'да' : 'нет'}, ${row.nights} ноч. → скидка ${row.discount}%`, async ({ request }) => {
      const res = await request.get(`/price?checkin=${day(0)}&checkout=${day(row.nights)}&club=${row.club}`);
      expect(res.status()).toBe(200);
      const p = await res.json();
      expect(p.discount).toBe(row.discount);
      expect(p.total).toBe(row.total);
    });
  }
});

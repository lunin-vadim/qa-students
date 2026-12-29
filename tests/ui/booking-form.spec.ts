import { test, expect, Page } from '@playwright/test';
import { day, today } from '../helpers/data';

async function fillForm(page: Page, opts: { checkin?: string; checkout?: string; club?: boolean; phone?: string } = {}) {
  await page.getByTestId('firstname').fill('Анна');
  await page.getByTestId('lastname').fill('Ли');
  await page.getByTestId('phone').fill(opts.phone ?? '+375291234567');
  await page.getByTestId('email').fill('anna@example.com');
  if (opts.checkin) await page.getByTestId('checkin').fill(opts.checkin);
  if (opts.checkout) await page.getByTestId('checkout').fill(opts.checkout);
  if (opts.club) await page.getByTestId('club').check();
}

test.describe('Форма бронирования', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  // TC-014 из лекции 4: бронирование на 8 ночей без клуба
  test('TC-014: гость бронирует номер на 8 ночей', async ({ page }) => {
    await fillForm(page, { checkin: day(9), checkout: day(17) });
    await expect(page.getByTestId('price')).toHaveText('400 BYN');

    const response = page.waitForResponse((r) => r.url().endsWith('/booking') && r.request().method() === 'POST');
    await page.getByTestId('submit').click();
    expect((await response).status()).toBe(200);

    await expect(page.getByTestId('message')).toBeVisible();
    await expect(page.getByTestId('message')).toHaveText(/Бронь №\d+ создана/);
  });

  test('скидка клуба 10% видна в форме для 7 ночей', async ({ page }) => {
    await fillForm(page, { checkin: day(0), checkout: day(7), club: true });
    await expect(page.getByTestId('price')).toHaveText('315 BYN');
    await expect(page.getByTestId('price-details')).toContainText('скидка 10%');
  });

  test('без дат цена не показывается', async ({ page }) => {
    await expect(page.getByTestId('price')).toHaveText('—');
    await page.getByTestId('checkin').fill(day(3));
    await expect(page.getByTestId('price')).toHaveText('—');
  });

  test('заезд и выезд в один день: ошибка, бронь не создаётся', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => {
      if (r.url().endsWith('/booking') && r.method() === 'POST') posted = true;
    });
    await fillForm(page, { checkin: day(5), checkout: day(5) });
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('errors')).toBeVisible();
    await expect(page.getByTestId('message')).toBeHidden();
    expect(posted).toBe(false);
  });

  test('заезд в прошлом: ошибка, бронь не создаётся', async ({ page }) => {
    let posted = false;
    page.on('request', (r) => {
      if (r.url().endsWith('/booking') && r.method() === 'POST') posted = true;
    });
    await fillForm(page, { checkin: today(-3), checkout: today(2) });
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('errors')).toContainText('Заезд не раньше сегодняшнего дня');
    expect(posted).toBe(false);
  });

  test('телефон с буквами подсвечивается ошибкой', async ({ page }) => {
    await fillForm(page, { checkin: day(1), checkout: day(3), phone: 'позвоните' });
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('errors')).toContainText('Телефон');
  });

  test('после бронирования в консоли нет ошибок', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await fillForm(page, { checkin: day(20), checkout: day(22) });
    await page.getByTestId('submit').click();
    await expect(page.getByTestId('message')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('в подвале указана версия сборки', async ({ page }) => {
    await expect(page.getByTestId('version')).toHaveText(/^\d+\.\d+\.\d+$/);
  });
});

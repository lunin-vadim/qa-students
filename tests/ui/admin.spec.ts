import { test, expect } from '@playwright/test';
import { ADMIN_PASSWORD } from '../helpers/data';

test.describe('Страница для персонала', () => {
  test('admin входит и видит список броней', async ({ page }) => {
    await page.goto('/admin.html');
    await page.getByTestId('username').fill('admin');
    await page.getByTestId('password').fill(ADMIN_PASSWORD);
    await page.getByTestId('login').click();
    await expect(page.getByTestId('who')).toHaveText('admin');
    await expect(page.getByTestId('bookings').locator('tbody tr').first()).toBeVisible();
  });

  test('неверный пароль — понятная ошибка', async ({ page }) => {
    await page.goto('/admin.html');
    await page.getByTestId('username').fill('admin');
    await page.getByTestId('password').fill('qwerty');
    await page.getByTestId('login').click();
    await expect(page.getByTestId('login-error')).toBeVisible();
  });
});

import { defineConfig, devices } from '@playwright/test';

// Стенд выбирается переменной BASE_URL:
//   http://localhost:3000 — test, версия с багами (по умолчанию)
//   http://localhost:3001 — stage, версия после фиксов
const baseURL = process.env.BASE_URL || 'http://localhost:3000';

export default defineConfig({
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'ru-RU',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'api', testDir: './api' },
    { name: 'ui', testDir: './ui', use: { ...devices['Desktop Chrome'] } },
  ],
});

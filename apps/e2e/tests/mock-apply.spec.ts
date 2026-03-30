import { test, expect } from '@playwright/test';

test('mock apply form renders required fields', async ({ page, baseURL }) => {
  await page.goto(`${baseURL}/apply`, { waitUntil: 'domcontentloaded' });

  await expect(page.locator('form[action="/submit"]')).toBeVisible();
  await expect(page.locator('#fullName')).toBeVisible();
  await expect(page.locator('#email')).toBeVisible();
  await expect(page.locator('#resume')).toBeVisible();
  await expect(page.locator('#submitBtn')).toBeVisible();
});


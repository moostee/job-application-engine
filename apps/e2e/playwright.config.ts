import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  use: {
    baseURL: process.env.MOCK_SITE_BASE_URL ?? 'http://localhost:4000',
    headless: true,
  },
});


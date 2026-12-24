import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.web.ts',
  outputDir: '.expo/test-results',
  use: {
    baseURL: 'http://127.0.0.1:4179',
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command:
      'python3 -m http.server 4179 --bind 127.0.0.1 --directory example/.expo/web-export',
    url: 'http://127.0.0.1:4179',
  },
});

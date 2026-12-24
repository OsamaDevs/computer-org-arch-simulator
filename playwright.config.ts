import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 4, timeout: 30000, reporter: 'line',
  use: { baseURL: 'http://localhost:4173', trace: 'off', actionTimeout: 5000, launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  webServer: { command: 'npx vite preview --port 4173', url: 'http://localhost:4173', reuseExistingServer: true },
});

import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 200000,
  fullyParallel: true,
  workers: 3,
  use: { actionTimeout: 8000, baseURL: 'http://127.0.0.1:5173' },
  webServer: {
    command: 'pnpm dev --host 127.0.0.1',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
  },
})

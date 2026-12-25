import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/desktop',
  timeout: 180000,
  workers: 2,
  fullyParallel: true,
  expect: { timeout: 9000 },
  reporter: 'list',
  outputDir: 'test-results/desktop',
  use: { actionTimeout: 9000, trace: 'off', screenshot: 'off', video: 'off' },
})

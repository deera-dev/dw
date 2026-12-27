import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  preserveOutput: 'always',
  use: { baseURL, locale: 'id-ID', timezoneId: 'Asia/Jakarta' },
  projects: [
    {
      name: 'android-360',
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } },
    },
    {
      name: 'iphone-390',
      use: { ...devices['iPhone 14'], viewport: { width: 390, height: 664 } },
    },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --host 127.0.0.1 --port 4173 --strictPort',
    url: baseURL,
    env: {
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      VITE_PUSH_PUBLIC_KEY: 'sample',
    },
  },
})

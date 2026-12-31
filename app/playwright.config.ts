import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDevServer } from './devPort.ts'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const { port, canReuse } = getDevServer(repoRoot, process.env.GIMBO_DEV_PORT)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: `https://localhost:${port}`,
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry',
    // Since 9ef2e59 (browser-language detection) the app's default locale follows
    // navigator.languages; CI runners default to en-US, breaking every pt-BR assertion here.
    locale: 'pt-BR',
  },
  projects: [
    // Desktop — runs all specs
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },

    // Mobile Chrome (Pixel 5, 393 × 851 px, isMobile: true).
    // Uses the same Chromium install — no extra browser download needed.
    // Tests tagged @desktop-only are excluded: they assert on sections that are
    // intentionally hidden on mobile (Meus Cartões, Recent Transactions on dashboard).
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      grepInvert: /@desktop-only/,
    },
  ],
  webServer: {
    // `--strictPort`: sem ele o Vite pularia para a porta seguinte se esta estivesse ocupada, e os
    // testes esperariam (ou usariam) o servidor errado.
    command: `npm run dev -- --port ${port} --strictPort`,
    port,
    reuseExistingServer: canReuse && !process.env.CI,
  },
})

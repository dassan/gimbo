import type { Page } from '@playwright/test'
import { ANA_TODAY, buildAnaSouza } from '../../src/test/fixtures/anaSouza'

/**
 * Abre `path` com o cofre da Ana Souza e o relógio em `ANA_TODAY` (V2-07). Meio-dia de Brasília cai
 * no mesmo dia em qualquer fuso em que os testes rodem, inclusive o UTC do CI.
 */
export async function openAnaSouza(page: Page, path: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${ANA_TODAY}T12:00:00-03:00`))
  await page.goto('/onboarding')
  await page.waitForFunction(() => !!(window as Record<string, unknown>).__storage)
  await page.evaluate(
    (d) => (window as Record<string, unknown>).__storage.replaceAll(d),
    buildAnaSouza()
  )
  await page.goto(path)
}

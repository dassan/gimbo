/**
 * E2E da interface v2 (V2-02): a rota `/v2` convive com a v1 sobre o mesmo cofre.
 */

import { test, expect } from '@playwright/test'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'
import { buildAnaSouza } from '../src/test/fixtures/anaSouza'
import { openAnaSouza } from './helpers/anaSouza'

const manifest = JSON.parse(
  readFileSync(new URL('../src/v2/ui/iconFont.manifest.json', import.meta.url), 'utf-8')
) as { icons: string[] }
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataFile = JSON.parse(
  readFileSync(path.join(__dirname, 'fixtures/dataFile.json'), 'utf-8')
) as Record<string, unknown>

async function seedSqlite(page: import('@playwright/test').Page, data: Record<string, unknown>) {
  await page.goto('/onboarding')
  await page.waitForFunction(() => !!(window as Record<string, unknown>).__storage)
  await page.evaluate((d) => {
    return (window as Record<string, unknown>).__storage.replaceAll(d)
  }, data)
}

test('com cofre, /v2 abre a tela inicial da v2 centralizada e sem a navegação da v1', async ({
  page,
}) => {
  await seedSqlite(page, dataFile)
  await page.goto('/v2')

  const hello = page.getByRole('heading', { name: 'Hello v2!' })
  await expect(hello).toBeVisible()
  await expect(page).toHaveURL(/\/v2$/)

  // Centralizado nos dois eixos: o centro do texto coincide com o centro da janela.
  const box = await hello.boundingBox()
  const viewport = page.viewportSize()
  expect(box).not.toBeNull()
  expect(viewport).not.toBeNull()
  expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThan(2)
  expect(Math.abs(box!.y + box!.height / 2 - viewport!.height / 2)).toBeLessThan(2)

  // A v2 não monta o layout da v1 (Navbar).
  await expect(page.getByRole('navigation')).toHaveCount(0)
})

test('rota desconhecida dentro de /v2 volta para a tela inicial da v2', async ({ page }) => {
  await seedSqlite(page, dataFile)
  await page.goto('/v2/nao-existe')

  await expect(page).toHaveURL(/\/v2$/)
  await expect(page.getByRole('heading', { name: 'Hello v2!' })).toBeVisible()
})

test('sem cofre, /v2 leva ao onboarding como qualquer rota do app', async ({ page }) => {
  await page.goto('/v2')
  await expect(page).toHaveURL(/\/onboarding/)
})

test('o cofre fictício da Ana Souza é gravado inteiro e abre na v2 (V2-07)', async ({ page }) => {
  await openAnaSouza(page, '/v2')
  await expect(page.getByRole('heading', { name: 'Hello v2!' })).toBeVisible()

  const stored = await page.evaluate(async () => {
    const storage = (window as Record<string, unknown>).__storage
    return {
      user: (await storage.getUser()).name,
      transactions: (await storage.getTransactions()).length,
      today: new Date().toLocaleDateString('pt-BR'),
    }
  })
  expect(stored).toEqual({
    user: 'Ana Souza',
    transactions: buildAnaSouza().transactions.length,
    today: '10/12/2026',
  })
})

test('o tema e a fonte da v2 valem em /v2 e saem ao voltar para a v1 (V2-08)', async ({ page }) => {
  await openAnaSouza(page, '/v2')
  await expect(page.getByRole('heading', { name: 'Hello v2!' })).toBeVisible()

  const readTheme = () =>
    page.evaluate(async () => {
      await document.fonts.ready
      const body = getComputedStyle(document.body)
      return {
        ui: document.documentElement.dataset.ui ?? null,
        font: body.fontFamily.split(',')[0].replace(/"|'/g, ''),
        background: body.backgroundColor,
        figtreeLoaded: [...document.fonts].some(
          (face) => face.family.replace(/"|'/g, '') === 'Figtree' && face.status === 'loaded'
        ),
      }
    })

  await page.emulateMedia({ colorScheme: 'light' })
  await page.evaluate(() => document.documentElement.classList.remove('dark'))
  expect(await readTheme()).toEqual({
    ui: 'v2',
    font: 'Figtree',
    background: 'rgb(252, 252, 250)',
    figtreeLoaded: true,
  })

  await page.evaluate(() => document.documentElement.classList.add('dark'))
  expect((await readTheme()).background).toBe('rgb(18, 20, 18)')

  // Navegação no cliente, sem recarregar: é a desmontagem do V2Layout que tira o atributo.
  await page.evaluate(() => {
    document.documentElement.classList.remove('dark')
    window.history.pushState({}, '', '/dashboard')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page.getByRole('navigation').first()).toBeVisible()
  expect(await readTheme()).toMatchObject({
    ui: null,
    font: 'Inter',
    background: 'rgb(244, 245, 240)',
  })
})

test('cada ícone da lista vira um glifo na fonte hospedada (V2-09)', async ({ page }) => {
  await openAnaSouza(page, '/v2')
  await expect(page.getByRole('heading', { name: 'Hello v2!' })).toBeVisible()

  // Sem a largura fixa do `.v2-icon`: um nome fora da fonte aparece escrito, bem mais largo que 1em.
  const broken = await page.evaluate(
    async ({ names }) => {
      await document.fonts.load("24px 'Material Symbols Outlined'", names.join(''))
      return names.filter((name) => {
        const span = document.createElement('span')
        span.className = 'v2-icon'
        span.style.cssText = 'font-size:24px;width:auto;overflow:visible'
        span.textContent = name
        document.body.append(span)
        const width = span.getBoundingClientRect().width
        span.remove()
        return Math.abs(width - 24) > 1
      })
    },
    { names: [...manifest.icons] }
  )
  expect(broken).toEqual([])
})

test('a galeria de componentes cabe em 390 px sem rolar de lado (V2-10)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openAnaSouza(page, '/v2/dev/ui')
  await expect(page.getByRole('heading', { name: 'Componentes da v2' })).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  ).toBeLessThanOrEqual(0)

  // Dentro de um rótulo em maiúsculas o ícone continua glifo, e não o nome dele escrito.
  const transforms = await page
    .locator('.v2-icon')
    .evaluateAll((icons) => [...new Set(icons.map((icon) => getComputedStyle(icon).textTransform))])
  expect(transforms).toEqual(['none'])
})

test('diálogo: modal no computador, painel no celular, foco preso e toast por cima (V2-11)', async ({
  page,
}) => {
  await openAnaSouza(page, '/v2/dev/ui')
  const opener = page.getByRole('button', { name: 'Abrir formulário' })
  const dialog = page.getByRole('dialog', { name: 'Novo lançamento' })

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await opener.click()
    await expect(dialog.getByRole('textbox', { name: 'Valor' })).toBeFocused()
    // Espera a animação de entrada terminar antes de medir a posição.
    await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    const box = (await dialog.boundingBox())!
    if (width < 1024) expect(Math.round(box.y + box.height)).toBe(height)
    else expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(2)

    for (let step = 0; step < 14; step++) {
      await page.keyboard.press('Tab')
      // O foco fica no diálogo ou sai para o navegador; nunca para a página por trás.
      expect(await page.evaluate(() => !document.activeElement?.closest('#root'))).toBe(true)
    }

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  }

  await opener.click()
  await dialog.getByRole('button', { name: 'Registrar lançamento' }).click()
  const toast = page.getByRole('status').getByText('Lançamento registrado')
  await expect(toast).toBeVisible()

  // No celular, com o painel aberto, o toast não pode cobrir os botões do rodapé.
  await opener.click()
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  expect((await toast.boundingBox())!.y).toBeLessThan(100)
})

import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { render } from '@testing-library/react'
import { CATEGORY_ICON_NAMES } from '@/lib/categoryIconNames'
import { categoryIconName } from '@/v2/ui/categoryIcon'
import { Icon } from '@/v2/ui/Icon'
import { ICON_NAMES } from '@/v2/ui/iconNames'
import manifest from '@/v2/ui/iconFont.manifest.json'

describe('fonte de ícones', () => {
  it('tem os mesmos ícones da lista tipada (senão: npm run icons)', () => {
    expect(manifest.icons).toEqual([...ICON_NAMES].sort())
  })

  it('é o arquivo que o manifesto descreve', () => {
    const font = readFileSync('public/fonts/material-symbols-subset.woff2')
    expect(createHash('sha256').update(font).digest('hex')).toBe(manifest.sha256)
  })
})

describe('Icon', () => {
  it('é decorativo e só preenche quando pedido', () => {
    const { container, rerender } = render(<Icon name="home" />)
    const icon = container.firstChild as HTMLElement
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveClass('v2-icon', 'text-[18px]')
    expect(icon.style.fontVariationSettings).toBe('')

    rerender(<Icon name="home" filled size={24} />)
    expect(icon).toHaveClass('text-[24px]')
    expect(icon.style.fontVariationSettings).toContain('FILL')
  })
})

describe('categoryIconName', () => {
  it('traduz todos os ícones que a v1 oferece', () => {
    const translated = CATEGORY_ICON_NAMES.map(categoryIconName)
    expect(translated.filter((name) => name === 'sell')).toEqual(['sell']) // só o próprio `tag`
    expect(new Set(translated).size).toBe(CATEGORY_ICON_NAMES.length)
  })

  it('nome desconhecido vira sell', () => {
    expect(categoryIconName('banknote')).toBe('sell')
    expect(categoryIconName('constructor')).toBe('sell')
  })
})

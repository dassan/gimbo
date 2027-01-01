import { describe, it, expect } from 'vitest'
import { hiddenMoneyText, moneyParts, type MoneyKind, type MoneyTone } from '@/lib/money'

const plain = (text: string) => text.replace(/\u00a0/g, ' ')

const parts = (value: number, kind: MoneyKind) => {
  const { text, tone } = moneyParts(value, kind, 'BRL', 'pt-BR')
  return [plain(text), tone]
}

describe('moneyParts', () => {
  it.each<[MoneyKind, number, string, MoneyTone]>([
    ['income', 5400, '+ R$ 5.400,00', 'primary'],
    ['refund', 30, '+ R$ 30,00', 'on-surface'],
    ['expense', 84.9, '− R$ 84,90', 'on-surface'],
    ['expense', -84.9, '− R$ 84,90', 'on-surface'],
    ['expenseTotal', 2150, '− R$ 2.150,00', 'error'],
    ['transfer', 100, 'R$ 100,00', 'on-surface-variant'],
    ['balance', 4250, 'R$ 4.250,00', 'on-surface'],
    ['balance', -120, '− R$ 120,00', 'error'],
    ['commitment', 980, 'R$ 980,00', 'secondary'],
    ['debt', 2480, 'R$ 2.480,00', 'error'],
  ])('%s de %s', (kind, value, text, tone) => {
    expect(parts(value, kind)).toEqual([text, tone])
  })

  it.each<MoneyKind>(['income', 'expense', 'expenseTotal', 'balance', 'debt', 'commitment'])(
    'zero em %s não leva sinal nem cor, mesmo vindo de um arredondamento',
    (kind) => {
      expect(parts(0, kind)).toEqual(['R$ 0,00', 'on-surface'])
      expect(parts(-0.001, kind)).toEqual(['R$ 0,00', 'on-surface'])
    }
  )

  it('segue a moeda e o idioma', () => {
    expect(moneyParts(1234.5, 'expense', 'USD', 'en-US').text).toBe('− $1,234.50')
  })
})

describe('hiddenMoneyText', () => {
  it('mantém só o símbolo da moeda', () => {
    expect(hiddenMoneyText('BRL', 'pt-BR')).toBe('R$ ••••••')
    expect(hiddenMoneyText('USD', 'en-US')).toBe('$ ••••••')
  })
})

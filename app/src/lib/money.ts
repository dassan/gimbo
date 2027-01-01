import type { Currency } from '@/types'
import { formatCurrency } from '@/lib/utils'

/**
 * O que o valor significa na tela (design/v2/DESIGN.md §3.3). Define sinal e cor.
 * Em `income`, `refund`, `expense`, `expenseTotal` e `transfer` o sinal vem do tipo e o número
 * entra como magnitude; em `balance`, `commitment` e `debt` o sinal é o do próprio número.
 */
export type MoneyKind =
  | 'income' // receita, entrada, aporte
  | 'refund' // estorno de cartão: abate despesa, não é receita
  | 'expense' // despesa ou resgate em linha de lista ou tabela
  | 'expenseTotal' // total de despesas, saída agregada, desvio negativo
  | 'transfer'
  | 'balance'
  | 'commitment' // compromisso futuro, fatura aberta, parcela restante
  | 'debt'

export type MoneyTone = 'on-surface' | 'on-surface-variant' | 'primary' | 'secondary' | 'error'

/** Sinal de menos tipográfico, da mesma largura do `+`, para a coluna alinhar. */
export const MINUS = '\u2212'

export interface MoneyParts {
  text: string
  tone: MoneyTone
}

function sign(value: number, kind: MoneyKind): '+' | typeof MINUS | '' {
  if (kind === 'income' || kind === 'refund') return '+'
  if (kind === 'expense' || kind === 'expenseTotal') return MINUS
  if (kind === 'transfer') return ''
  return value < 0 ? MINUS : ''
}

function tone(value: number, kind: MoneyKind): MoneyTone {
  switch (kind) {
    case 'income':
      return 'primary'
    case 'expenseTotal':
    case 'debt':
      return 'error'
    case 'transfer':
      return 'on-surface-variant'
    case 'commitment':
      return 'secondary'
    case 'balance':
      return value < 0 ? 'error' : 'on-surface'
    default:
      return 'on-surface'
  }
}

export function moneyParts(
  value: number,
  kind: MoneyKind,
  currency: Currency,
  locale: string
): MoneyParts {
  const amount = formatCurrency(Math.abs(value), currency, locale)
  // Valor que arredonda para zero não leva sinal nem cor: "− R$ 0,00" em vermelho não diz nada.
  if (amount === formatCurrency(0, currency, locale)) return { text: amount, tone: 'on-surface' }

  const prefix = sign(value, kind)
  return { text: prefix ? `${prefix} ${amount}` : amount, tone: tone(value, kind) }
}

/** `R$ ••••••`: o símbolo da moeda continua, o valor e o sinal somem. */
export function hiddenMoneyText(currency: Currency, locale: string): string {
  const symbol =
    new Intl.NumberFormat(locale, { style: 'currency', currency })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency
  return `${symbol} ••••••`
}

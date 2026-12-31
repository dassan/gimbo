import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { validateDataFile, CURRENT_SCHEMA_VERSION } from '@/lib/storage/schema'
import {
  computeAccountBalances,
  getDashboardInvoiceState,
  getInvoicePaid,
  getInvoiceTotal,
  getOpenCreditBalance,
  parseDateLocal,
} from '@/lib/utils'
import { useDataStore } from '@/store/useDataStore'
import type { Account } from '@/types'
import { ANA_IDS, ANA_TODAY, buildAnaSouza } from './anaSouza'

describe('dados fictícios da v2 — Ana Souza (V2-07)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(parseDateLocal(ANA_TODAY))
  })
  afterEach(() => {
    useDataStore.setState({ data: null })
    vi.useRealTimers()
  })

  const data = buildAnaSouza()
  const account = (id: string): Account => data.accounts.find((a) => a.id === id)!
  const balances = (asOf?: Date) =>
    computeAccountBalances(
      data.transactions,
      new Map(data.accounts.map((a) => [a.id, a.balance])),
      { asOf }
    )

  it('é um cofre válido no schema atual, com ids únicos e referências existentes', () => {
    expect(data.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(validateDataFile(data)).toEqual(data)

    const ids = data.transactions.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)

    const accountIds = new Set(data.accounts.map((a) => a.id))
    const categoryIds = new Set(data.categories.map((c) => c.id))
    for (const t of data.transactions) {
      expect(accountIds).toContain(t.accountId)
      if (t.transferAccountId) expect(accountIds).toContain(t.transferAccountId)
      if (t.categoryId) expect(categoryIds).toContain(t.categoryId)
    }
  })

  it('já traz as séries sem data final completas: abrir o app não cria lançamentos', () => {
    useDataStore.setState({ data: buildAnaSouza() })
    useDataStore.getState().refreshRecurrenceHorizons()
    expect(useDataStore.getState().data!.transactions).toHaveLength(data.transactions.length)
  })

  it('tem saldo de hoje diferente do saldo sem corte por data', () => {
    const today = balances(parseDateLocal(ANA_TODAY))
    expect(today.get(ANA_IDS.checking)).toBeCloseTo(23977.2)
    expect(today.get(ANA_IDS.reserve)).toBeCloseTo(14400)
    // Seis transferências futuras de 800 e o seguro futuro marcado como pago.
    expect(balances().get(ANA_IDS.checking)).toBeCloseTo(23977.2 - 6 * 800 - 1200)
  })

  it('tem Saldo Geral de sete dígitos', () => {
    const today = balances(parseDateLocal(ANA_TODAY))
    const total = data.accounts
      .filter((a) => a.includeInBalance)
      .reduce((sum, a) => sum + today.get(a.id)!, 0)
    expect(total).toBeCloseTo(1138377.2)
  })

  it('tem fatura fechada e não paga, já com estorno, além da fatura atual', () => {
    const card = account(ANA_IDS.cardClosed)
    expect(getDashboardInvoiceState(data.transactions, card).state).toBe('closed')
    expect(getInvoiceTotal(data.transactions, card, { year: 2026, month: 12 })).toBeCloseTo(1060.25)
    expect(getInvoicePaid(data.transactions, card, { year: 2026, month: 12 })).toBe(0)
    expect(getOpenCreditBalance(data.transactions, card)).toBeCloseTo(626.2)
  })

  it('tem um cartão com a fatura anterior paga e parcelas futuras acima do limite', () => {
    const card = account(ANA_IDS.cardOverLimit)
    const november = { year: 2026, month: 11 }
    expect(getInvoiceTotal(data.transactions, card, november)).toBe(310)
    expect(getInvoicePaid(data.transactions, card, november)).toBe(310)
    expect(getOpenCreditBalance(data.transactions, card)).toBe(600)

    const future = data.transactions
      .filter((t) => t.accountId === card.id && t.date > ANA_TODAY)
      .reduce((sum, t) => sum + t.amount, 0)
    expect(future).toBe(4050)
    expect(card.creditMetadata!.limit - 600 - future).toBeLessThan(0)
  })
})

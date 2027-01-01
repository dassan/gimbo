import type {
  Account,
  AccountType,
  Budget,
  Category,
  Currency,
  Hypothesis,
  IncomeWindowMonths,
  RecurrenceFrequency,
  Transaction,
} from '@/types'
import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/**
 * Tokens de texto de `src/v2/theme.css`. O `tailwind-merge` não os conhece e os trataria como cor,
 * descartando a tipografia em `cn('text-label-lg text-primary')` (design/v2/DESIGN.md §12.3).
 */
export const V2_TEXT_TOKENS = [
  'display-lg',
  'display-lg-mobile',
  'headline-lg',
  'headline-md',
  'title-md',
  'body-md',
  'body-sm',
  'label-lg',
  'label-sm',
  'mono-md',
  'mono-sm',
]

const twMerge = extendTailwindMerge({ extend: { theme: { text: V2_TEXT_TOKENS } } })

/** Merge Tailwind classes safely. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// HE-14: account types that can carry reserveMetadata — liquid, stable cash accounts only.
// STOCKS/CRYPTO/FOREX are excluded (market volatility, not "ready" cash); ASSET is illiquid
// and already out of F-29's scope. See plan/domain/FINANCIAL_HEALTH.md §8 D6.
export const RESERVE_ELIGIBLE_TYPES: AccountType[] = ['RETAIL', 'SAVINGS']

/** Generate a UUID v4. */
export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Fallback for non-secure contexts (e.g. http:// on local network)
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return [...bytes]
    .map((b, i) =>
      [4, 6, 8, 10].includes(i)
        ? `-${b.toString(16).padStart(2, '0')}`
        : b.toString(16).padStart(2, '0')
    )
    .join('')
}

/** Return current ISO 8601 timestamp. */
export function now(): string {
  return new Date().toISOString()
}

/**
 * B-15: whether a transaction represents cash that has actually moved ("realized").
 * The `isPaid` toggle exists only for INCOME/EXPENSE; TRANSFER and CREDIT_PAYMENT
 * have no toggle and are always treated as realized (the cash movement is implicit).
 * Use this to keep realized balances/flows consistent — never gate TRANSFER on `isPaid`.
 */
export function isCashRealized(tx: Transaction): boolean {
  return tx.type === 'TRANSFER' || tx.type === 'CREDIT_PAYMENT' || tx.isPaid
}

// B-25: default locale/currency for formatCurrency, kept in sync with the workspace store via
// setCurrencyDefaults() (called from useWorkspaceStore). Not read directly from the store here —
// useWorkspaceStore → lib/storage/schema.ts → lib/utils.ts (uuid/now) already forms a chain, and
// importing the store back from this file would close it into a circular import.
let _defaultLocale = 'pt-BR'
let _defaultCurrency: Currency = 'BRL'

/** Keeps formatCurrency's defaults in sync with the active workspace locale/currency. */
export function setCurrencyDefaults(locale: string, currency: Currency): void {
  _defaultLocale = locale
  _defaultCurrency = currency
}

/** Format a number as currency. Defaults to the active workspace's locale/currency (B-25). */
export function formatCurrency(value: number, currency?: Currency, locale?: string): string {
  return new Intl.NumberFormat(locale ?? _defaultLocale, {
    style: 'currency',
    currency: currency ?? _defaultCurrency,
  }).format(value)
}

/**
 * M-46: order categories for selection UIs — root categories alphabetically, each
 * followed immediately by its children (also alphabetical). Assumes a single level
 * of nesting (root: parentId === null), consistent with the rest of the app.
 */
export function sortCategoriesHierarchical(categories: Category[]): Category[] {
  const collator = new Intl.Collator('pt-BR')
  const roots = categories
    .filter((c) => c.parentId === null)
    .sort((a, b) => collator.compare(a.name, b.name))
  const result: Category[] = []
  for (const root of roots) {
    result.push(root)
    const children = categories
      .filter((c) => c.parentId === root.id)
      .sort((a, b) => collator.compare(a.name, b.name))
    result.push(...children)
  }
  return result
}

/**
 * M-42: filter out archived accounts from selection UIs, except an account whose id matches
 * `keepId` (e.g. the account already selected on a transaction being edited, or the active
 * filter) — archiving only hides accounts from *new* selections, never breaks an existing one.
 */
export function filterArchivedAccounts<T extends { id: string; archived?: boolean }>(
  accounts: T[],
  keepId?: string
): T[] {
  return accounts.filter((a) => !a.archived || a.id === keepId)
}

/**
 * Parse a "YYYY-MM-DD" date string as local midnight.
 * Using new Date(str) with a date-only string creates a UTC midnight Date,
 * which causes getMonth()/getFullYear() to return wrong values in UTC- timezones.
 */
export function parseDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Returns today's date as "YYYY-MM-DD" in local time (avoids UTC offset from toISOString). */
export function todayStr(): string {
  return formatDateLocal(new Date())
}

/** Inverse of parseDateLocal: formats a local Date as "YYYY-MM-DD". */
export function formatDateLocal(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// ─── Recurrence date arithmetic (M-35 / B-22) ─────────────────────────────────
// Shared by the store (materializing real occurrences) and the projection layer
// (computing virtual ones) — both need the exact same date-advancing rules.

/**
 * Advances a "YYYY-MM-DD" date string by the given number of months using local
 * date arithmetic (no UTC conversions). If the target month has fewer days than
 * the original day, the day is clamped to the last day of that month.
 */
export function advanceMonths(dateStr: string, months: number): string {
  if (months === 0) return dateStr.slice(0, 10)
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  let newMonth = m + months
  let newYear = y
  while (newMonth > 12) {
    newMonth -= 12
    newYear += 1
  }
  const lastDay = new Date(newYear, newMonth, 0).getDate()
  const clampedDay = Math.min(d, lastDay)
  return `${newYear}-${String(newMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`
}

/** Advances a "YYYY-MM-DD" date string by the given number of days (local arithmetic). */
export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  const dt = new Date(y, m - 1, d + days)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

/** Advances a date by `n` recurrence periods according to the frequency. */
export function advanceByFrequency(
  dateStr: string,
  frequency: RecurrenceFrequency,
  n: number
): string {
  if (n === 0) return dateStr.slice(0, 10)
  if (frequency === 'weekly') return addDays(dateStr, 7 * n)
  if (frequency === 'biweekly') return addDays(dateStr, 14 * n)
  return advanceMonths(dateStr.slice(0, 10), n) // monthly
}

// ─── Projection layer (M-62) ───────────────────────────────────────────────────
// Long-range forecasting (e.g. Reports' cash-flow chart) needs to see recurring
// series beyond whatever is currently materialized as real Transaction rows
// (the rolling window from B-22/refreshRecurrenceHorizons). This computes those
// future occurrences purely in memory — never persisted, never validated by the
// DataFile schema, never touches the store. Capped at PROJECTION_HORIZON_YEARS so
// long-range views have a fixed, predictable ceiling regardless of selected period.
export const PROJECTION_HORIZON_YEARS = 10

export type ProjectedTransaction = Transaction & { isProjected: true }

/**
 * Computes virtual future occurrences of every open-ended recurring series
 * (no `recurrence.endDate`) beyond its last materialized occurrence, up to
 * `horizonEnd` ("YYYY-MM-DD"). Series with an explicit `endDate` are skipped —
 * they were already fully generated up to that date at creation/top-up time.
 * Pure function: never mutates `transactions`, never persists anything.
 */
export function projectRecurringOccurrences(
  transactions: Transaction[],
  horizonEnd: string
): ProjectedTransaction[] {
  const byParent = new Map<string, Transaction[]>()
  for (const tx of transactions) {
    if (!tx.recurrence) continue
    const arr = byParent.get(tx.recurrence.parentId)
    if (arr) arr.push(tx)
    else byParent.set(tx.recurrence.parentId, [tx])
  }

  const MAX_OCCURRENCES_PER_SERIES = 1000 // safety cap (≈19 years of weekly)
  const projected: ProjectedTransaction[] = []
  for (const occurrences of byParent.values()) {
    const { frequency, parentId, endDate } = occurrences[0].recurrence!
    if (endDate) continue // bounded series — nothing beyond what's already materialized

    let maxDate = occurrences[0].date.slice(0, 10)
    let template = occurrences[0]
    for (const occ of occurrences) {
      const d = occ.date.slice(0, 10)
      if (d > maxDate) {
        maxDate = d
        template = occ
      }
    }
    if (maxDate >= horizonEnd) continue

    for (let i = 1; i <= MAX_OCCURRENCES_PER_SERIES; i++) {
      const occDate = advanceByFrequency(maxDate, frequency, i)
      if (occDate > horizonEnd) break
      projected.push({
        ...template,
        id: uuid(),
        date: occDate,
        isPaid: false,
        recurrence: { frequency, parentId },
        isProjected: true,
      })
    }
  }
  return projected
}

/**
 * Sums the monthly-equivalent value of every active recurring EXPENSE series
 * (M-63) — subscriptions/bills lançados via `tx.recurrence`, distinto de dívida
 * (`tx.installment`/`LoanMetadata`, cobertos por getTotalCommittedDebt/getMonthlyCommitment).
 * A series is active when it has no `recurrence.endDate`, or when `endDate >= referenceDate`.
 * Non-monthly frequencies are normalized to a monthly-equivalent (weekly ×52/12,
 * biweekly ×26/12) so series of different cadences are comparable. TRANSFER/CREDIT_PAYMENT/
 * INCOME are excluded — this is about recurring cash outflow, not debt or transfers.
 */
export function getRecurringCommitment(transactions: Transaction[], referenceDate: string): number {
  const byParent = new Map<string, Transaction[]>()
  for (const tx of transactions) {
    if (!tx.recurrence || tx.type !== 'EXPENSE') continue
    const arr = byParent.get(tx.recurrence.parentId)
    if (arr) arr.push(tx)
    else byParent.set(tx.recurrence.parentId, [tx])
  }

  let total = 0
  for (const occurrences of byParent.values()) {
    const { frequency, endDate } = occurrences[0].recurrence!
    if (endDate && endDate < referenceDate) continue // series already ended

    let maxDate = occurrences[0].date.slice(0, 10)
    let template = occurrences[0]
    for (const occ of occurrences) {
      const d = occ.date.slice(0, 10)
      if (d > maxDate) {
        maxDate = d
        template = occ
      }
    }

    const multiplier = frequency === 'weekly' ? 52 / 12 : frequency === 'biweekly' ? 26 / 12 : 1
    total += template.amount * multiplier
  }
  return total
}

// ─── Simulações (M-101) ─────────────────────────────────────────────────────────
//
// Hypothesis nunca é uma Transaction/Account real (decisão de arquitetura, ver types/index.ts) —
// este motor só lê o histórico real pra saber "o que já está projetado" e nunca escreve nada nele.
// Janela fixa de 12 meses a partir de hoje (decisão de produto, não um seletor de período como
// Analytics).

export const SIMULATION_HORIZON_MONTHS = 12

/** Os N meses ("YYYY-MM") da janela de simulação, a partir do mês de `referenceDate`. */
export function getSimulationMonths(referenceDate: string): string[] {
  const startMonth = `${referenceDate.slice(0, 7)}-01`
  return Array.from({ length: SIMULATION_HORIZON_MONTHS }, (_, i) =>
    advanceMonths(startMonth, i).slice(0, 7)
  )
}

export interface MonthlyFlow {
  month: string // "YYYY-MM"
  income: number
  expense: number
  net: number
}

/**
 * Baseline mensal (receita/despesa/saldo do mês) para a janela de simulação — funde
 * `transactions` reais com `projectRecurringOccurrences` (M-62), do mesmo jeito que o Fluxo de
 * Caixa de Relatórios já faz. Deliberadamente **não reaproveita** a lógica de `CashFlowView` —
 * aquela carrega bucket semanal e replay de saldo de abertura por conta, tudo irrelevante aqui;
 * duplicar a fração pequena que interessa (soma mensal) é mais seguro do que abrir a lógica
 * estável do Fluxo de Caixa para um novo consumidor. **Bucketiza por
 * `getEffectiveCashFlowDate(tx, accounts)`, não por `tx.date` bruto (B-39)** — mesma regra CC-16
 * do Fluxo de Caixa: uma compra de cartão conta no mês de vencimento da fatura, não no mês da
 * compra. Sem isso, uma compra feita antes do início da janela mas com fatura vencendo dentro
 * dela desaparecia por completo (nem contava no mês antigo — fora de `months` — nem no novo).
 */
export function getMonthlyNetFlow(
  transactions: Transaction[],
  months: string[],
  accounts: Account[]
): MonthlyFlow[] {
  if (months.length === 0) return []
  const horizonEnd = addDays(advanceMonths(`${months[months.length - 1]}-01`, 1), -1)
  const merged = [...transactions, ...projectRecurringOccurrences(transactions, horizonEnd)]

  const byMonth = new Map(months.map((m) => [m, { income: 0, expense: 0 }]))
  for (const tx of merged) {
    if (tx.type !== 'INCOME' && tx.type !== 'EXPENSE') continue
    const bucket = byMonth.get(getEffectiveCashFlowDate(tx, accounts).slice(0, 7))
    if (!bucket) continue
    if (tx.type === 'INCOME') bucket.income += tx.amount
    else bucket.expense += tx.amount
  }

  return months.map((month) => {
    const { income, expense } = byMonth.get(month)!
    return { month, income, expense, net: income - expense }
  })
}

/**
 * Total mensal já projetado (real + `projectRecurringOccurrences`) para uma categoria, na janela
 * de simulação — a base do delta de um item `CATEGORY_TARGET` (nunca um valor fixo replicado: o
 * já-projetado muda quando uma série real na mesma categoria termina dentro da janela). Inclui as
 * subcategorias de `categoryId` quando `categories` é informado.
 */
export function getCategoryMonthlyTotals(
  transactions: Transaction[],
  categoryId: string,
  months: string[],
  categories: Category[] = []
): Map<string, number> {
  const totals = new Map(months.map((m) => [m, 0]))
  if (months.length === 0) return totals
  const horizonEnd = addDays(advanceMonths(`${months[months.length - 1]}-01`, 1), -1)
  const merged = [...transactions, ...projectRecurringOccurrences(transactions, horizonEnd)]
  // Categoria-pai agrega as subcategorias (só um nível de aninhamento) — o gasto de "Alimentação"
  // mora em "Mercado", "Restaurantes" etc., nunca na própria raiz.
  const ids = new Set([categoryId])
  for (const c of categories) if (c.parentId === categoryId) ids.add(c.id)

  for (const tx of merged) {
    if (!ids.has(tx.categoryId)) continue
    if (tx.type !== 'INCOME' && tx.type !== 'EXPENSE') continue
    const month = tx.date.slice(0, 7)
    const current = totals.get(month)
    if (current !== undefined) totals.set(month, current + tx.amount)
  }
  return totals
}

export interface HypothesisMonthlyFlow {
  income: number
  expense: number
}

/**
 * Como `getHypothesisMonthlyImpact`, mas separado em entrada/saída em vez de só o líquido — a
 * base das barras de Entradas x Saídas da tela de Simulações (o líquido por si só não diz se um
 * mês ficou mais pesado em despesa ou mais forte em receita). Mesma regra de geração por `kind`;
 * `CATEGORY_TARGET` resolve por delta contra `getCategoryMonthlyTotals` (ver comentário ali) em
 * vez de substituir o mês — o delta nunca é negativo: com o baseline já acima do alvo, o item
 * não contribui naquele mês (vale o real maior).
 */
export function getHypothesisMonthlyFlow(
  hypothesis: Hypothesis,
  months: string[],
  transactions: Transaction[],
  categories: Category[] = []
): Map<string, HypothesisMonthlyFlow> {
  const flow = new Map(months.map((m) => [m, { income: 0, expense: 0 }]))
  if (months.length === 0) return flow
  const monthSet = new Set(months)
  const lastMonth = months[months.length - 1]

  const add = (month: string, type: 'INCOME' | 'EXPENSE', amount: number) => {
    const bucket = flow.get(month)
    if (!bucket) return
    if (type === 'EXPENSE') bucket.expense += amount
    else bucket.income += amount
  }

  // Lazy + cacheado por categoria: só computa quando a hipótese de fato tem um item
  // CATEGORY_TARGET pra ela, e uma vez só mesmo com vários itens na mesma categoria.
  const categoryTotalsCache = new Map<string, Map<string, number>>()
  const categoryTotal = (categoryId: string, month: string): number => {
    let totals = categoryTotalsCache.get(categoryId)
    if (!totals) {
      totals = getCategoryMonthlyTotals(transactions, categoryId, months, categories)
      categoryTotalsCache.set(categoryId, totals)
    }
    return totals.get(month) ?? 0
  }

  const MAX_ITERATIONS = 60 // generoso pra 12 meses mesmo em frequência semanal (~52 ocorrências)

  for (const item of hypothesis.items) {
    if (item.kind === 'ONE_TIME') {
      add(item.startDate.slice(0, 7), item.type, item.amount)
    } else if (item.kind === 'INSTALLMENT') {
      const count = item.installmentCount ?? 0
      for (let i = 0; i < count; i++) {
        add(advanceByFrequency(item.startDate, 'monthly', i).slice(0, 7), item.type, item.amount)
      }
    } else if (item.kind === 'RECURRING') {
      const frequency = item.frequency ?? 'monthly'
      for (let i = 0; i < MAX_ITERATIONS; i++) {
        const date = advanceByFrequency(item.startDate, frequency, i)
        if (date.slice(0, 7) > lastMonth) break
        if (item.endDate && date > item.endDate) break
        add(date.slice(0, 7), item.type, item.amount)
      }
    } else if (item.kind === 'CATEGORY_TARGET' && item.categoryId) {
      const startMonth = item.startDate.slice(0, 7)
      const endMonth = item.endDate?.slice(0, 7)
      for (const month of months) {
        if (!monthSet.has(month) || month < startMonth) continue
        if (endMonth && month > endMonth) continue
        // Piso em 0: se o já-projetado/real do mês passa do alvo, a hipótese é ignorada naquele mês
        // (nunca reduz o lado correspondente).
        add(month, item.type, Math.max(0, item.amount - categoryTotal(item.categoryId, month)))
      }
    }
  }

  return flow
}

/**
 * Impacto mensal líquido de uma hipótese — deriva de `getHypothesisMonthlyFlow` (income −
 * expense); mantido como função própria porque comparar só o líquido (sem separar por lado) é o
 * suficiente para quem só quer o efeito no saldo acumulado.
 */
export function getHypothesisMonthlyImpact(
  hypothesis: Hypothesis,
  months: string[],
  transactions: Transaction[],
  categories: Category[] = []
): Map<string, number> {
  const flow = getHypothesisMonthlyFlow(hypothesis, months, transactions, categories)
  const impact = new Map<string, number>()
  for (const [month, { income, expense }] of flow) impact.set(month, income - expense)
  return impact
}

export interface SimulationMonthPoint {
  month: string // "YYYY-MM"
  baselineBalance: number
  adjustedBalance: number
  baselineIncome: number
  baselineExpense: number
  adjustedIncome: number
  adjustedExpense: number
}

/**
 * Saldo acumulado e barras de entrada/saída mês a mês na janela de simulação — baseline (real +
 * projetado) vs. baseline + Σ impacto de toda hipótese `enabled`. Nunca uma linha/barra por
 * hipótese (decisão de produto — o gráfico compara só duas séries, não N). `adjustedIncome`/
 * `adjustedExpense` nunca ficam negativos (piso em 0, só para exibição da barra); `adjustedBalance`
 * usa o delta líquido sem esse piso, então continua batendo com a soma exata dos impactos mesmo
 * no caso extremo (raro) de um `CATEGORY_TARGET` reduzir um lado a menos que zero.
 */
export function getSimulationProjection(
  transactions: Transaction[],
  accounts: Account[],
  hypotheses: Hypothesis[],
  referenceDate: string = todayStr(),
  categories: Category[] = []
): SimulationMonthPoint[] {
  const months = getSimulationMonths(referenceDate)
  const flow = getMonthlyNetFlow(transactions, months, accounts)

  // Mesmo cálculo do saldo total do Dashboard: exclui CREDIT (cujo número é limite disponível,
  // nunca saldo).
  const seeds = new Map(
    accounts.filter((a) => a.type !== 'CREDIT').map((a) => [a.id, a.balance] as const)
  )
  // B-40: para no fim do mês anterior ao primeiro mês da janela — senão os dias já realizados do
  // mês corrente (dia 1 até hoje) entram duas vezes: uma aqui, outra dentro de `flow[0].net`
  // (que soma o mês inteiro, sem filtro de data).
  const startingBalanceCutoff = parseDateLocal(addDays(`${months[0]}-01`, -1))
  const startingBalance = sumBalances(
    computeAccountBalances(transactions, seeds, { asOf: startingBalanceCutoff })
  )

  const flows = hypotheses
    .filter((h) => h.enabled)
    .map((h) => getHypothesisMonthlyFlow(h, months, transactions, categories))

  let baselineBalance = startingBalance
  let adjustedBalance = startingBalance
  return months.map((month, i) => {
    baselineBalance += flow[i].net

    let incomeDelta = 0
    let expenseDelta = 0
    for (const f of flows) {
      const bucket = f.get(month)
      if (!bucket) continue
      incomeDelta += bucket.income
      expenseDelta += bucket.expense
    }
    adjustedBalance += flow[i].net + incomeDelta - expenseDelta

    return {
      month,
      baselineBalance,
      adjustedBalance,
      baselineIncome: flow[i].income,
      baselineExpense: flow[i].expense,
      adjustedIncome: Math.max(0, flow[i].income + incomeDelta),
      adjustedExpense: Math.max(0, flow[i].expense + expenseDelta),
    }
  })
}

// ─── Credit Card — Invoice Engine ─────────────────────────────────────────────

/**
 * Computes the *default* invoice period (year/month) for a transaction from its
 * date — the fallback used when no explicit association is stored. Prefer
 * getTxInvoicePeriod, which honours a per-transaction override first (B-18).
 *
 * Rule: a purchase on or after `closingDay` falls into the *next* month's
 * invoice; before the closing day it belongs to the current month's invoice.
 * The closing day itself opens the new cycle (matches real card statements and
 * the Organizze export: a charge dated on the closing day appears on the
 * following invoice).
 *
 * Edge case: a purchase in December on/after the closing day rolls into January
 * of the following year.
 *
 * Note: this date rule is only a heuristic. Real closing dates drift (weekends,
 * holidays, bank processing) so the same calendar day can land on either
 * invoice; the authoritative association lives in Transaction.referenceMonth.
 */
export function getInvoicePeriod(
  txDate: string,
  closingDay: number
): { year: number; month: number } {
  const d = parseDateLocal(txDate)
  const day = d.getDate()
  const year = d.getFullYear()
  const month = d.getMonth() + 1 // 1-based

  if (day >= closingDay) {
    // Roll forward one month
    if (month === 12) {
      return { year: year + 1, month: 1 }
    }
    return { year, month: month + 1 }
  }

  return { year, month }
}

/**
 * Returns the due date string ("YYYY-MM-DD") for a given invoice period.
 *
 * The bill closes on `closingDay` of the period month; the due date follows.
 * When `dueDay > closingDay` the due date lands in the SAME month as the closing
 * (e.g. Amazon: closes on the 1st, due on the 7th); otherwise it falls in the
 * *following* month (e.g. Nubank: closes on the 30th, due on the 7th). If `dueDay`
 * exceeds the days in the due month, the last day is used (avoids February edges).
 */
export function getInvoiceDueDate(
  invoicePeriod: { year: number; month: number },
  dueDay: number,
  closingDay: number
): string {
  let dueYear = invoicePeriod.year
  let dueMonth = invoicePeriod.month // 1-based; same month when dueDay > closingDay
  if (dueDay <= closingDay) {
    dueMonth += 1
    if (dueMonth > 12) {
      dueMonth = 1
      dueYear += 1
    }
  }

  // Last day of the due month (day 0 of the following 0-based month)
  const lastDay = new Date(dueYear, dueMonth, 0).getDate()
  const clampedDay = Math.min(dueDay, lastDay)

  const mm = String(dueMonth).padStart(2, '0')
  const dd = String(clampedDay).padStart(2, '0')
  return `${dueYear}-${mm}-${dd}`
}

/**
 * True when a transaction is a card credit/refund (estorno): an INCOME posted on a
 * CREDIT account. Such entries are never real cash income — they reduce card spending
 * and the invoice of their period. Use this to keep income/expense headlines honest.
 */
export function isCardCredit(tx: Transaction, accounts: Account[]): boolean {
  if (tx.type !== 'INCOME') return false
  const acc = accounts.find((a) => a.id === tx.accountId)
  return acc?.type === 'CREDIT'
}

/** Invoice period as a "YYYY-MM" key (matches Transaction.referenceMonth for CREDIT_PAYMENT). */
export function invoicePeriodKey(period: { year: number; month: number }): string {
  return `${period.year}-${String(period.month).padStart(2, '0')}`
}

/** Rounding tolerance for currency comparisons (half a cent). */
const INVOICE_EPSILON = 0.005

export type InvoiceStatus = 'open' | 'partial' | 'paid'

/**
 * The invoice period a CREDIT-account transaction is associated to (B-18).
 *
 * Authoritative source is the stored association `referenceMonth` ("YYYY-MM"),
 * set by sync from the card issuer (Organizze invoice) or by the user moving a
 * charge between invoices — real closing dates are fuzzy, so no date rule is
 * universally correct. When absent (Gimbo-native entries), fall back to the
 * computed default `getInvoicePeriod(tx.date, closingDay)`.
 *
 * Use this — not getInvoicePeriod directly — whenever assigning an existing
 * transaction to an invoice. getInvoicePeriod stays for "today → current
 * period" lookups, where there is no transaction to override.
 */
export function getTxInvoicePeriod(
  tx: Transaction,
  account: Account
): { year: number; month: number } {
  if (tx.referenceMonth) {
    const [year, month] = tx.referenceMonth.split('-').map(Number)
    if (year && month >= 1 && month <= 12) return { year, month }
  }
  return getInvoicePeriod(tx.date, account.creditMetadata?.closingDay ?? 1)
}

/**
 * Net statement total for a card's invoice period: charges (EXPENSE) minus
 * credits/refunds (INCOME on the same CREDIT account, e.g. estornos). This mirrors
 * the closed amount printed on the bank statement. Returns 0 without creditMetadata.
 */
export function getInvoiceTotal(
  transactions: Transaction[],
  account: Account,
  period: { year: number; month: number }
): number {
  if (!account.creditMetadata) return 0
  let total = 0
  for (const tx of transactions) {
    if (tx.accountId !== account.id) continue
    if (tx.type !== 'EXPENSE' && tx.type !== 'INCOME') continue
    const p = getTxInvoicePeriod(tx, account)
    if (p.year !== period.year || p.month !== period.month) continue
    total += tx.type === 'EXPENSE' ? tx.amount : -tx.amount
  }
  return total
}

/**
 * Sum of payments (CREDIT_PAYMENT) that explicitly reference the given invoice
 * period of the card (Option 2: payment ↔ period binding via referenceMonth).
 */
export function getInvoicePaid(
  transactions: Transaction[],
  account: Account,
  period: { year: number; month: number }
): number {
  const key = invoicePeriodKey(period)
  return transactions
    .filter(
      (tx) =>
        tx.type === 'CREDIT_PAYMENT' && tx.accountId === account.id && tx.referenceMonth === key
    )
    .reduce((sum, tx) => sum + tx.amount, 0)
}

/** Settlement status of an invoice given its net total and the amount already paid. */
export function getInvoiceStatus(total: number, paid: number): InvoiceStatus {
  if (total <= INVOICE_EPSILON && paid <= INVOICE_EPSILON) return 'open'
  if (total - paid <= INVOICE_EPSILON) return 'paid'
  if (paid > INVOICE_EPSILON) return 'partial'
  return 'open'
}

/**
 * Net statement total of the *current* invoice period (charges − credits).
 * Returns 0 without creditMetadata. Used for the "current invoice" figure.
 */
export function getCurrentInvoiceBalance(transactions: Transaction[], account: Account): number {
  if (!account.creditMetadata) return 0
  const currentPeriod = getInvoicePeriod(todayStr(), account.creditMetadata.closingDay)
  return getInvoiceTotal(transactions, account, currentPeriod)
}

/**
 * Open balance owed on a CREDIT account = the *current* invoice still unpaid:
 * current-period charges − credits − payments that reference the current period.
 * Basis for the available limit (limit − open balance) and net-worth liability.
 * Returns 0 without creditMetadata.
 *
 * Scoped to the current invoice on purpose. Past invoices are treated as settled
 * (robust against long histories where captured charges/payments don't reconcile),
 * and *future* periods are excluded (a snapshot synced with a far-future horizon
 * carries months of scheduled/recurring entries that are not committed debt). This
 * keeps the figure within the real credit limit and matching the card statement.
 * Trade-off: future installments of past purchases are not reflected here.
 */
export function getOpenCreditBalance(transactions: Transaction[], account: Account): number {
  if (!account.creditMetadata) return 0
  const currentPeriod = getInvoicePeriod(todayStr(), account.creditMetadata.closingDay)
  return (
    getInvoiceTotal(transactions, account, currentPeriod) -
    getInvoicePaid(transactions, account, currentPeriod)
  )
}

export type DashboardInvoiceState = 'open' | 'closed'

/**
 * Invoice state for the Dashboard's "Meus Cartões" list. Each card has its own closing
 * day, so "this month's invoice" can already be closed for one card while still open for
 * another — a plain month reference doesn't disambiguate what the displayed amount means.
 *
 * getCurrentInvoiceBalance/getOpenCreditBalance always look at the period currently
 * accruing new charges (getInvoicePeriod's roll-forward past the closing day), which is
 * right for the limit/liability figures but wrong for this display: the instant the
 * closing day passes, they'd jump straight to the barely-started next invoice, hiding the
 * just-closed one while it's still unpaid. This instead keeps showing the closed invoice —
 * frozen at its closed total, ignoring partial payments — for as long as it stays unpaid.
 *
 * 'open': no unpaid invoice has closed yet — either still accruing (before the closing
 * day) or the previous invoice was already paid. Amount is the accruing invoice's running
 * total (0 right after a payment settles the previous one, until new charges land).
 * 'closed': the previous invoice reached its closing day and hasn't been fully paid.
 * Amount is frozen at that invoice's total.
 *
 * Returns { state: 'open', amount: 0 } without creditMetadata.
 */
export function getDashboardInvoiceState(
  transactions: Transaction[],
  account: Account
): { state: DashboardInvoiceState; amount: number } {
  if (!account.creditMetadata) return { state: 'open', amount: 0 }
  const openPeriod = getInvoicePeriod(todayStr(), account.creditMetadata.closingDay)
  let prevMonth = openPeriod.month - 1
  let prevYear = openPeriod.year
  if (prevMonth < 1) {
    prevMonth = 12
    prevYear -= 1
  }
  const prevPeriod = { year: prevYear, month: prevMonth }
  const prevTotal = getInvoiceTotal(transactions, account, prevPeriod)
  const prevPaid = getInvoicePaid(transactions, account, prevPeriod)
  if (prevTotal > INVOICE_EPSILON && getInvoiceStatus(prevTotal, prevPaid) !== 'paid') {
    return { state: 'closed', amount: prevTotal }
  }
  return { state: 'open', amount: getInvoiceTotal(transactions, account, openPeriod) }
}

/**
 * Total liability of a LOAN account for net-worth purposes = outstandingBalance,
 * the user-maintained figure (no transaction replay — HE-06).
 */
export function getLoanLiability(account: Account): number {
  return account.loanMetadata?.outstandingBalance ?? 0
}

// ─── Financial Health — Debt Engine (HE-08) ──────────────────────────────────
//
// This engine answers "how much have I committed in total", the F-29 insight that an
// installment purchase is real debt, not just this month's parcela. Each installment
// occurrence is already a materialized Transaction (one per month, see useDataStore's
// CC-24/CC-25 expansion) — open ones are those dated today or later; past occurrences
// are treated as settled. M-86: /net-worth's "Total Comprometido" for CREDIT accounts
// reuses this same engine (getDebtBreakdown) — getOpenCreditBalance (current-invoice
// scope) remains the basis only for "Fatura atual" and the available-limit math.

interface OpenInstallmentGroup {
  description: string // purchase description, with the "(X/N)" suffix stripped (HE-10)
  currentIndex: number // 1-based installment index of the next-due occurrence (HE-10)
  total: number // total installments in the group, e.g. 10 for a 10x purchase (HE-10)
  monthly: number // amount of the next-due occurrence (approximates the group's fixed parcela)
  remainingTotal: number // sum of all still-open occurrences in the group
  remainingCount: number // number of still-open occurrences (≈ remaining months)
}

/** Groups open installment-purchase transactions on an account by parentId. Works for any
 * account type — credit cards and regular accounts alike (e.g. a financing booked one
 * parcela per month on a checking account). */
function _getOpenInstallmentGroups(
  transactions: Transaction[],
  accountId: string
): OpenInstallmentGroup[] {
  const today = parseDateLocal(todayStr())
  const openByParent = new Map<string, Transaction[]>()
  for (const tx of transactions) {
    if (tx.accountId !== accountId || tx.type !== 'EXPENSE' || !tx.installment) continue
    if (parseDateLocal(tx.date) < today) continue
    const group = openByParent.get(tx.installment.parentId) ?? []
    group.push(tx)
    openByParent.set(tx.installment.parentId, group)
  }

  return [...openByParent.values()].map((group) => {
    const sorted = [...group].sort(
      (a, b) => parseDateLocal(a.date).getTime() - parseDateLocal(b.date).getTime()
    )
    const next = sorted[0]
    return {
      description: next.description.replace(/\s*\(\d+\/\d+\)$/, ''),
      currentIndex: next.installment?.currentIndex ?? 1,
      total: next.installment?.total ?? sorted.length,
      monthly: next.amount,
      remainingTotal: sorted.reduce((s, tx) => s + tx.amount, 0),
      remainingCount: sorted.length,
    }
  })
}

/**
 * Total committed debt = open (today-or-future) installment purchases on any
 * non-LOAN account (credit cards and regular accounts alike — e.g. a financing
 * booked parcela by parcela) + outstandingBalance of LOAN accounts. Always
 * reconciles with the sum of its underlying items (installment groups + loans).
 */
export function getTotalCommittedDebt(transactions: Transaction[], accounts: Account[]): number {
  const installmentTotal = accounts
    .filter((a) => a.type !== 'LOAN')
    .reduce(
      (s, acc) =>
        s +
        _getOpenInstallmentGroups(transactions, acc.id).reduce((gs, g) => gs + g.remainingTotal, 0),
      0
    )
  const loanTotal = accounts
    .filter((a) => a.type === 'LOAN')
    .reduce((s, a) => s + getLoanLiability(a), 0)
  return installmentTotal + loanTotal
}

/**
 * Monthly commitment = the next-due occurrence of each open installment group on
 * any non-LOAN account + the monthlyPayment of each LOAN account.
 */
export function getMonthlyCommitment(transactions: Transaction[], accounts: Account[]): number {
  const installmentMonthly = accounts
    .filter((a) => a.type !== 'LOAN')
    .reduce(
      (s, acc) =>
        s + _getOpenInstallmentGroups(transactions, acc.id).reduce((gs, g) => gs + g.monthly, 0),
      0
    )
  const loanMonthly = accounts
    .filter((a) => a.type === 'LOAN')
    .reduce((s, a) => s + (a.loanMetadata?.monthlyPayment ?? 0), 0)
  return installmentMonthly + loanMonthly
}

/**
 * Debt horizon, in months — the longest-running open commitment across all
 * installment groups (any non-LOAN account) and LOAN accounts (drives the
 * "impacts your budget for N months" framing).
 */
export function getDebtHorizon(transactions: Transaction[], accounts: Account[]): number {
  const installmentHorizon = accounts
    .filter((a) => a.type !== 'LOAN')
    .reduce(
      (m, acc) =>
        Math.max(
          m,
          ..._getOpenInstallmentGroups(transactions, acc.id).map((g) => g.remainingCount)
        ),
      0
    )
  const loanHorizon = accounts
    .filter((a) => a.type === 'LOAN')
    .reduce((m, a) => Math.max(m, a.loanMetadata?.remainingInstallments ?? 0), 0)
  return Math.max(installmentHorizon, loanHorizon)
}

// ─── Financial Health — Debt Breakdown (HE-10) ───────────────────────────────
//
// Per-account, per-item detail behind the aggregates above — feeds the expandable
// debt list on /health. Every group's monthly/remainingTotal/longestHorizon is the
// sum/max of its own items, so it always reconciles with getTotalCommittedDebt /
// getMonthlyCommitment / getDebtHorizon computed over the same accounts.

export interface DebtInstallmentItem {
  kind: 'installment'
  description: string
  current: number // 1-based index of the next-due occurrence
  total: number // total installments in the purchase
  remaining: number // still-open occurrences
  monthly: number
  remainingTotal: number
}

export interface DebtLoanItem {
  kind: 'loan'
  description: string
  remaining: number // remainingInstallments
  monthly: number
  remainingTotal: number // outstandingBalance
  interestRate?: number
}

export type DebtItem = DebtInstallmentItem | DebtLoanItem

export interface DebtGroup {
  accountId: string
  accountName: string
  kind: 'card' | 'loan' | 'installments'
  issuerIcon?: string
  monthly: number
  remainingTotal: number
  longestHorizon: number
  items: DebtItem[]
}

/**
 * Per-account breakdown of open committed debt — installment groups on any non-LOAN
 * account (credit cards → kind 'card'; regular accounts → kind 'installments', e.g. a
 * financing booked parcela by parcela) + LOAN balances.
 */
export function getDebtBreakdown(transactions: Transaction[], accounts: Account[]): DebtGroup[] {
  const installmentGroups = accounts
    .filter((a) => a.type !== 'LOAN')
    .map((acc): DebtGroup => {
      const items: DebtInstallmentItem[] = _getOpenInstallmentGroups(transactions, acc.id).map(
        (g) => ({
          kind: 'installment',
          description: g.description,
          current: g.currentIndex,
          total: g.total,
          remaining: g.remainingCount,
          monthly: g.monthly,
          remainingTotal: g.remainingTotal,
        })
      )
      return {
        accountId: acc.id,
        accountName: acc.name,
        kind: acc.type === 'CREDIT' ? 'card' : 'installments',
        issuerIcon: acc.issuerIcon,
        monthly: items.reduce((s, i) => s + i.monthly, 0),
        remainingTotal: items.reduce((s, i) => s + i.remainingTotal, 0),
        longestHorizon: items.reduce((m, i) => Math.max(m, i.remaining), 0),
        items,
      }
    })
    .filter((g) => g.items.length > 0)

  const loanGroups = accounts
    .filter((a) => a.type === 'LOAN' && a.loanMetadata)
    .map((acc): DebtGroup => {
      const lm = acc.loanMetadata!
      const item: DebtLoanItem = {
        kind: 'loan',
        description: acc.name,
        remaining: lm.remainingInstallments,
        monthly: lm.monthlyPayment,
        remainingTotal: lm.outstandingBalance,
        interestRate: lm.interestRate,
      }
      return {
        accountId: acc.id,
        accountName: acc.name,
        kind: 'loan',
        issuerIcon: acc.issuerIcon,
        monthly: lm.monthlyPayment,
        remainingTotal: lm.outstandingBalance,
        longestHorizon: lm.remainingInstallments,
        items: [item],
      }
    })

  return [...installmentGroups, ...loanGroups]
}

/**
 * Total expenses of the current calendar month — same definition as the Dashboard's
 * "Despesas" stat: CREDIT charges land in their invoice due month (cash-flow-effective
 * date), card credits (estornos) net against expenses rather than counting as income,
 * CREDIT_PAYMENT is liability settlement (excluded), and accounts excluded from balance
 * are excluded too. Used as the denominator for "parcelas do mês ÷ despesas do mês" (F-29).
 */
export function getMonthlyExpenses(transactions: Transaction[], accounts: Account[]): number {
  const today = parseDateLocal(todayStr())
  const m = today.getMonth()
  const y = today.getFullYear()
  let expenses = 0
  for (const tx of transactions) {
    if (tx.type === 'CREDIT_PAYMENT') continue
    const account = accounts.find((a) => a.id === tx.accountId)
    if (!account) continue
    if (account.type !== 'CREDIT' && !account.includeInBalance) continue
    const effectiveDate = parseDateLocal(getEffectiveCashFlowDate(tx, accounts))
    if (effectiveDate.getMonth() !== m || effectiveDate.getFullYear() !== y) continue
    if (tx.type === 'INCOME') {
      if (isCardCredit(tx, accounts)) expenses -= tx.amount
    } else if (tx.type === 'EXPENSE') {
      expenses += tx.amount
    }
  }
  return expenses
}

// ─── Financial Health — Income Engine (HE-09, D1) ────────────────────────────
//
// Suggests the denominator of "peso no orçamento" (F-29) from history. This is
// only a suggestion — the user's own confirmed value always wins and must never
// be silently recalculated over (workspace.monthlyIncomeOverride, set via the
// page's pencil — HE-10). See plan/domain/FINANCIAL_HEALTH.md §6 D1.

export interface MonthlyIncomeEstimate {
  /** null when there's no qualified income in the lookback window — caller should prompt manual entry. */
  value: number | null
  /** How many of the last 6 complete calendar months had qualified income. */
  confidenceMonths: number
  /** True when confidenceMonths is 1–2 (below the 3-month median floor) — label as an estimate to confirm. */
  isEstimate: boolean
}

function _monthKey(dateStr: string): string {
  const d = parseDateLocal(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Returns the `n` calendar month keys immediately preceding `monthKey`, most recent first. */
function _monthsBefore(monthKey: string, n: number): string[] {
  const [y, m] = monthKey.split('-').map(Number)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (i + 1), 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })
}

function _median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

/**
 * Derives a suggested monthly income from up to the last `windowMonths` complete
 * calendar months (default 6, user-configurable via workspace.incomeWindowMonths —
 * the current month is excluded either way, since its income hasn't fully landed yet).
 * "Qualified" income = INCOME transactions on non-CREDIT accounts (B-16
 * estornos are INCOME on a card and would inflate this otherwise; TRANSFER
 * transactions are a different type and are already excluded).
 *
 * - ≥ 3 months with data → median of those months (resists an atypical month,
 *   e.g. a 13º salário). This 3-month floor is independent of `windowMonths`.
 * - 1–2 months → the median of what's available (== the value itself for 1,
 *   or the average of the two for 2), labelled as an estimate.
 * - 0 months → no number; the caller should fall back to manual entry.
 */
export function deriveMonthlyIncome(
  transactions: Transaction[],
  accounts: Account[],
  windowMonths: IncomeWindowMonths = 6
): MonthlyIncomeEstimate {
  const creditAccountIds = new Set(accounts.filter((a) => a.type === 'CREDIT').map((a) => a.id))
  const currentMonthKey = _monthKey(todayStr())

  const sumsByMonth = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'INCOME' || creditAccountIds.has(tx.accountId)) continue
    const key = _monthKey(tx.date)
    if (key >= currentMonthKey) continue
    sumsByMonth.set(key, (sumsByMonth.get(key) ?? 0) + tx.amount)
  }

  const monthlyValues = _monthsBefore(currentMonthKey, windowMonths)
    .filter((key) => sumsByMonth.has(key))
    .map((key) => sumsByMonth.get(key) as number)

  if (monthlyValues.length === 0) {
    return { value: null, confidenceMonths: 0, isEstimate: false }
  }

  return {
    value: _median(monthlyValues),
    confidenceMonths: monthlyValues.length,
    isEstimate: monthlyValues.length < 3,
  }
}

// ─── Account balances — motor único (HY-0) ───────────────────────────────────
//
// A regra de saldo do `CLAUDE.md` ("Saldo de conta — derivado de transações") existia em **cinco**
// cópias: Dashboard, Configurações, `getReserveBalance` aqui embaixo, o `applyTx`/
// `computeAssetBalances` do Patrimônio Líquido e o `balanceUpTo` do rodapé de Lançamentos. Duas
// delas eram cópia literal uma da outra; as outras três tinham divergido em detalhes que ninguém
// tinha motivo para notar (ver as duas notas de comportamento abaixo).
//
// Unificar não é arrumação: o épico de hidratação (`plan/archive/BOOT_HYDRATION.md`) quer provar que
// `saldo(agregado + janela) === saldo(cofre inteiro)`, e não há o que provar equivalente enquanto
// a fórmula tiver cinco encarnações. Esta é a única.

export interface BalanceReplayOptions {
  /**
   * Ignora transações **até** esta data, inclusive. Usado pela reavaliação de ativos, que retoma
   * a partir da última cotação conhecida em vez do saldo inicial.
   */
  after?: Date
  /**
   * Ignora transações **depois** desta data. O Patrimônio Líquido e o rodapé de Lançamentos
   * passam uma data; o Dashboard e Configurações não passam nada — lá o saldo inclui lançamento
   * futuro já marcado como pago. A divergência é antiga e deliberadamente preservada aqui: ela
   * fica visível no ponto de chamada em vez de enterrada em cinco corpos de função.
   */
  asOf?: Date
}

/**
 * Reaplica o caixa realizado das transações sobre um mapa de saldos iniciais, devolvendo um mapa
 * novo. **Só as contas presentes em `seeds` participam** — é assim que o chamador exclui contas
 * CREDIT (cujo número exibido é limite disponível, não saldo), contas arquivadas ou, no caso da
 * reserva de emergência, tudo que não esteja marcado como reserva.
 *
 * Regras (B-15/B-16, iguais às que as cinco cópias aplicavam):
 * - `INCOME`/`EXPENSE` só contam se `isCashRealized` — isto é, se `isPaid`;
 * - `TRANSFER` sempre conta: debita a conta de origem e credita `transferAccountId`;
 * - `CREDIT_PAYMENT` debita **apenas** quem pagou (`transferAccountId`) — o lado do cartão aparece
 *   no limite disponível, nunca em saldo.
 */
export function computeAccountBalances(
  transactions: Transaction[],
  seeds: Map<string, number>,
  options: BalanceReplayOptions = {}
): Map<string, number> {
  const { after, asOf } = options
  const balances = new Map(seeds)
  const add = (id: string, delta: number) => {
    const current = balances.get(id)
    if (current !== undefined) balances.set(id, current + delta)
  }

  for (const tx of transactions) {
    if (after !== undefined || asOf !== undefined) {
      const date = parseDateLocal(tx.date)
      if (after !== undefined && date <= after) continue
      if (asOf !== undefined && date > asOf) continue
    }

    // Antes do teste de realização de propósito: `isCashRealized` já devolve true para
    // CREDIT_PAYMENT (não existe toggle de pago para ele), então a ordem não muda o resultado —
    // mas deixa explícito que o lado do cartão nunca entra em saldo.
    if (tx.type === 'CREDIT_PAYMENT') {
      if (tx.transferAccountId !== undefined) add(tx.transferAccountId, -tx.amount)
      continue
    }

    if (!isCashRealized(tx)) continue

    if (tx.type === 'INCOME') add(tx.accountId, tx.amount)
    else if (tx.type === 'EXPENSE') add(tx.accountId, -tx.amount)
    else if (tx.type === 'TRANSFER') {
      add(tx.accountId, -tx.amount)
      // Sem guarda de auto-transferência: origem e destino iguais se anulam, que é o
      // comportamento de 4 das 5 cópias. A 5ª (`computeAssetBalances`, do Patrimônio) pulava o
      // destino nesse caso e deixava o valor debitado. A UI impede escolher a mesma conta dos dois
      // lados (`TransactionDrawer`), então isso só alcança dado vindo de import/sync malformado.
      if (tx.transferAccountId !== undefined) add(tx.transferAccountId, tx.amount)
    }
  }

  return balances
}

/** Soma de todos os saldos derivados — o formato que o rodapé de Lançamentos e a reserva usam. */
export function sumBalances(balances: Map<string, number>): number {
  let total = 0
  for (const value of balances.values()) total += value
  return total
}

// ─── Financial Health — Reserve Balance Engine (HE-13/HE-14) ─────────────────
//
// Sums the derived balance of every account marked as part of the emergency reserve
// (RESERVE_ELIGIBLE_TYPES + reserveMetadata present) — a `computeAccountBalances` cujo conjunto
// de sementes é só a reserva. RETAIL/SAVINGS nunca são VALUATION_ELIGIBLE, então não há
// reavaliação por cotação a considerar aqui.

export function getReserveBalance(transactions: Transaction[], accounts: Account[]): number {
  const seeds = new Map(
    accounts
      .filter((a) => RESERVE_ELIGIBLE_TYPES.includes(a.type) && a.reserveMetadata)
      .map((a) => [a.id, a.balance] as const)
  )
  if (seeds.size === 0) return 0
  return sumBalances(computeAccountBalances(transactions, seeds))
}

// ─── Financial Health — Monthly Cost Engine (HE-12, D7) ──────────────────────
//
// Suggests the "custo mensal médio" used by the emergency reserve recommendation
// (RESERVE_TARGET_MONTHS × cost). Mirrors deriveMonthlyIncome's cold-start behaviour
// exactly (median, 6-month window, 3-month floor, graceful degradation), but over all
// EXPENSE transactions instead of qualified INCOME — card installments are intentionally
// included (they're still due if income stops) and non-recurring expenses aren't filtered
// out (the median already resists one-off outliers). See plan/domain/FINANCIAL_HEALTH.md §8 D7.

export interface MonthlyCostEstimate {
  /** null when there's no EXPENSE history in the lookback window — caller should prompt manual entry. */
  value: number | null
  /** How many of the last `windowMonths` complete calendar months had EXPENSE data. */
  confidenceMonths: number
  /** True when confidenceMonths is 1–2 (below the 3-month median floor) — label as an estimate to confirm. */
  isEstimate: boolean
}

export function deriveMonthlyCost(
  transactions: Transaction[],
  windowMonths: IncomeWindowMonths = 6
): MonthlyCostEstimate {
  const currentMonthKey = _monthKey(todayStr())

  const sumsByMonth = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'EXPENSE') continue
    const key = _monthKey(tx.date)
    if (key >= currentMonthKey) continue
    sumsByMonth.set(key, (sumsByMonth.get(key) ?? 0) + tx.amount)
  }

  const monthlyValues = _monthsBefore(currentMonthKey, windowMonths)
    .filter((key) => sumsByMonth.has(key))
    .map((key) => sumsByMonth.get(key) as number)

  if (monthlyValues.length === 0) {
    return { value: null, confidenceMonths: 0, isEstimate: false }
  }

  return {
    value: _median(monthlyValues),
    confidenceMonths: monthlyValues.length,
    isEstimate: monthlyValues.length < 3,
  }
}

// ─── Caixinhas — Quadrantes recipe target suggestion (F-30/BX-12) ────────────
//
// Same shape as deriveMonthlyCost above (median over up to windowMonths complete calendar
// months, months without data excluded — not counted as zero — 0 months → null so the caller
// falls back to manual entry), but bucketed by which slot's day-of-month range a transaction
// falls in, not by the whole month. Only used on the first-ever generation of a recipeSlot
// (plan/domain/BUDGETS.md §5.9.1) — budgetRecipes.ts decides when to call it; this stays a pure
// derivation with no notion of "first generation".

export interface QuadranteTargetSuggestion {
  /** null when there's no qualified expense history in the window — caller should fall back. */
  value: number | null
  /** How many of the last windowMonths complete calendar months had qualified expenses in this slot. */
  confidenceMonths: number
}

function _daySlot(day: number): 1 | 2 | 3 | 4 {
  if (day <= 8) return 1
  if (day <= 16) return 2
  if (day <= 24) return 3
  return 4
}

export function suggestQuadranteTarget(
  transactions: Transaction[],
  slot: 1 | 2 | 3 | 4,
  referenceDate: string,
  windowMonths = 6
): QuadranteTargetSuggestion {
  const referenceMonthKey = _monthKey(referenceDate)

  const sumsByMonth = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== 'EXPENSE' || !isCashRealized(tx)) continue
    if (_daySlot(Number(tx.date.slice(8, 10))) !== slot) continue
    const key = _monthKey(tx.date)
    if (key >= referenceMonthKey) continue
    sumsByMonth.set(key, (sumsByMonth.get(key) ?? 0) + tx.amount)
  }

  const monthlyValues = _monthsBefore(referenceMonthKey, windowMonths)
    .filter((key) => sumsByMonth.has(key))
    .map((key) => sumsByMonth.get(key) as number)

  if (monthlyValues.length === 0) {
    return { value: null, confidenceMonths: 0 }
  }

  return { value: _median(monthlyValues), confidenceMonths: monthlyValues.length }
}

/**
 * Returns the date that should be used when plotting a transaction on the
 * cash-flow chart.
 *
 * - CREDIT charges/credits with a stored invoiceDueDate (from the source) → that date,
 *   verbatim — authoritative and immune to later closing/due-day edits (CC-33).
 * - Transactions on CREDIT accounts with creditMetadata → projected due date
 *   of their invoice (so the cash impact shows up in the correct future month).
 * - All other cases (non-CREDIT, CREDIT without metadata, CREDIT_PAYMENT) →
 *   the raw transaction date.
 *
 * Apply this function only to cash-flow-style aggregation (the Analytics chart and
 * `getMonthlyNetFlow`/Simulações, B-39) — never to category breakdowns, which must continue
 * using tx.date directly (budget perspective).
 */
export function getEffectiveCashFlowDate(tx: Transaction, accounts: Account[]): string {
  if (tx.type === 'CREDIT_PAYMENT') return tx.date

  const account = accounts.find((a) => a.id === tx.accountId)
  if (!account || account.type !== 'CREDIT') return tx.date

  // CC-33: the invoice due date captured from the source wins — it pins historical invoices to
  // the date they really fell due, so changing the card's closing/due day never re-dates the past.
  if (tx.invoiceDueDate) return tx.invoiceDueDate
  if (!account.creditMetadata) return tx.date

  const period = getTxInvoicePeriod(tx, account)
  return getInvoiceDueDate(period, account.creditMetadata.dueDay, account.creditMetadata.closingDay)
}

// ─── Caixinhas — Budget Engine (F-30/BX-05) ───────────────────────────────────

export type BudgetStatus = 'onTrack' | 'warning' | 'exceeded' | 'reached'

/**
 * Sum of every transaction linked to this budget (Transaction.budgetIds) that has actually
 * moved money (isCashRealized — B-15). A linked-but-unrealized transaction (future/unpaid)
 * stays associated but doesn't count yet, avoiding a false sense of progress before the cash
 * moves (plan/domain/BUDGETS.md §6.1 P-6). Each installment counts individually the moment it's
 * paid — it's already its own Transaction row with its own date/amount (P-7), no extra
 * grouping logic needed.
 */
export function budgetCurrent(budget: Budget, transactions: Transaction[]): number {
  return transactions
    .filter((tx) => tx.budgetIds?.includes(budget.id) && isCashRealized(tx))
    .reduce((sum, tx) => sum + tx.amount, 0)
}

/**
 * Difference between current and target, oriented so that positive always means "slack":
 * leftover budget on an expense caixinha, or amount past the goal on an income one
 * (plan/domain/BUDGETS.md §5.3).
 */
export function budgetDelta(budget: Budget, transactions: Transaction[]): number {
  const current = budgetCurrent(budget, transactions)
  return budget.kind === 'expense' ? budget.target - current : current - budget.target
}

/** Fraction of the target reached (not clamped to [0,1]). 0 when target <= 0 (avoids ÷0). */
export function budgetProgress(budget: Budget, transactions: Transaction[]): number {
  if (budget.target <= 0) return 0
  return budgetCurrent(budget, transactions) / budget.target
}

/**
 * Despesa: a meta é um teto — passar de 100% é ruim. Receita: a meta é um piso — chegar a
 * 100% é o objetivo, por isso só existe "em andamento"/"atingida" (plan/domain/BUDGETS.md §2).
 */
export function getBudgetStatus(budget: Budget, transactions: Transaction[]): BudgetStatus {
  const p = budgetProgress(budget, transactions)
  if (budget.kind === 'income') return p >= 1 ? 'reached' : 'warning'
  if (p > 1) return 'exceeded'
  if (p >= 0.8) return 'warning'
  return 'onTrack'
}

// M-80: "fill from history" description autocomplete (TransactionDrawer).
export interface DescriptionSuggestion {
  description: string // canonical text — casing of the most recent occurrence in the group
  count: number
  lastDate: string // ISO 8601 — of the most recent occurrence
  categoryId: string
  accountId: string
  tags: string[]
}

/**
 * Groups EXPENSE/INCOME transactions by normalized description (trim + lowercase). TRANSFER
 * and CREDIT_PAYMENT are excluded — a transfer's account pair doesn't map onto a single
 * "account" suggestion, and a card payment's description isn't user-authored. Each group's
 * category/account/tags come from its most recent occurrence, not the most frequent
 * combination — "how I last categorized this" tracks a re-split or renamed category better
 * than a running majority would.
 */
export function buildDescriptionIndex(transactions: Transaction[]): DescriptionSuggestion[] {
  const groups = new Map<string, DescriptionSuggestion>()
  for (const tx of transactions) {
    if (tx.type !== 'EXPENSE' && tx.type !== 'INCOME') continue
    const trimmed = tx.description.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    const existing = groups.get(key)
    const isMoreRecent =
      !existing || parseDateLocal(tx.date).getTime() > parseDateLocal(existing.lastDate).getTime()
    groups.set(key, {
      description: isMoreRecent ? trimmed : existing.description,
      count: (existing?.count ?? 0) + 1,
      lastDate: isMoreRecent ? tx.date : existing.lastDate,
      categoryId: isMoreRecent ? tx.categoryId : existing.categoryId,
      accountId: isMoreRecent ? tx.accountId : existing.accountId,
      tags: isMoreRecent ? tx.tags : existing.tags,
    })
  }
  return Array.from(groups.values())
}

/**
 * Ranks description-history suggestions for a partial query: prefix matches before
 * mid-string matches, then most-used before most-recently-used as the tiebreaker.
 */
export function matchDescriptionSuggestions(
  index: DescriptionSuggestion[],
  query: string,
  limit = 5
): DescriptionSuggestion[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return index
    .filter((s) => s.description.toLowerCase().includes(q))
    .sort((a, b) => {
      const aPrefix = a.description.toLowerCase().startsWith(q)
      const bPrefix = b.description.toLowerCase().startsWith(q)
      if (aPrefix !== bPrefix) return aPrefix ? -1 : 1
      if (b.count !== a.count) return b.count - a.count
      return parseDateLocal(b.lastDate).getTime() - parseDateLocal(a.lastDate).getTime()
    })
    .slice(0, limit)
}

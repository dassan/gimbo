import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CreditCardPage from '@/pages/CreditCard'
import { useDataStore } from '@/store/useDataStore'
import { makeDataFile, makeCreditAccount } from '@/test/fixtures/dataFile'
import { getInvoicePeriod, invoicePeriodKey } from '@/lib/utils'
import type { Account, Transaction } from '@/types'

// ─── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'pt-BR' } }),
}))

const mockNavigate = vi.fn()
// Mutable so individual tests can simulate arriving via the Dashboard's "Meus Cartões" link
// with router state (initialPeriodOffset) — reset to no-state in beforeEach.
const mockLocation: { state: unknown } = { state: undefined }
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ accountId: 'acc-credit' }),
  useOutletContext: () => ({ openTransactionDrawer: vi.fn() }),
  useLocation: () => mockLocation,
}))

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const today = new Date()
const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

function makeCreditAccountFixed(overrides: Partial<Account> = {}): Account {
  return makeCreditAccount({ id: 'acc-credit', ...overrides })
}

function makeRetailAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-retail',
    name: 'Conta Corrente',
    type: 'RETAIL',
    balance: 0,
    includeInBalance: true,
    ...overrides,
  }
}

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    accountId: 'acc-credit',
    categoryId: '',
    amount: 100,
    type: 'EXPENSE',
    date: todayStr,
    description: 'Compra teste',
    isPaid: false,
    tags: [],
    ...overrides,
  }
}

// ─── Setup ────────────────────────────────────────────────────────────────────

beforeEach(() => {
  useDataStore.setState({ data: null })
  mockNavigate.mockReset()
  mockLocation.state = undefined
})

// ─── M-31: Spending summary in right column ───────────────────────────────────

describe('CreditCardPage — M-31: spending summary in right column', () => {
  it('renders the spending summary when there are invoice transactions', () => {
    const creditAccount = makeCreditAccountFixed()
    const expense = makeTransaction({ amount: 200, description: 'Restaurante' })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense] }),
    })

    render(<CreditCardPage />)

    // dassan/mobile-invoice-filter: spending summary is desktop-only (dropped from mobile)
    expect(screen.getByText('creditCard.spendingSummary')).toBeInTheDocument()
    expect(screen.getByText('common.total')).toBeInTheDocument()
  })

  it('does not render the spending summary when there are no invoice transactions', () => {
    const creditAccount = makeCreditAccountFixed()

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [] }),
    })

    render(<CreditCardPage />)

    expect(screen.queryByText('creditCard.spendingSummary')).not.toBeInTheDocument()
  })

  it('shows category breakdown in spending summary', () => {
    const creditAccount = makeCreditAccountFixed()
    const cat = {
      id: 'cat-food',
      name: 'Alimentação',
      icon: 'ShoppingCart',
      color: '#F00',
      parentId: null,
      type: 'EXPENSE' as const,
    }
    const expense = makeTransaction({ amount: 150, categoryId: 'cat-food' })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense], categories: [cat] }),
    })

    render(<CreditCardPage />)

    // Category name appears in the spending summary breakdown
    expect(screen.getAllByText('Alimentação').length).toBeGreaterThan(0)
  })

  it('shows invoice total in spending summary', () => {
    const creditAccount = makeCreditAccountFixed()
    const expense1 = makeTransaction({ id: 'tx-1', amount: 100, description: 'Compra 1' })
    const expense2 = makeTransaction({ id: 'tx-2', amount: 200, description: 'Compra 2' })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense1, expense2] }),
    })

    render(<CreditCardPage />)

    // Invoice total (300) should appear in the spending summary total row
    const totalRow = screen.getByText('common.total').closest('div')
    expect(totalRow?.textContent).toContain('300,00')
  })
})

// ─── M-54: collapsible category filter bar (replaces M-31 chips) ──────────────

describe('CreditCardPage — M-54: collapsible category filter', () => {
  function setupTwoCategories() {
    const creditAccount = makeCreditAccountFixed()
    const categories = [
      {
        id: 'cat-food',
        name: 'Alimentação',
        icon: 'ShoppingCart',
        color: '#F00',
        parentId: null,
        type: 'EXPENSE' as const,
      },
      {
        id: 'cat-transport',
        name: 'Transporte',
        icon: 'Car',
        color: '#00F',
        parentId: null,
        type: 'EXPENSE' as const,
      },
    ]
    const foodTx = makeTransaction({
      id: 'tx-food',
      amount: 100,
      description: 'Mercado',
      categoryId: 'cat-food',
    })
    const transportTx = makeTransaction({
      id: 'tx-transport',
      amount: 50,
      description: 'Uber',
      categoryId: 'cat-transport',
    })
    useDataStore.setState({
      data: makeDataFile({
        accounts: [creditAccount],
        transactions: [foodTx, transportTx],
        categories,
      }),
    })
  }

  it('shows the filter bar collapsed by default, without a visible category select', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    // Desktop sidebar pill (visible label)
    expect(screen.getByText('creditCard.filterPlaceholder')).toBeInTheDocument()
    // dassan/mobile-invoice-filter: mobile has no sidebar — filtering is behind a header
    // icon toggle instead (same aria-label, no visible text)
    expect(screen.getByLabelText('creditCard.filterPlaceholder')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    // Both transactions visible (no filter applied)
    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.getByText('Uber')).toBeInTheDocument()
  })

  it('reveals the search + category filter via the mobile header toggle', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    // dassan/mobile-invoice-filter: clicking the header icon (not the desktop sidebar pill)
    // opens a compact search + category panel right below the header
    fireEvent.click(screen.getByLabelText('creditCard.filterPlaceholder'))
    const searchInputs = screen.getAllByPlaceholderText('creditCard.searchPlaceholder')
    expect(searchInputs.length).toBeGreaterThan(0)

    fireEvent.change(searchInputs[0], { target: { value: 'merc' } })

    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.queryByText('Uber')).not.toBeInTheDocument()
  })

  it('expands to show a category select on click, and filters the list on selection', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    fireEvent.click(screen.getAllByText('creditCard.filterPlaceholder')[0])
    const selects = screen.getAllByRole('combobox')
    expect(selects.length).toBeGreaterThan(0)

    fireEvent.change(selects[0], { target: { value: 'cat-food' } })

    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.queryByText('Uber')).not.toBeInTheDocument()
  })

  it('clears the filter via the "x" button next to the selected category', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    fireEvent.click(screen.getAllByText('creditCard.filterPlaceholder')[0])
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'cat-food' } })
    expect(screen.queryByText('Uber')).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByLabelText('creditCard.allCategories')[0])

    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.getByText('Uber')).toBeInTheDocument()
  })

  // ─── M-55: free-text search ────────────────────────────────────────────────

  it('shows a search input when expanded, and filters the list by description', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    fireEvent.click(screen.getAllByText('creditCard.filterPlaceholder')[0])
    const searchInputs = screen.getAllByPlaceholderText('creditCard.searchPlaceholder')
    expect(searchInputs.length).toBeGreaterThan(0)

    fireEvent.change(searchInputs[0], { target: { value: 'merc' } })

    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.queryByText('Uber')).not.toBeInTheDocument()
    // The collapsed bar reflects the active search query
    expect(screen.getAllByText('merc').length).toBeGreaterThan(0)
  })

  it('clears both the search and category filters via the "x" button', () => {
    setupTwoCategories()
    render(<CreditCardPage />)

    fireEvent.click(screen.getAllByText('creditCard.filterPlaceholder')[0])
    fireEvent.change(screen.getAllByPlaceholderText('creditCard.searchPlaceholder')[0], {
      target: { value: 'merc' },
    })
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'cat-food' } })
    expect(screen.queryByText('Uber')).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByLabelText('creditCard.allCategories')[0])

    expect(screen.getByText('Mercado')).toBeInTheDocument()
    expect(screen.getByText('Uber')).toBeInTheDocument()
    expect(screen.getAllByText('creditCard.filterPlaceholder').length).toBeGreaterThan(0)
  })
})

// ─── M-30: PayInvoiceModal ────────────────────────────────────────────────────

describe('CreditCardPage — M-30: PayInvoiceModal', () => {
  it('renders the "Pagar Agora" button', () => {
    const creditAccount = makeCreditAccountFixed()
    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [] }),
    })

    render(<CreditCardPage />)

    // dassan/detalhes-cartao: the button is rendered in both the mobile and desktop
    // summary card layouts
    expect(screen.getAllByText('creditCard.payNow').length).toBeGreaterThan(0)
  })

  it('opens PayInvoiceModal when "Pagar Agora" is clicked', () => {
    const creditAccount = makeCreditAccountFixed()
    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [] }),
    })

    render(<CreditCardPage />)

    // Modal should not be visible before click
    expect(screen.queryByText('creditCard.payInvoice')).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])

    // Modal title and confirm button appear
    expect(screen.getAllByText('creditCard.payInvoice').length).toBeGreaterThanOrEqual(1)
  })

  it('shows the reference month label in the modal', () => {
    const creditAccount = makeCreditAccountFixed()
    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [] }),
    })

    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])

    // Reference month label key is rendered in the modal
    expect(screen.getByText('creditCard.referenceMonth')).toBeInTheDocument()
    // A "Month YYYY" string is rendered — o ano é o do período da fatura, que vira o ano seguinte
    // quando hoje cai a partir do dia de fechamento em dezembro
    const { year } = getInvoicePeriod(todayStr, creditAccount.creditMetadata!.closingDay)
    expect(screen.getAllByText(new RegExp(String(year))).length).toBeGreaterThan(0)
  })

  it('only lists non-CREDIT accounts in the Conta selector', () => {
    const creditAccount = makeCreditAccountFixed()
    const retailAccount = makeRetailAccount({ name: 'NuConta' })
    const anotherCredit = makeCreditAccount({ id: 'acc-credit-2', name: 'Outro Cartão' })

    useDataStore.setState({
      data: makeDataFile({
        accounts: [creditAccount, retailAccount, anotherCredit],
        transactions: [],
      }),
    })

    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])

    // Retail account appears as an option
    expect(screen.getByText('NuConta')).toBeInTheDocument()
    // The other credit card does NOT appear in the payment account selector
    expect(screen.queryByText('Outro Cartão')).not.toBeInTheDocument()
  })

  it('excludes archived accounts from the Conta selector', () => {
    const creditAccount = makeCreditAccountFixed()
    const retailAccount = makeRetailAccount({ name: 'NuConta' })
    const archivedAccount = makeRetailAccount({
      id: 'acc-retail-archived',
      name: 'Conta Antiga',
      archived: true,
    })

    useDataStore.setState({
      data: makeDataFile({
        accounts: [creditAccount, retailAccount, archivedAccount],
        transactions: [],
      }),
    })

    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])

    // Active retail account appears as an option
    expect(screen.getByText('NuConta')).toBeInTheDocument()
    // The archived account does NOT appear in the payment account selector
    expect(screen.queryByText('Conta Antiga')).not.toBeInTheDocument()
  })

  it('closes the modal when backdrop is clicked', () => {
    const creditAccount = makeCreditAccountFixed()
    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [] }),
    })

    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])
    expect(screen.getAllByText('creditCard.payInvoice').length).toBeGreaterThanOrEqual(1)

    // Click the X close button
    fireEvent.click(screen.getByLabelText('common.close'))
    expect(screen.queryByText('creditCard.referenceMonth')).not.toBeInTheDocument()
  })

  it('calls addTransaction with CREDIT_PAYMENT when confirming payment', () => {
    const creditAccount = makeCreditAccountFixed()
    const retailAccount = makeRetailAccount()

    // Inject a known invoice total (one EXPENSE on the credit account for this period)
    const expense = makeTransaction({ amount: 500 })

    useDataStore.setState({
      data: makeDataFile({
        accounts: [creditAccount, retailAccount],
        transactions: [expense],
      }),
    })

    const addTransactionSpy = vi.spyOn(useDataStore.getState(), 'addTransaction')

    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])

    // Click the confirm button (same text as modal title)
    const confirmButtons = screen.getAllByText('creditCard.payInvoice')
    // The button is the last element with this text (title + button)
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    expect(addTransactionSpy).toHaveBeenCalledOnce()
    const call = addTransactionSpy.mock.calls[0][0]
    expect(call.type).toBe('CREDIT_PAYMENT')
    expect(call.accountId).toBe('acc-credit')
    expect(call.transferAccountId).toBe('acc-retail')
    expect(call.isPaid).toBe(true)
  })
})

// ─── M-58: move-invoice buttons moved into TransactionDrawer ──────────────────

describe('CreditCardPage — M-58: move-invoice buttons no longer in the invoice row', () => {
  it('does not render the move-invoice buttons on an invoice row (moved to TransactionDrawer)', () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [makeCreditAccountFixed()],
        transactions: [makeTransaction({ id: 'c1', amount: 200 })],
      }),
    })

    render(<CreditCardPage />)

    expect(screen.queryByLabelText('creditCard.moveToNextInvoice')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('creditCard.moveToPrevInvoice')).not.toBeInTheDocument()
  })
})

// ─── Option 2: estornos (bug A) and payment-to-period binding (bug B) ──────────

describe('CreditCardPage — Option 2: credits and invoice payment cycle', () => {
  const periodKey = invoicePeriodKey(
    getInvoicePeriod(todayStr, makeCreditAccountFixed().creditMetadata!.closingDay)
  )

  it('shows a credit (estorno) and subtracts it from the invoice total', () => {
    const account = makeCreditAccountFixed()
    const charge = makeTransaction({ id: 'c1', amount: 200, description: 'Compra' })
    const credit = makeTransaction({
      id: 'r1',
      type: 'INCOME',
      amount: 50,
      description: 'Estorno Loja X',
    })

    useDataStore.setState({
      data: makeDataFile({ accounts: [account], transactions: [charge, credit] }),
    })

    render(<CreditCardPage />)

    // Estorno row is listed and the net invoice total (200 − 50) shows up
    expect(screen.getByText('Estorno Loja X')).toBeInTheDocument()
    expect(screen.getAllByText(/150,00/).length).toBeGreaterThanOrEqual(1)
  })

  it('binds the payment to the displayed period via referenceMonth', () => {
    const account = makeCreditAccountFixed()
    const retail = makeRetailAccount()

    useDataStore.setState({
      data: makeDataFile({
        accounts: [account, retail],
        transactions: [makeTransaction({ amount: 500 })],
      }),
    })

    const addTransactionSpy = vi.spyOn(useDataStore.getState(), 'addTransaction')
    render(<CreditCardPage />)
    fireEvent.click(screen.getAllByText('creditCard.payNow')[0])
    const confirmButtons = screen.getAllByText('creditCard.payInvoice')
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    expect(addTransactionSpy).toHaveBeenCalledOnce()
    expect(addTransactionSpy.mock.calls[0][0].referenceMonth).toBe(periodKey)
  })

  it('marks the invoice as paid once a matching payment covers it', () => {
    const account = makeCreditAccountFixed()
    const retail = makeRetailAccount()
    const charge = makeTransaction({ amount: 500 })
    const payment = makeTransaction({
      id: 'pay-1',
      type: 'CREDIT_PAYMENT',
      amount: 500,
      transferAccountId: 'acc-retail',
      referenceMonth: periodKey,
    })

    useDataStore.setState({
      data: makeDataFile({ accounts: [account, retail], transactions: [charge, payment] }),
    })

    render(<CreditCardPage />)

    // dassan/detalhes-cartao: rendered in both the mobile and desktop summary card layouts
    expect(screen.getAllByText('creditCard.statusPaid').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/creditCard\.paid/).length).toBeGreaterThan(0)
    // M-57: Pay button is hidden (not just disabled) once the invoice is fully settled
    expect(screen.queryByText('creditCard.payNow')).not.toBeInTheDocument()
  })
})

// ─── M-59: installment badge on invoice rows (mirrors M-50) ───────────────────

describe('CreditCardPage — M-59: installment badge on invoice rows', () => {
  it('shows a "current/total" badge for installment transactions', () => {
    const creditAccount = makeCreditAccountFixed()
    const expense = makeTransaction({
      description: 'Compra parcelada',
      installment: { parentId: 'p1', currentIndex: 2, total: 3 },
    })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense] }),
    })

    render(<CreditCardPage />)

    expect(screen.getByText('2/3')).toBeInTheDocument()
  })

  it('omits the badge for transactions without installment data', () => {
    const creditAccount = makeCreditAccountFixed()
    const expense = makeTransaction({ description: 'Compra normal' })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense] }),
    })

    render(<CreditCardPage />)

    expect(screen.queryByText(/^\d+\/\d+$/)).not.toBeInTheDocument()
  })
})

// ─── M-94: redundant account name on invoice rows ──────────────────────────────

describe('CreditCardPage — M-94: account name on invoice rows', () => {
  it('does not show the card name on a regular charge — this is already the card page', () => {
    const creditAccount = makeCreditAccountFixed()
    const expense = makeTransaction({ description: 'Compra normal' })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount], transactions: [expense] }),
    })

    render(<CreditCardPage />)

    expect(screen.queryByText(`· ${creditAccount.name}`)).not.toBeInTheDocument()
  })

  it('shows the funding account on a CREDIT_PAYMENT row — not redundant, it is a different account', () => {
    const creditAccount = makeCreditAccountFixed()
    const retail = makeRetailAccount()
    const periodKey = invoicePeriodKey(
      getInvoicePeriod(todayStr, creditAccount.creditMetadata!.closingDay)
    )
    const payment = makeTransaction({
      type: 'CREDIT_PAYMENT',
      amount: 100,
      transferAccountId: 'acc-retail',
      referenceMonth: periodKey,
    })

    useDataStore.setState({
      data: makeDataFile({ accounts: [creditAccount, retail], transactions: [payment] }),
    })

    render(<CreditCardPage />)

    expect(screen.getByText(`· ${retail.name}`)).toBeInTheDocument()
  })
})

// ─── Invoice status badge: closing-day-aware, not payment-only ────────────────

describe('CreditCardPage — invoice status badge distinguishes open from closed-unpaid', () => {
  it('shows "open" for the currently displayed period — it is, by definition, always the one still accruing charges', () => {
    const account = makeCreditAccountFixed()
    // No referenceMonth override: lands in the same period CreditCardPage defaults to
    // (periodOffset=0), which getInvoicePeriod always resolves to a not-yet-closed period.
    const charge = makeTransaction({ amount: 300 })

    useDataStore.setState({
      data: makeDataFile({ accounts: [account], transactions: [charge] }),
    })

    render(<CreditCardPage />)

    expect(screen.getAllByText('creditCard.statusOpen').length).toBeGreaterThan(0)
    expect(screen.queryByText('creditCard.statusClosed')).not.toBeInTheDocument()
  })

  it('shows "closed" (not "open") once navigated to the previous, already-closed invoice', () => {
    const account = makeCreditAccountFixed()
    const base = getInvoicePeriod(todayStr, account.creditMetadata!.closingDay)
    let month = base.month - 1
    let year = base.year
    if (month < 1) {
      month = 12
      year -= 1
    }
    const prevKey = invoicePeriodKey({ year, month })
    const closedCharge = makeTransaction({ amount: 400, referenceMonth: prevKey })
    // Simulates the Dashboard's "Meus Cartões" link for a closed-but-unpaid invoice
    // (getDashboardInvoiceState), which passes initialPeriodOffset=-1 via router state.
    mockLocation.state = { initialPeriodOffset: -1 }

    useDataStore.setState({
      data: makeDataFile({ accounts: [account], transactions: [closedCharge] }),
    })

    render(<CreditCardPage />)

    expect(screen.getAllByText('creditCard.statusClosed').length).toBeGreaterThan(0)
    expect(screen.queryByText('creditCard.statusOpen')).not.toBeInTheDocument()
    // Still payable — closed-unpaid must not be confused with paid (M-57 hides the button then).
    expect(screen.getAllByText('creditCard.payNow').length).toBeGreaterThan(0)
  })
})

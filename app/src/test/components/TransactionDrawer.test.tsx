import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TransactionDrawer from '@/components/TransactionDrawer'
import { useDataStore } from '@/store/useDataStore'
import { makeDataFile } from '@/test/fixtures/dataFile'
import { formatDateLocal, getTxInvoicePeriod, invoicePeriodKey, todayStr } from '@/lib/utils'
import type { Budget, Transaction } from '@/types'

// ─── Mocks ────────────────────────────────────────────────────────────────────

const translationCalls: Array<[string, Record<string, unknown>?]> = []

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      translationCalls.push([key, opts])
      return key
    },
    i18n: { language: 'pt-BR' },
  }),
}))

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const testAccount = {
  id: 'acc-1',
  name: 'Conta Teste',
  type: 'RETAIL' as const,
  balance: 0,
  includeInBalance: true,
}
const testCreditAccount = {
  id: 'acc-credit',
  name: 'Cartão Nubank',
  type: 'CREDIT' as const,
  balance: 0,
  includeInBalance: false,
  creditMetadata: { limit: 5000, closingDay: 20, dueDay: 10 },
}
const testCategory = {
  id: 'cat-1',
  parentId: null,
  name: 'Alimentação',
  icon: 'utensils',
  color: '#FF0000',
  type: 'EXPENSE' as const,
}

const testTransaction: Transaction = {
  id: 'tx-1',
  accountId: 'acc-1',
  categoryId: 'cat-1',
  amount: 150,
  type: 'EXPENSE',
  date: '2024-03-15',
  description: 'Almoço',
  isPaid: true,
  tags: [],
}

// ─── Setup ────────────────────────────────────────────────────────────────────

// Os testes espionam as ações no objeto de getState(); o setState do Zustand copia essas
// propriedades para os estados seguintes, então o mock vazaria para os testes que usam o store real
// (vi.restoreAllMocks() só restaura o objeto original, não as cópias). Repõe as ações reais.
const _realActions = (() => {
  const s = useDataStore.getState()
  return {
    addTransaction: s.addTransaction,
    updateTransaction: s.updateTransaction,
    updateTransactionAndFollowing: s.updateTransactionAndFollowing,
    deleteTransaction: s.deleteTransaction,
    deleteInstallmentGroup: s.deleteInstallmentGroup,
  }
})()

beforeEach(() => {
  translationCalls.length = 0
  useDataStore.setState({
    ..._realActions,
    data: makeDataFile({ accounts: [testAccount], categories: [testCategory] }),
  })
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function renderDrawer(props: Partial<Parameters<typeof TransactionDrawer>[0]> = {}) {
  return render(<TransactionDrawer open={true} onClose={vi.fn()} {...props} />)
}

// ─── Create mode ──────────────────────────────────────────────────────────────

describe('TransactionDrawer — create mode', () => {
  it('does not render a header title (M-78)', () => {
    renderDrawer()
    expect(screen.queryByText('transactions.new')).not.toBeInTheDocument()
    expect(screen.queryByText('transactions.edit')).not.toBeInTheDocument()
  })

  it('renders the save button with type-specific label', () => {
    renderDrawer()
    expect(screen.getByRole('button', { name: /transactions\.save\.expense/i })).toBeInTheDocument()
  })

  it('does not render the delete button', () => {
    renderDrawer()
    expect(
      screen.queryByRole('button', { name: /transactions\.deleteTransaction/i })
    ).not.toBeInTheDocument()
  })

  it('calls addTransaction and onClose on save', async () => {
    const addTransaction = vi.fn()
    const onClose = vi.fn()
    useDataStore.setState({
      data: makeDataFile({ accounts: [testAccount], categories: [testCategory] }),
    })
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    render(<TransactionDrawer open={true} onClose={onClose} />)

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '10000')

    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not save when amount is zero', () => {
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()

    const saveBtn = screen.getByRole('button', { name: /transactions\.save\.expense/i })
    expect(saveBtn).toBeDisabled()
    expect(addTransaction).not.toHaveBeenCalled()
  })

  it('notes field is collapsed by default and expands on click, saving the typed text', async () => {
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()

    expect(screen.queryByPlaceholderText('transactions.notesPlaceholder')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'transactions.addNote' }))

    const notesField = screen.getByPlaceholderText('transactions.notesPlaceholder')
    await userEvent.type(notesField, 'Pago em dinheiro')

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '10000')
    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction).toHaveBeenCalledOnce()
    expect(addTransaction.mock.calls[0][0]).toMatchObject({ notes: 'Pago em dinheiro' })
  })

  it('does not include notes in the payload when left empty', async () => {
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '10000')
    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction.mock.calls[0][0].notes).toBeUndefined()
  })

  it('caps the notes field at 140 characters', async () => {
    renderDrawer()

    await userEvent.click(screen.getByRole('button', { name: 'transactions.addNote' }))
    const notesField = screen.getByPlaceholderText('transactions.notesPlaceholder')
    expect(notesField).toHaveAttribute('maxlength', '140')
  })
})

// ─── Edit mode ────────────────────────────────────────────────────────────────

describe('TransactionDrawer — edit mode', () => {
  it('does not render a header title (M-78)', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.queryByText('transactions.new')).not.toBeInTheDocument()
    expect(screen.queryByText('transactions.edit')).not.toBeInTheDocument()
  })

  it('pre-fills the amount field', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.getByDisplayValue('150,00')).toBeInTheDocument()
  })

  it('pre-fills the description field', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.getByDisplayValue('Almoço')).toBeInTheDocument()
  })

  it('pre-expands and pre-fills notes when the transaction already has one', () => {
    renderDrawer({ transaction: { ...testTransaction, notes: 'Dividido com a Ana' } })
    expect(screen.getByDisplayValue('Dividido com a Ana')).toBeInTheDocument()
  })

  it('keeps notes collapsed when the transaction has none', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.getByRole('button', { name: 'transactions.addNote' })).toBeInTheDocument()
  })

  it('renders the save-update button', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.getByRole('button', { name: /transactions\.saveUpdate/i })).toBeInTheDocument()
  })

  it('renders the delete button', () => {
    renderDrawer({ transaction: testTransaction })
    expect(
      screen.getByRole('button', { name: /transactions\.deleteTransaction/i })
    ).toBeInTheDocument()
  })

  it('calls updateTransaction (not addTransaction) on save', async () => {
    const updateTransaction = vi.fn()
    const addTransaction = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    render(<TransactionDrawer open={true} onClose={onClose} transaction={testTransaction} />)

    await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))

    expect(updateTransaction).toHaveBeenCalledOnce()
    expect(addTransaction).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledOnce()
  })

  describe('edição em série (parcelas)', () => {
    const inst = (idx: number): Transaction => ({
      ...testTransaction,
      id: `i-${idx}`,
      date: `2024-0${idx}-15`,
      description: `Geladeira (${idx}/3)`,
      installment: { parentId: 'i-1', currentIndex: idx, total: 3 },
    })

    function seed() {
      useDataStore.setState({
        data: makeDataFile({
          accounts: [testAccount],
          categories: [testCategory],
          transactions: [inst(1), inst(2), inst(3)],
        }),
      })
    }

    it('asks for the scope when the installment has later ones, and saves only this on choice', async () => {
      seed()
      const updateTransaction = vi.fn()
      const following = vi.fn()
      vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)
      vi.spyOn(useDataStore.getState(), 'updateTransactionAndFollowing').mockImplementation(
        following
      )
      const onClose = vi.fn()
      render(<TransactionDrawer open={true} onClose={onClose} transaction={inst(2)} />)

      await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))
      expect(updateTransaction).not.toHaveBeenCalled()
      await userEvent.click(screen.getByText('transactions.editOnlyThis'))

      expect(updateTransaction).toHaveBeenCalledOnce()
      expect(following).not.toHaveBeenCalled()
      expect(onClose).toHaveBeenCalledOnce()
    })

    it('saves this and following when chosen', async () => {
      seed()
      const following = vi.fn()
      vi.spyOn(useDataStore.getState(), 'updateTransactionAndFollowing').mockImplementation(
        following
      )
      render(<TransactionDrawer open={true} onClose={vi.fn()} transaction={inst(2)} />)

      await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))
      await userEvent.click(screen.getByText('transactions.editThisAndFollowing'))

      expect(following).toHaveBeenCalledWith(expect.objectContaining({ id: 'i-2' }))
    })

    it('sends the edited occurrence budgetIds when saving this and following (M-74)', async () => {
      seed()
      const following = vi.fn()
      vi.spyOn(useDataStore.getState(), 'updateTransactionAndFollowing').mockImplementation(
        following
      )
      render(
        <TransactionDrawer
          open={true}
          onClose={vi.fn()}
          transaction={{ ...inst(2), budgetIds: ['manual-1'] }}
        />
      )

      await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))
      await userEvent.click(screen.getByText('transactions.editThisAndFollowing'))

      expect(following).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'i-2', budgetIds: ['manual-1'] })
      )
    })

    it('does not ask when the installment is the last one', async () => {
      seed()
      const updateTransaction = vi.fn()
      vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)
      render(<TransactionDrawer open={true} onClose={vi.fn()} transaction={inst(3)} />)

      await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))
      expect(updateTransaction).toHaveBeenCalledOnce()
      expect(screen.queryByText('transactions.editOnlyThis')).not.toBeInTheDocument()
    })
  })

  it('updateTransaction preserves the original id', async () => {
    const updateTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)

    render(<TransactionDrawer open={true} onClose={vi.fn()} transaction={testTransaction} />)

    await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))

    expect(updateTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ id: testTransaction.id })
    )
  })

  it('calls deleteTransaction and onClose when delete is clicked', async () => {
    const deleteTransaction = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'deleteTransaction').mockImplementation(deleteTransaction)

    render(<TransactionDrawer open={true} onClose={onClose} transaction={testTransaction} />)

    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))

    expect(deleteTransaction).toHaveBeenCalledWith(testTransaction.id)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('resets to empty when reopened without transaction after editing', () => {
    const { rerender } = renderDrawer({ transaction: testTransaction })

    // Close and reopen without a transaction (create mode)
    rerender(<TransactionDrawer open={false} onClose={vi.fn()} />)
    rerender(<TransactionDrawer open={true} onClose={vi.fn()} />)

    expect(screen.getByDisplayValue('0,00')).toBeInTheDocument()
  })
})

// ─── M-74: editing keeps the Caixinha links ──────────────────────────────────

function makeBudget(overrides: Partial<Budget> = {}): Budget {
  return {
    id: 'manual-1',
    name: 'Viagem',
    emoji: '✈️',
    color: '#1B4F72',
    kind: 'expense',
    target: 1000,
    period: { mode: 'range', start: '2026-01-01', end: '2026-12-31' },
    ...overrides,
  }
}

describe('TransactionDrawer — M-74: preserva vínculo de Caixinha ao editar', () => {
  // These go through the real store: drop the updateTransaction spies left by earlier tests.
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps the linked caixinha when only the amount changes', async () => {
    const tx: Transaction = { ...testTransaction, budgetIds: ['manual-1'] }
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount],
        categories: [testCategory],
        budgets: [makeBudget()],
        transactions: [tx],
      }),
    })
    renderDrawer({ transaction: tx })

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '20000')
    await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))

    const saved = useDataStore.getState().data!.transactions.find((t) => t.id === tx.id)!
    expect(saved.amount).toBe(200)
    expect(saved.budgetIds).toEqual(['manual-1'])
  })

  it('keeps the manual caixinha and swaps the Quadrante when the date changes', async () => {
    const today = new Date()
    const y = today.getFullYear()
    const m = String(today.getMonth() + 1).padStart(2, '0')
    const budgets = [
      makeBudget({
        id: 'q-slot1',
        recipeSlug: 'quadrantes',
        recipeSlot: 1,
        period: { mode: 'range', start: `${y}-${m}-01`, end: `${y}-${m}-08` },
      }),
      makeBudget({
        id: 'q-slot2',
        recipeSlug: 'quadrantes',
        recipeSlot: 2,
        period: { mode: 'range', start: `${y}-${m}-09`, end: `${y}-${m}-16` },
      }),
      makeBudget(),
    ]
    const tx: Transaction = {
      ...testTransaction,
      date: `${y}-${m}-03`,
      budgetIds: ['q-slot1', 'manual-1'],
    }
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount],
        categories: [testCategory],
        budgets,
        transactions: [tx],
      }),
    })
    const { container } = renderDrawer({ transaction: tx })

    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement
    fireEvent.change(dateInput, { target: { value: `${y}-${m}-12` } })
    await userEvent.click(screen.getByRole('button', { name: /transactions\.saveUpdate/i }))

    const saved = useDataStore.getState().data!.transactions.find((t) => t.id === tx.id)!
    expect(saved.date).toBe(`${y}-${m}-12`)
    expect(saved.budgetIds).toHaveLength(2)
    expect(saved.budgetIds).toEqual(expect.arrayContaining(['manual-1', 'q-slot2']))
    expect(saved.budgetIds).not.toContain('q-slot1')
  })
})

// ─── CC-19 / M-28: CREDIT_PAYMENT tab removed from type selector ─────────────

// Fixture for editing an existing CREDIT_PAYMENT transaction (still possible from /credit-card)
const testCreditPaymentTransaction: Transaction = {
  id: 'tx-cp-1',
  accountId: 'acc-credit',
  categoryId: '',
  amount: 500,
  type: 'CREDIT_PAYMENT',
  date: '2024-03-15',
  description: 'Pagamento fatura',
  isPaid: true,
  tags: [],
  transferAccountId: 'acc-1',
}

describe('TransactionDrawer — M-28: CREDIT_PAYMENT tab removed from type selector', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
      }),
    })
  })

  it('does NOT show "transactions.creditPayment" tab in create mode', () => {
    renderDrawer()
    expect(
      screen.queryByRole('button', { name: 'transactions.creditPayment' })
    ).not.toBeInTheDocument()
  })

  it('shows only EXPENSE, INCOME and TRANSFER tabs in create mode', () => {
    renderDrawer()
    expect(screen.getByRole('button', { name: 'transactions.expense' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'transactions.income' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'transactions.transfer' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'transactions.creditPayment' })
    ).not.toBeInTheDocument()
  })

  it('hides the type selector entirely when editing a CREDIT_PAYMENT transaction', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    // None of the type tabs should be visible
    expect(screen.queryByRole('button', { name: 'transactions.expense' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'transactions.income' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'transactions.transfer' })).not.toBeInTheDocument()
  })

  it('shows cardToPay and payFrom labels when editing a CREDIT_PAYMENT', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    expect(screen.getByText('transactions.cardToPay')).toBeInTheDocument()
    expect(screen.getByText('transactions.payFrom')).toBeInTheDocument()
  })

  it('hides standard account selector and category when editing a CREDIT_PAYMENT', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    expect(screen.queryByText('transactions.account')).not.toBeInTheDocument()
    expect(screen.queryByText('transactions.category')).not.toBeInTheDocument()
  })

  it('cardToPay selector only lists CREDIT accounts in edit mode', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    const selects = screen.getAllByRole('combobox')
    // First select = cardToPay (credit accounts)
    expect(selects[0]).toHaveDisplayValue(testCreditAccount.name)
  })

  it('payFrom selector only lists non-CREDIT accounts in edit mode', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    const selects = screen.getAllByRole('combobox')
    // Second select = payFrom (non-credit accounts)
    expect(selects[1]).toHaveDisplayValue(testAccount.name)
  })

  it('save button shows credit_payment label in edit mode', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    expect(screen.getByRole('button', { name: /transactions\.saveUpdate/i })).toBeInTheDocument()
  })
})

// ─── CC-20: current invoice balance hint ─────────────────────────────────────

describe('TransactionDrawer — CC-20: invoice balance hint', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
        // Add an expense on the credit account in current period
        transactions: [
          {
            id: 'tx-credit',
            accountId: testCreditAccount.id,
            categoryId: 'cat-1',
            amount: 300,
            type: 'EXPENSE',
            date: formatDateLocal(new Date()),
            description: 'Compra',
            isPaid: false,
            tags: [],
          },
        ],
      }),
    })
  })

  // M-28: CREDIT_PAYMENT can no longer be selected in create mode — hint is shown when editing
  it('shows invoice hint when editing a CREDIT_PAYMENT on a credit account with creditMetadata', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    expect(screen.getByText('transactions.currentInvoice')).toBeInTheDocument()
  })

  it('does not show invoice hint when type is not CREDIT_PAYMENT', () => {
    renderDrawer()
    expect(screen.queryByText('transactions.currentInvoice')).not.toBeInTheDocument()
  })
})

// ─── M-58: move charge/credit to previous/next invoice (CC-32/B-18) ─────────

const testCreditChargeTransaction: Transaction = {
  id: 'tx-credit-charge',
  accountId: 'acc-credit',
  categoryId: 'cat-1',
  amount: 100,
  type: 'EXPENSE',
  date: '2024-03-15',
  description: 'Compra cartão',
  isPaid: false,
  tags: [],
}

describe('TransactionDrawer — M-58: move charge/credit to previous/next invoice', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
        transactions: [testCreditChargeTransaction],
      }),
    })
  })

  it('shows move-invoice buttons when editing a charge on a CREDIT account', () => {
    renderDrawer({ transaction: testCreditChargeTransaction })
    expect(screen.getByLabelText('creditCard.moveToPrevInvoice')).toBeInTheDocument()
    expect(screen.getByLabelText('creditCard.moveToNextInvoice')).toBeInTheDocument()
  })

  it('does not show move-invoice buttons when editing on a non-CREDIT account', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.queryByLabelText('creditCard.moveToPrevInvoice')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('creditCard.moveToNextInvoice')).not.toBeInTheDocument()
  })

  it('does not show move-invoice buttons for a CREDIT_PAYMENT', () => {
    renderDrawer({ transaction: testCreditPaymentTransaction })
    expect(screen.queryByLabelText('creditCard.moveToPrevInvoice')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('creditCard.moveToNextInvoice')).not.toBeInTheDocument()
  })

  it('moves the transaction to the next invoice and closes the drawer', async () => {
    const updateTransaction = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)

    renderDrawer({ transaction: testCreditChargeTransaction, onClose })

    await userEvent.click(screen.getByLabelText('creditCard.moveToNextInvoice'))

    const period = getTxInvoicePeriod(testCreditChargeTransaction, testCreditAccount)
    let month = period.month + 1
    let year = period.year
    if (month > 12) {
      month = 1
      year += 1
    }
    const expectedKey = invoicePeriodKey({ year, month })

    expect(updateTransaction).toHaveBeenCalledOnce()
    expect(updateTransaction.mock.calls[0][0]).toMatchObject({
      id: testCreditChargeTransaction.id,
      referenceMonth: expectedKey,
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('moves the transaction to the previous invoice', async () => {
    const updateTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)

    renderDrawer({ transaction: testCreditChargeTransaction })

    await userEvent.click(screen.getByLabelText('creditCard.moveToPrevInvoice'))

    const period = getTxInvoicePeriod(testCreditChargeTransaction, testCreditAccount)
    let month = period.month - 1
    let year = period.year
    if (month < 1) {
      month = 12
      year -= 1
    }
    const expectedKey = invoicePeriodKey({ year, month })

    expect(updateTransaction.mock.calls[0][0]).toMatchObject({
      id: testCreditChargeTransaction.id,
      referenceMonth: expectedKey,
    })
  })
})

// ─── CC-23: Installment section ───────────────────────────────────────────────

describe('TransactionDrawer — CC-23: installment section', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
      }),
    })
  })

  it('shows installment toggle for EXPENSE regardless of account type (CC-35)', async () => {
    renderDrawer()
    // testAccount (RETAIL) is selected by default — toggle already shows, no CREDIT needed
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
    // Switching to the credit account keeps it showing
    const selects = screen.getAllByRole('combobox')
    await userEvent.selectOptions(selects[0], testCreditAccount.id)
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
  })

  it('shows installment toggle for EXPENSE on a non-CREDIT account (CC-35)', () => {
    renderDrawer()
    // testAccount is RETAIL — installments apply here too since CC-35
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
  })

  it('shows installment toggle for INCOME too (dassan/ui-adjustments)', async () => {
    // Set up store with only a credit account so it auto-selects
    useDataStore.setState({
      data: makeDataFile({ accounts: [testCreditAccount], categories: [testCategory] }),
    })
    renderDrawer()
    // Switch to INCOME type
    await userEvent.click(screen.getByRole('button', { name: 'transactions.income' }))
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
  })

  it('shows installment toggle when EXPENSE and only a CREDIT account is in store', () => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testCreditAccount], categories: [testCategory] }),
    })
    renderDrawer()
    // With only the credit account auto-selected and EXPENSE type, toggle appears
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
  })

  it('shows installment count field when toggle is enabled', async () => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testCreditAccount], categories: [testCategory] }),
    })
    renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.installments' })
    await userEvent.click(toggle)
    expect(screen.getByText('transactions.installmentCount')).toBeInTheDocument()
    expect(screen.getByDisplayValue('2')).toBeInTheDocument()
  })

  it('does not show installment section in edit mode', () => {
    const creditTx: Transaction = {
      id: 'tx-inst',
      accountId: testCreditAccount.id,
      categoryId: 'cat-1',
      amount: 300,
      type: 'EXPENSE',
      date: '2024-03-15',
      description: 'Compra',
      isPaid: false,
      tags: [],
      installment: { parentId: 'parent-1', currentIndex: 1, total: 3 },
    }
    renderDrawer({ transaction: creditTx })
    expect(screen.queryByText('transactions.installments')).not.toBeInTheDocument()
  })

  it('shows installment hint when toggle enabled and amount > 0', async () => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testCreditAccount], categories: [testCategory] }),
    })
    renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.installments' })
    await userEvent.click(toggle)

    // Enter an amount so the hint appears
    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '30000')

    expect(screen.getByText(/transactions\.installmentHint/i)).toBeInTheDocument()
  })

  it('calls addTransaction with installment data when enabled', async () => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testCreditAccount], categories: [testCategory] }),
    })
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()
    // Enable installment toggle
    const toggle = screen.getByRole('switch', { name: 'transactions.installments' })
    await userEvent.click(toggle)

    // Enter amount
    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '30000')

    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction).toHaveBeenCalledOnce()
    const arg = addTransaction.mock.calls[0][0] as Transaction
    expect(arg.installment).toBeDefined()
    expect(arg.installment?.total).toBe(2) // default installmentCount is 2
    expect(arg.installment?.currentIndex).toBe(1)
    expect(arg.installment?.parentId).toBeDefined()
  })

  // ─── CC-35: installments extended to non-CREDIT accounts ───────────────────

  it('calls addTransaction with installment data on a non-CREDIT (RETAIL) account', async () => {
    // testAccount (RETAIL) is first/default — no account switch needed
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.installments' })
    await userEvent.click(toggle)

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '30000')

    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction).toHaveBeenCalledOnce()
    const arg = addTransaction.mock.calls[0][0] as Transaction
    expect(arg.accountId).toBe(testAccount.id)
    expect(arg.installment?.total).toBe(2)
  })

  it('shows both installment and recurrence toggles together for EXPENSE', () => {
    renderDrawer()
    expect(screen.getByText('transactions.installments')).toBeInTheDocument()
    expect(screen.getByText('transactions.recurrence')).toBeInTheDocument()
  })

  it('enabling installments turns recurrence off, and vice versa', async () => {
    renderDrawer()
    const installmentsToggle = screen.getByRole('switch', { name: 'transactions.installments' })
    const recurrenceToggle = screen.getByRole('switch', { name: 'transactions.recurrence' })

    await userEvent.click(recurrenceToggle)
    expect(recurrenceToggle).toHaveAttribute('aria-checked', 'true')

    await userEvent.click(installmentsToggle)
    expect(installmentsToggle).toHaveAttribute('aria-checked', 'true')
    expect(recurrenceToggle).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(recurrenceToggle)
    expect(recurrenceToggle).toHaveAttribute('aria-checked', 'true')
    expect(installmentsToggle).toHaveAttribute('aria-checked', 'false')
  })

  it('offers the recurrence toggle (but not installments) for TRANSFER and saves the series', async () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, { ...testAccount, id: 'acc-2', name: 'Reserva' }],
        categories: [testCategory],
      }),
    })
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    renderDrawer()
    await userEvent.click(screen.getByRole('button', { name: 'transactions.transfer' }))
    expect(screen.queryByText('transactions.installments')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch', { name: 'transactions.recurrence' }))

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '30000')
    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.transfer/i }))

    expect(addTransaction).toHaveBeenCalledOnce()
    const arg = addTransaction.mock.calls[0][0] as Transaction
    expect(arg.type).toBe('TRANSFER')
    expect(arg.transferAccountId).toBeTruthy()
    expect(arg.recurrence).toMatchObject({ frequency: 'monthly', parentId: arg.id })
  })

  it('hides the isPaid toggle once installments are enabled on a non-CREDIT account', async () => {
    renderDrawer()
    expect(screen.getByText('transactions.isPaid')).toBeInTheDocument()

    const toggle = screen.getByRole('switch', { name: 'transactions.installments' })
    await userEvent.click(toggle)

    expect(screen.queryByText('transactions.isPaid')).not.toBeInTheDocument()
  })

  // dassan/ui-adjustments: isPaid doesn't apply to a CREDIT charge (settled via the invoice,
  // not per-transaction), but the field now stays visible-and-disabled instead of disappearing
  // — CC-35 originally hid it outright, which silently reflowed the row from 3 columns to 2
  // depending on which account was picked.
  it('shows the isPaid toggle disabled (not hidden) for a CREDIT account', async () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
      }),
    })
    renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.isPaid' })
    expect(toggle).not.toBeDisabled()

    const selects = screen.getAllByRole('combobox')
    await userEvent.selectOptions(selects[0], testCreditAccount.id)

    expect(screen.getByRole('switch', { name: 'transactions.isPaid' })).toBeDisabled()
  })

  it('does not save isPaid as true for a CREDIT account even if toggled before switching', async () => {
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
      }),
    })
    renderDrawer()

    const selects = screen.getAllByRole('combobox')
    await userEvent.selectOptions(selects[0], testCreditAccount.id)

    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '5000')
    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(addTransaction.mock.calls[0][0]).toMatchObject({ isPaid: false })
  })
})

// ─── M-81: isPaid defaults to date (past/today = on, future = off) ──────────

describe('TransactionDrawer — M-81: isPaid default follows date', () => {
  it('defaults isPaid on for a new transaction (today)', () => {
    renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.isPaid' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })

  it('turns isPaid off when the date is moved to the future', () => {
    const { container } = renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.isPaid' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')

    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 5)
    fireEvent.change(dateInput, { target: { value: formatDateLocal(futureDate) } })

    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })

  it('turns isPaid back on when the date moves from the future back to today', () => {
    const { container } = renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.isPaid' })
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement

    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 5)
    fireEvent.change(dateInput, { target: { value: formatDateLocal(futureDate) } })
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    fireEvent.change(dateInput, { target: { value: todayStr() } })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })

  it('lets the user manually re-enable isPaid on a future-dated transaction', async () => {
    const { container } = renderDrawer()
    const toggle = screen.getByRole('switch', { name: 'transactions.isPaid' })
    const dateInput = container.querySelector('input[type="date"]') as HTMLInputElement

    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + 5)
    fireEvent.change(dateInput, { target: { value: formatDateLocal(futureDate) } })
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })
})

// ─── CC-26: Installment deletion modal ───────────────────────────────────────

describe('TransactionDrawer — CC-26: installment deletion modal', () => {
  const installmentTx: Transaction = {
    id: 'tx-inst-1',
    accountId: testCreditAccount.id,
    categoryId: 'cat-1',
    amount: 100,
    type: 'EXPENSE',
    date: '2024-03-15',
    description: 'Viagem (1/3)',
    isPaid: false,
    tags: [],
    installment: { parentId: 'parent-123', currentIndex: 1, total: 3 },
  }

  const nonInstallmentTx: Transaction = {
    ...testTransaction,
    id: 'tx-regular',
  }

  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
        transactions: [installmentTx],
      }),
    })
  })

  it('shows installment delete modal when delete is clicked for installment transaction', async () => {
    renderDrawer({ transaction: installmentTx })
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))
    expect(screen.getByText('transactions.deleteInstallmentTitle')).toBeInTheDocument()
  })

  it('shows delete options with current/total and total count', async () => {
    renderDrawer({ transaction: installmentTx })
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))
    expect(screen.getByText(/transactions\.deleteOnlyThis/i)).toBeInTheDocument()
    expect(screen.getByText(/transactions\.deleteAllInstallments/i)).toBeInTheDocument()
    expect(screen.getByText(/common\.cancel/i)).toBeInTheDocument()
  })

  it('calls deleteTransaction when "delete only this" is clicked', async () => {
    const deleteTransaction = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'deleteTransaction').mockImplementation(deleteTransaction)

    render(<TransactionDrawer open={true} onClose={onClose} transaction={installmentTx} />)
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))
    await userEvent.click(screen.getByText(/transactions\.deleteOnlyThis/i))

    expect(deleteTransaction).toHaveBeenCalledWith(installmentTx.id)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('calls deleteInstallmentGroup when "delete all" is clicked', async () => {
    const deleteInstallmentGroup = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'deleteInstallmentGroup').mockImplementation(
      deleteInstallmentGroup
    )

    render(<TransactionDrawer open={true} onClose={onClose} transaction={installmentTx} />)
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))
    await userEvent.click(screen.getByText(/transactions\.deleteAllInstallments/i))

    expect(deleteInstallmentGroup).toHaveBeenCalledWith(installmentTx.installment!.parentId)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('dismisses modal when cancel is clicked', async () => {
    renderDrawer({ transaction: installmentTx })
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))
    expect(screen.getByText('transactions.deleteInstallmentTitle')).toBeInTheDocument()
    await userEvent.click(screen.getByText(/common\.cancel/i))
    expect(screen.queryByText('transactions.deleteInstallmentTitle')).not.toBeInTheDocument()
  })

  it('calls deleteTransaction directly for non-installment transaction (no modal)', async () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, testCreditAccount],
        categories: [testCategory],
        transactions: [nonInstallmentTx],
      }),
    })
    const deleteTransaction = vi.fn()
    const onClose = vi.fn()
    vi.spyOn(useDataStore.getState(), 'deleteTransaction').mockImplementation(deleteTransaction)

    render(<TransactionDrawer open={true} onClose={onClose} transaction={nonInstallmentTx} />)
    await userEvent.click(screen.getByRole('button', { name: /transactions\.deleteTransaction/i }))

    // No modal, direct deletion
    expect(screen.queryByText('transactions.deleteInstallmentTitle')).not.toBeInTheDocument()
    expect(deleteTransaction).toHaveBeenCalledWith(nonInstallmentTx.id)
    expect(onClose).toHaveBeenCalledOnce()
  })
})

// ─── M-20: auto-focus amount field on open ────────────────────────────────────

describe('TransactionDrawer — M-20: auto-focus amount field on open', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testAccount], categories: [testCategory] }),
    })
  })

  it('auto-focuses the amount input when opened in create mode', async () => {
    renderDrawer()
    await waitFor(() => {
      expect(screen.getByPlaceholderText('0,00')).toHaveFocus()
    })
  })

  it('auto-focuses the amount input when opened in edit mode', async () => {
    renderDrawer({ transaction: testTransaction })
    await waitFor(() => {
      expect(screen.getByDisplayValue('150,00')).toHaveFocus()
    })
  })
})

// ─── M-42: archived accounts ─────────────────────────────────────────────────

describe('TransactionDrawer — M-42: archived accounts', () => {
  const archivedAccount = {
    ...testAccount,
    id: 'acc-archived',
    name: 'Conta Arquivada',
    archived: true,
  }

  it('excludes an archived account from the standard account selector', () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, archivedAccount],
        categories: [testCategory],
      }),
    })
    renderDrawer()
    const [accountSelect] = screen.getAllByRole('combobox')
    const optionValues = within(accountSelect)
      .getAllByRole('option')
      .map((o) => (o as HTMLOptionElement).value)
    expect(optionValues).not.toContain('acc-archived')
    expect(optionValues).toContain('acc-1')
  })

  it('still shows an archived account as the selected option when editing a transaction bound to it', () => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, archivedAccount],
        categories: [testCategory],
      }),
    })
    renderDrawer({ transaction: { ...testTransaction, accountId: 'acc-archived' } })
    const [accountSelect] = screen.getAllByRole('combobox')
    expect(accountSelect).toHaveDisplayValue('Conta Arquivada')
  })
})

// ─── dassan/ui-adjustments: Tags dropdown — desktop panel + mobile bottom sheet ─────────────

const testTag1 = { id: 'tag-1', name: 'urgente', color: '#FF0000' }
const testTag2 = { id: 'tag-2', name: 'trabalho', color: '#00FF00' }

function mockMobileViewport() {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }))
}

describe('TransactionDrawer — Tags dropdown', () => {
  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount],
        categories: [testCategory],
        tags: [testTag1, testTag2],
      }),
    })
  })

  it('does not render the tags field when there are no tags in the vault', () => {
    useDataStore.setState({
      data: makeDataFile({ accounts: [testAccount], categories: [testCategory], tags: [] }),
    })
    renderDrawer()
    expect(screen.queryByText('transactions.tagsPlaceholder')).not.toBeInTheDocument()
  })

  it('desktop: opens a panel listing every tag and selecting one adds a chip', async () => {
    renderDrawer()
    await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))

    expect(screen.getByText('#urgente')).toBeInTheDocument()
    expect(screen.getByText('#trabalho')).toBeInTheDocument()

    await userEvent.click(screen.getByText('#urgente'))

    // Chip appears, and the picked tag drops out of the open panel's option list
    expect(screen.getAllByText('#urgente')).toHaveLength(1)
    expect(screen.getByText('#trabalho')).toBeInTheDocument()
  })

  it('desktop: shows "all selected" once every tag has been picked', async () => {
    renderDrawer()
    await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))
    await userEvent.click(screen.getByText('#urgente'))
    await userEvent.click(screen.getByText('#trabalho'))

    expect(screen.getByText('transactions.tagsAllSelected')).toBeInTheDocument()
  })

  it('removing a chip drops the tag and it is offered again the next time the panel opens', async () => {
    renderDrawer()
    await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))
    await userEvent.click(screen.getByText('#urgente'))

    await userEvent.click(screen.getByLabelText('Remover urgente'))
    expect(screen.queryByLabelText('Remover urgente')).not.toBeInTheDocument()

    await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))
    expect(screen.getByText('#urgente')).toBeInTheDocument()
  })

  describe('mobile bottom sheet', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('opens a themed bottom sheet instead of the desktop panel', async () => {
      mockMobileViewport()
      renderDrawer()
      await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))

      const sheet = screen.getByRole('group', { name: 'transactions.tags' })
      expect(within(sheet).getByText('#urgente')).toBeInTheDocument()
      expect(within(sheet).getByText('#trabalho')).toBeInTheDocument()
    })

    it('selecting a tag in the sheet adds a chip and keeps the sheet open', async () => {
      mockMobileViewport()
      renderDrawer()
      await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))
      await userEvent.click(screen.getByText('#urgente'))

      expect(screen.getAllByText('#urgente')).toHaveLength(1)
      expect(screen.getByRole('group', { name: 'transactions.tags' })).toBeInTheDocument()
    })

    it('tapping the backdrop closes the sheet', async () => {
      mockMobileViewport()
      const { container } = renderDrawer()
      await userEvent.click(screen.getByText('transactions.tagsPlaceholder'))
      expect(screen.getByRole('group', { name: 'transactions.tags' })).toBeInTheDocument()

      const backdrop = container.querySelector('.fixed.inset-0.z-40')
      expect(backdrop).not.toBeNull()
      await userEvent.click(backdrop as Element)

      expect(screen.queryByRole('group', { name: 'transactions.tags' })).not.toBeInTheDocument()
    })
  })
})

// ─── M-80: Description autocomplete ("fill from history") ─────────────────────

describe('TransactionDrawer — description autocomplete (M-80)', () => {
  const otherAccount = {
    id: 'acc-2',
    name: 'Carteira',
    type: 'RETAIL' as const,
    balance: 0,
    includeInBalance: true,
  }
  const otherCategory = {
    id: 'cat-2',
    parentId: null,
    name: 'Transporte',
    icon: 'car',
    color: '#00FF00',
    type: 'EXPENSE' as const,
  }
  const pastTx: Transaction = {
    id: 'tx-past',
    accountId: 'acc-2',
    categoryId: 'cat-2',
    amount: 42,
    type: 'EXPENSE',
    date: '2026-06-01',
    description: 'Padaria Central',
    isPaid: true,
    tags: ['tag-1'],
  }
  // B-34: an account archived after `archivedPastTx` was created — the suggestion must not
  // apply it as the new transaction's account.
  const archivedAccount = {
    id: 'acc-archived',
    name: 'Conta Antiga',
    type: 'RETAIL' as const,
    balance: 0,
    includeInBalance: true,
    archived: true,
  }
  const archivedPastTx: Transaction = {
    id: 'tx-past-archived',
    accountId: 'acc-archived',
    categoryId: 'cat-2',
    amount: 30,
    type: 'EXPENSE',
    date: '2026-05-01',
    description: 'Farmácia Velha',
    isPaid: true,
    tags: [],
  }

  beforeEach(() => {
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount, otherAccount, archivedAccount],
        categories: [testCategory, otherCategory],
        tags: [testTag1, testTag2],
        transactions: [pastTx, archivedPastTx],
      }),
    })
  })

  it('does not show suggestions before the minimum character count', async () => {
    renderDrawer()
    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'P')
    expect(screen.queryByText('Padaria Central')).not.toBeInTheDocument()
  })

  it('shows a matching suggestion with its category/account hint once past the minimum', async () => {
    renderDrawer()
    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'Pad')
    expect(screen.getByText('Padaria Central')).toBeInTheDocument()
    expect(screen.getByText('Transporte · Carteira')).toBeInTheDocument()
  })

  it('selecting a suggestion fills category, account and tags but leaves the amount untouched', async () => {
    renderDrawer()
    const amountInput = screen.getByPlaceholderText('0,00')
    await userEvent.clear(amountInput)
    await userEvent.type(amountInput, '5000') // R$ 50,00

    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'Pad')
    await userEvent.click(screen.getByText('Padaria Central'))

    expect(descInput).toHaveValue('Padaria Central')
    expect(amountInput).toHaveValue('50,00')
    expect(screen.getByText('#urgente')).toBeInTheDocument() // tag chip from the suggestion

    const [accountSelect] = screen.getAllByRole('combobox')
    expect(accountSelect).toHaveDisplayValue('Carteira')
    expect(screen.getByRole('button', { name: 'transactions.category' })).toHaveTextContent(
      'Transporte'
    )
  })

  it('B-34: selecting a suggestion whose account was archived fills category/tags but keeps the default active account', async () => {
    renderDrawer()
    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'Farm')
    await userEvent.click(screen.getByText('Farmácia Velha'))

    expect(descInput).toHaveValue('Farmácia Velha')
    const [accountSelect] = screen.getAllByRole('combobox')
    // Category still comes from the suggestion...
    expect(screen.getByRole('button', { name: 'transactions.category' })).toHaveTextContent(
      'Transporte'
    )
    // ...but the account was NOT switched to the archived one — stays on the M-42 default.
    expect(accountSelect).toHaveDisplayValue('Conta Teste')
    expect(accountSelect).not.toHaveDisplayValue('Conta Antiga')
  })

  it('does not offer suggestions in edit mode', async () => {
    renderDrawer({ transaction: testTransaction })
    const descInput = screen.getByDisplayValue('Almoço')
    await userEvent.clear(descInput)
    await userEvent.type(descInput, 'Pad')
    expect(screen.queryByText('Padaria Central')).not.toBeInTheDocument()
  })

  it('ArrowDown + Enter selects the active suggestion via keyboard', async () => {
    renderDrawer()
    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'Pad')
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(descInput).toHaveValue('Padaria Central')
  })

  it('Escape closes the dropdown without selecting anything', async () => {
    renderDrawer()
    const descInput = screen.getByPlaceholderText('transactions.descriptionPlaceholder')
    await userEvent.type(descInput, 'Pad')
    expect(screen.getByText('Padaria Central')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByText('Padaria Central')).not.toBeInTheDocument()
    expect(descInput).toHaveValue('Pad')
  })
})

// ─── M-95: original purchase date, moved here from the credit-card invoice list (M-64) ────────

describe('TransactionDrawer — original purchase date in edit mode (M-95)', () => {
  it('shows the original purchase date for installments past the 1st', () => {
    const tx: Transaction = {
      ...testTransaction,
      installment: { parentId: 'p1', currentIndex: 2, total: 3, purchaseDate: '2024-01-10' },
    }
    renderDrawer({ transaction: tx })
    expect(screen.getByText('transactions.originalPurchaseDate')).toBeInTheDocument()
  })

  it('omits it on the 1st installment (same date as the transaction itself)', () => {
    const tx: Transaction = {
      ...testTransaction,
      installment: {
        parentId: 'p1',
        currentIndex: 1,
        total: 3,
        purchaseDate: testTransaction.date,
      },
    }
    renderDrawer({ transaction: tx })
    expect(screen.queryByText('transactions.originalPurchaseDate')).not.toBeInTheDocument()
  })

  it('omits it for installments without purchaseDate (legacy data)', () => {
    const tx: Transaction = {
      ...testTransaction,
      installment: { parentId: 'p1', currentIndex: 2, total: 3 },
    }
    renderDrawer({ transaction: tx })
    expect(screen.queryByText('transactions.originalPurchaseDate')).not.toBeInTheDocument()
  })

  it('omits it for a transaction with no installment data', () => {
    renderDrawer({ transaction: testTransaction })
    expect(screen.queryByText('transactions.originalPurchaseDate')).not.toBeInTheDocument()
  })

  it('omits it in create mode', () => {
    renderDrawer()
    expect(screen.queryByText('transactions.originalPurchaseDate')).not.toBeInTheDocument()
  })

  it('passes the original purchase total (sum of the installment group) to the translation', () => {
    const tx: Transaction = {
      ...testTransaction,
      id: 'tx-2',
      amount: 123.46,
      installment: { parentId: 'p1', currentIndex: 2, total: 3, purchaseDate: '2024-01-10' },
    }
    useDataStore.setState({
      data: makeDataFile({
        accounts: [testAccount],
        categories: [testCategory],
        transactions: [
          { ...testTransaction, id: 'tx-1', amount: 123.45, installment: tx.installment },
          tx,
          { ...testTransaction, id: 'tx-3', amount: 123.45, installment: tx.installment },
        ],
      }),
    })
    renderDrawer({ transaction: tx })
    const call = translationCalls.find(([key]) => key === 'transactions.originalPurchaseDate')
    expect(call?.[1]?.amount).toEqual(expect.stringContaining('370,36'))
  })
})

describe('TransactionDrawer — copiar transação (M-110)', () => {
  const installmentTx: Transaction = {
    ...testTransaction,
    id: 'tx-inst',
    description: 'Geladeira (2/5)',
    installment: { parentId: 'p1', currentIndex: 2, total: 5 },
    createdAt: '2024-01-01T00:00:00.000Z',
  }

  it('shows the copy button only when editing', () => {
    const { unmount } = render(<TransactionDrawer open={true} onClose={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /transactions\.copyTransaction/i })).toBeNull()
    unmount()
    render(<TransactionDrawer open={true} onClose={vi.fn()} transaction={testTransaction} />)
    expect(
      screen.getByRole('button', { name: /transactions\.copyTransaction/i })
    ).toBeInTheDocument()
  })

  it('hides the copy button for CREDIT_PAYMENT', () => {
    render(
      <TransactionDrawer
        open={true}
        onClose={vi.fn()}
        transaction={{ ...testTransaction, type: 'CREDIT_PAYMENT', categoryId: '' }}
      />
    )
    expect(screen.queryByRole('button', { name: /transactions\.copyTransaction/i })).toBeNull()
  })

  it('switches to create mode keeping the values, and saves a new transaction', async () => {
    const addTransaction = vi.fn()
    const updateTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)
    vi.spyOn(useDataStore.getState(), 'updateTransaction').mockImplementation(updateTransaction)
    const onClose = vi.fn()

    render(<TransactionDrawer open={true} onClose={onClose} transaction={testTransaction} />)
    await userEvent.click(screen.getByRole('button', { name: /transactions\.copyTransaction/i }))

    expect(screen.getByDisplayValue('150,00')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Almoço')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /transactions\.deleteTransaction/i })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))

    expect(updateTransaction).not.toHaveBeenCalled()
    expect(addTransaction).toHaveBeenCalledOnce()
    const saved = addTransaction.mock.calls[0][0] as Transaction
    expect(saved.id).not.toBe(testTransaction.id)
    expect(saved).toMatchObject({
      amount: 150,
      description: 'Almoço',
      categoryId: 'cat-1',
      accountId: 'acc-1',
      date: '2024-03-15',
    })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('does not carry installment/createdAt over and strips the "(n/N)" suffix', async () => {
    const addTransaction = vi.fn()
    vi.spyOn(useDataStore.getState(), 'addTransaction').mockImplementation(addTransaction)

    render(<TransactionDrawer open={true} onClose={vi.fn()} transaction={installmentTx} />)
    await userEvent.click(screen.getByRole('button', { name: /transactions\.copyTransaction/i }))
    expect(screen.getByDisplayValue('Geladeira')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /transactions\.save\.expense/i }))
    const saved = addTransaction.mock.calls[0][0] as Transaction
    expect(saved.installment).toBeUndefined()
    expect(saved.createdAt).toBeUndefined()
    expect(saved.description).toBe('Geladeira')
  })

  it('discards the copy when the drawer is closed and reopened on the same transaction', async () => {
    const { rerender } = render(
      <TransactionDrawer open={true} onClose={vi.fn()} transaction={testTransaction} />
    )
    await userEvent.click(screen.getByRole('button', { name: /transactions\.copyTransaction/i }))
    rerender(<TransactionDrawer open={false} onClose={vi.fn()} transaction={testTransaction} />)
    rerender(<TransactionDrawer open={true} onClose={vi.fn()} transaction={testTransaction} />)
    expect(screen.getByRole('button', { name: /transactions\.saveUpdate/i })).toBeInTheDocument()
  })
})

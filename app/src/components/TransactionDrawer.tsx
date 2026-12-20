import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  X,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  Tag,
  Trash2,
  CreditCard,
  StickyNote,
  Copy,
} from 'lucide-react'
import { useDataStore } from '@/store/useDataStore'
import {
  cn,
  uuid,
  formatCurrency,
  getCurrentInvoiceBalance,
  getInvoicePeriod,
  getTxInvoicePeriod,
  invoicePeriodKey,
  parseDateLocal,
  todayStr,
  sortCategoriesHierarchical,
  filterArchivedAccounts,
  buildDescriptionIndex,
  matchDescriptionSuggestions,
} from '@/lib/utils'
import type { DescriptionSuggestion } from '@/lib/utils'
import DatePicker from '@/components/DatePicker'
import Select from '@/components/Select'
import CategorySelect from '@/components/CategorySelect'
import MobileSheet from '@/components/MobileSheet'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { Account, Transaction, TransactionType, RecurrenceFrequency } from '@/types'

// M-80: minimum characters typed before the description autocomplete opens — short queries
// (1 char) match too broadly to be useful and add noise.
const DESCRIPTION_SUGGESTION_MIN_CHARS = 2

// Localized month name for the "which invoice this payment posts to" hint below the card
// selector — capitalized to match the pt-BR/en-US visual convention (Intl returns lowercase
// for pt-BR, e.g. "outubro"). Same helper as pages/CreditCard/index.tsx's monthName.
function monthName(locale: string, month: number): string {
  const raw = new Date(2000, month, 1).toLocaleDateString(locale, { month: 'long' })
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}

// dassan/ui-adjustments: which invoice a charge/payment on a CREDIT account posts to — used
// both by the standard EXPENSE/INCOME account selector (a card purchase) and by the
// CREDIT_PAYMENT "cardToPay" selector (settling a bill). Mirrors the same rule the save logic
// relies on (Option 2: a transaction without an explicit referenceMonth defaults to
// getInvoicePeriod(tx.date, closingDay)); editing an existing one keeps showing its actual
// referenceMonth instead of recomputing from the (possibly unchanged) date field.
function computeTargetInvoicePeriod(
  account: Account | undefined,
  date: string,
  isEditMode: boolean,
  transaction: Transaction | undefined
): { year: number; month: number } | undefined {
  if (!account?.creditMetadata) return undefined
  if (isEditMode && transaction?.referenceMonth) {
    const [year, month] = transaction.referenceMonth.split('-').map(Number)
    return { year, month }
  }
  return getInvoicePeriod(date, account.creditMetadata.closingDay)
}

export interface TransactionDrawerProps {
  open: boolean
  onClose: () => void
  transaction?: Transaction
}

type TxType = TransactionType

// CC-23: installment count options, 2-480 (matches the Organizze benchmark's range,
// covers long financings such as mortgages).
const INSTALLMENT_COUNT_OPTIONS = Array.from({ length: 479 }, (_, i) => i + 2)

const TYPE_CONFIG: Record<TxType, { label: string; color: string; bg: string; btnClass: string }> =
  {
    EXPENSE: {
      label: 'transactions.expense',
      color: 'text-tertiary',
      bg: 'bg-tertiary/10',
      btnClass: 'bg-tertiary hover:brightness-110',
    },
    INCOME: {
      label: 'transactions.income',
      color: 'text-primary',
      bg: 'bg-primary/10',
      btnClass: 'bg-primary hover:brightness-110',
    },
    TRANSFER: {
      label: 'transactions.transfer',
      color: 'text-on-surface',
      bg: 'bg-surface-container-high',
      // bg-on-surface inverts to a pale mint in dark mode (see index.css .dark), which combined
      // with the footer's hardcoded text-white left this button illegible — surface-container-
      // highest/on-surface is the same body-text pairing used everywhere else, so it stays
      // legible in both themes.
      btnClass: 'bg-surface-container-highest text-on-surface hover:brightness-110',
    },
    CREDIT_PAYMENT: {
      label: 'transactions.creditPayment',
      color: 'text-on-surface',
      bg: 'bg-surface-container-high',
      btnClass: 'bg-surface-container-highest text-on-surface hover:brightness-110',
    },
  }

export default function TransactionDrawer({
  open,
  onClose,
  transaction: transactionProp,
}: TransactionDrawerProps) {
  const { t, i18n } = useTranslation()
  const isMobile = useIsMobile()
  const data = useDataStore((s) => s.data)
  const addTransaction = useDataStore((s) => s.addTransaction)
  const updateTransaction = useDataStore((s) => s.updateTransaction)
  const updateTransactionAndFollowing = useDataStore((s) => s.updateTransactionAndFollowing)
  const deleteTransaction = useDataStore((s) => s.deleteTransaction)
  const deleteInstallmentGroup = useDataStore((s) => s.deleteInstallmentGroup)
  const deleteRecurrenceFrom = useDataStore((s) => s.deleteRecurrenceFrom)

  // M-110: "Copiar" turns an edit session into a create session pre-filled from the original.
  // Nothing is persisted until the user submits — `copySource` only feeds the form defaults.
  const [copySource, setCopySource] = useState<Transaction | null>(null)
  const transaction = copySource ? undefined : transactionProp
  const prefillSource = transaction ?? copySource ?? undefined

  const isEditMode = transaction !== undefined

  // M-20: ref for auto-focusing the amount field on open
  const amountInputRef = useRef<HTMLInputElement>(null)
  const tagMenuRef = useRef<HTMLDivElement>(null)
  const [showTagMenu, setShowTagMenu] = useState(false)

  // M-80: description autocomplete ("fill from history")
  const descMenuRef = useRef<HTMLDivElement>(null)
  const [showDescSuggestions, setShowDescSuggestions] = useState(false)
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1)

  const [type, setType] = useState<TxType>('EXPENSE')
  const [amount, setAmount] = useState(0)
  const [amountStr, setAmountStr] = useState('0,00')
  const [date, setDate] = useState(todayStr())
  const [accountId, setAccountId] = useState('')
  // transferAccountId: destination for TRANSFER, or "pay from" account for CREDIT_PAYMENT
  const [transferAccountId, setTransferAccountId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [notes, setNotes] = useState('')
  const [notesExpanded, setNotesExpanded] = useState(false)
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  // ── B-10: isPaid toggle ───────────────────────────────────────────────────────
  const [isPaid, setIsPaid] = useState(false)

  // ── CC-23: Installment state ──────────────────────────────────────────────────
  const [installmentsEnabled, setInstallmentsEnabled] = useState(false)
  const [installmentCount, setInstallmentCount] = useState(2)

  // ── CC-26: Installment deletion modal state ───────────────────────────────────
  const [showInstallmentDeleteModal, setShowInstallmentDeleteModal] = useState(false)

  // ── M-35: Recurrence state ────────────────────────────────────────────────────
  const [recurrenceEnabled, setRecurrenceEnabled] = useState(false)
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceFrequency>('monthly')
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('')
  const [showRecurrenceDeleteModal, setShowRecurrenceDeleteModal] = useState(false)
  // Edição em série: payload aguardando o usuário escolher o escopo (só esta / esta e seguintes)
  const [pendingEdit, setPendingEdit] = useState<Transaction | null>(null)

  // Derived account lists for CREDIT_PAYMENT selectors
  const creditAccounts = useMemo(
    () => (data?.accounts ?? []).filter((a) => a.type === 'CREDIT'),
    [data]
  )
  const nonCreditAccounts = useMemo(
    () => (data?.accounts ?? []).filter((a) => a.type !== 'CREDIT'),
    [data]
  )
  // M-42: defaults for new transactions must pick an active (non-archived) account.
  const activeAccounts = useMemo(() => filterArchivedAccounts(data?.accounts ?? []), [data])
  const activeCreditAccounts = useMemo(
    () => filterArchivedAccounts(creditAccounts),
    [creditAccounts]
  )
  const activeNonCreditAccounts = useMemo(
    () => filterArchivedAccounts(nonCreditAccounts),
    [nonCreditAccounts]
  )

  // dassan/ui-adjustments: standard "Conta" selector — grouped into Contas/Cartões de Crédito
  // (mixing both, plain-alphabetical, made it easy to fat-finger the wrong one when a retail
  // account and a card share a similar name), alphabetical within each group.
  const accountGroupOptions = useMemo(() => {
    const byName = (a: Account, b: Account) => a.name.localeCompare(b.name, i18n.language)
    const toOption = (group: string) => (a: Account) => ({ value: a.id, label: a.name, group })
    return [
      ...filterArchivedAccounts(nonCreditAccounts, accountId)
        .slice()
        .sort(byName)
        .map(toOption(t('settings.accounts'))),
      ...filterArchivedAccounts(creditAccounts, accountId)
        .slice()
        .sort(byName)
        .map(toOption(t('settings.creditCards'))),
    ]
  }, [nonCreditAccounts, creditAccounts, accountId, i18n.language, t])

  // Derived: selected account for standard (non-CREDIT_PAYMENT) mode
  const selectedAccount = useMemo(
    () =>
      type !== 'CREDIT_PAYMENT'
        ? (data?.accounts ?? []).find((a) => a.id === accountId)
        : undefined,
    [type, accountId, data]
  )

  // M-58: move-to-invoice section — editing a charge/credit (not a payment) on a CREDIT
  // account with creditMetadata. Moved here from CC-32's inline row buttons.
  const showMoveInvoiceSection =
    isEditMode &&
    (type === 'EXPENSE' || type === 'INCOME') &&
    selectedAccount?.type === 'CREDIT' &&
    !!selectedAccount.creditMetadata

  // CC-23/CC-35: installments apply to EXPENSE on any account type (not just CREDIT) — a
  // financing booked parcela by parcela on a regular account is just as valid as a card
  // purchase; the debt engine (getTotalCommittedDebt/getDebtBreakdown, HE-08/HE-10) already
  // treats any non-LOAN account's open installments the same way.
  // dassan/ui-adjustments: extended to INCOME on user request (e.g. a receivable paid out in
  // installments) — the debt engine filters strictly on `type === 'EXPENSE'`
  // (_getOpenInstallmentGroups, lib/utils.ts), so an INCOME installment series is simply
  // invisible to it, by design: a scheduled receivable is never a liability.
  const canToggleInstallments = !isEditMode && (type === 'EXPENSE' || type === 'INCOME')

  // M-35: recurrence applies to INCOME/EXPENSE/TRANSFER on create (transfers carry
  // transferAccountId onto every occurrence — the series engine copies the whole template).
  const canToggleRecurrence =
    !isEditMode && (type === 'INCOME' || type === 'EXPENSE' || type === 'TRANSFER')

  // CC-35: both toggles always render together (side by side) when either applies — mutually
  // exclusive via auto-off-on-click instead of hiding the other's whole section.
  const showToggleRow = canToggleInstallments || canToggleRecurrence

  // CC-35: isPaid doesn't apply per-installment at creation time — each generated occurrence
  // is managed individually afterward.
  const isPaidApplicable = (type === 'INCOME' || type === 'EXPENSE') && !installmentsEnabled

  // dassan/ui-adjustments: a CREDIT charge is never "individually paid" — it's settled by a
  // separate CREDIT_PAYMENT against the invoice (getOpenCreditBalance/getInvoiceStatus, the
  // virtual-invoice engine), so `isPaid` is meaningless for it and forced to `false`
  // (handleAccountChange below). Shown disabled (greyed, always off) instead of hidden — CC-35
  // originally hid the whole field here, which made the row silently reflow from 3 columns to
  // 2 depending on which account was picked; showing it disabled keeps the layout stable and
  // makes the "not applicable" reason visible instead of just absent.
  const isPaidDisabled = type === 'EXPENSE' && selectedAccount?.type === 'CREDIT'

  // Reset or pre-fill on open — intentional setState-in-effect to initialise form fields
  useEffect(() => {
    if (open) {
      if (prefillSource) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setType(prefillSource.type)
        setAmount(prefillSource.amount)
        setAmountStr(prefillSource.amount.toFixed(2).replace('.', ','))
        setDate(prefillSource.date.slice(0, 10))
        setAccountId(prefillSource.accountId)
        setTransferAccountId(prefillSource.transferAccountId ?? '')
        setCategoryId(prefillSource.categoryId)
        // A copy is a standalone transaction: drop the "(n/N)" installment suffix.
        setDescription(
          copySource
            ? prefillSource.description.replace(/\s*\(\d+\/\d+\)\s*$/, '')
            : prefillSource.description
        )
        setNotes(prefillSource.notes ?? '')
        setNotesExpanded(Boolean(prefillSource.notes))
        setSelectedTags(prefillSource.tags)
        setIsPaid(prefillSource.isPaid)
      } else {
        setType('EXPENSE')
        setAmount(0)
        setAmountStr('0,00')
        setDate(todayStr())
        setAccountId(activeAccounts[0]?.id ?? '')
        setTransferAccountId(activeNonCreditAccounts[0]?.id ?? '')
        setCategoryId('')
        setDescription('')
        setNotes('')
        setNotesExpanded(false)
        setSelectedTags([])
        setIsPaid(true)
      }
      setInstallmentsEnabled(false)
      setInstallmentCount(2)
      setShowInstallmentDeleteModal(false)
      setPendingEdit(null)
      setRecurrenceEnabled(false)
      setRecurrenceFrequency('monthly')
      setRecurrenceEndDate('')
      setShowRecurrenceDeleteModal(false)
      setShowTagMenu(false)
      setShowDescSuggestions(false)
      setActiveSuggestionIndex(-1)
    }
  }, [open, prefillSource, copySource, data, activeAccounts, activeNonCreditAccounts])

  // M-20: auto-focus the amount field whenever the drawer opens (and after "Copiar", M-110)
  useEffect(() => {
    if (open) {
      const id = setTimeout(() => amountInputRef.current?.focus(), 0)
      return () => clearTimeout(id)
    }
  }, [open, copySource])

  // M-110: a copy never outlives the session it was started in
  useEffect(() => {
    if (!open || transactionProp === undefined) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCopySource(null)
    }
  }, [open, transactionProp])

  // Close tag menu / description suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (tagMenuRef.current && !tagMenuRef.current.contains(e.target as Node)) {
        setShowTagMenu(false)
      }
      if (descMenuRef.current && !descMenuRef.current.contains(e.target as Node)) {
        setShowDescSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // When switching type, auto-select sensible account defaults
  function handleTypeChange(newType: TxType) {
    setType(newType)
    if (newType === 'CREDIT_PAYMENT') {
      setAccountId(activeCreditAccounts[0]?.id ?? '')
      setTransferAccountId(activeNonCreditAccounts[0]?.id ?? '')
      setCategoryId('')
    } else if (newType === 'TRANSFER') {
      const first = activeNonCreditAccounts[0]?.id ?? ''
      const second = activeNonCreditAccounts[1]?.id ?? activeNonCreditAccounts[0]?.id ?? ''
      setAccountId(first)
      setTransferAccountId(second)
      setCategoryId('')
      setIsPaid(true)
    } else {
      setAccountId(activeAccounts[0]?.id ?? '')
    }
    // Reset installment + recurrence state when type changes
    setInstallmentsEnabled(false)
    setInstallmentCount(2)
    setRecurrenceEnabled(false)
    // M-80: suggestions are scoped to the current type — stale matches don't carry over
    setShowDescSuggestions(false)
    setActiveSuggestionIndex(-1)
  }

  // M-81: picking a future date defaults isPaid off (nothing to pay yet); past/today dates
  // default it back on. The user can still flip the switch manually either way afterward.
  // Only applies where the isPaid toggle is actually interactive — CREDIT purchases force it
  // off regardless of date (handleAccountChange), so leave those alone here.
  function handleDateChange(newDate: string) {
    setDate(newDate)
    if (isPaidApplicable && !isPaidDisabled) setIsPaid(newDate <= todayStr())
  }

  // Shared by the manual account Select and the description-suggestion autofill (M-80): reset
  // installment state and hide isPaid when the newly picked account is CREDIT.
  function handleAccountChange(newAccountId: string) {
    setAccountId(newAccountId)
    setInstallmentsEnabled(false)
    setInstallmentCount(2)
    const newAccount = (data?.accounts ?? []).find((a) => a.id === newAccountId)
    if (newAccount?.type === 'CREDIT') setIsPaid(false)
  }

  // M-80: fill category/account/tags from a past occurrence of the same description. Amount
  // is deliberately left untouched — it's rarely the same twice, and the amount field is the
  // first thing the user fills in anyway (auto-focused on open).
  // B-34: if the suggestion's account was archived since that past transaction, don't apply it —
  // it would silently defeat the M-42 guarantee that a new transaction always defaults to an
  // active account. Category/tags still come from the suggestion; the account keeps whatever
  // active default was already selected.
  function selectDescriptionSuggestion(s: DescriptionSuggestion) {
    setDescription(s.description)
    setCategoryId(s.categoryId)
    const suggestedAccount = (data?.accounts ?? []).find((a) => a.id === s.accountId)
    if (suggestedAccount && !suggestedAccount.archived && s.accountId !== accountId) {
      handleAccountChange(s.accountId)
    }
    setSelectedTags(s.tags)
    setShowDescSuggestions(false)
    setActiveSuggestionIndex(-1)
  }

  function handleAmountInput(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\D/g, '')
    const cents = parseInt(raw || '0', 10)
    setAmount(cents / 100)
    setAmountStr((cents / 100).toFixed(2).replace('.', ','))
  }

  function toggleTag(id: string) {
    setSelectedTags((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]))
  }

  function handleSave() {
    if (!data || amount === 0) return

    // CC-23/CC-35: Build installment metadata if applicable (create mode, EXPENSE/INCOME, any
    // account) — kept in sync with canToggleInstallments above.
    const parentId = uuid()
    const hasInstallments =
      !isEditMode &&
      installmentsEnabled &&
      installmentCount >= 2 &&
      (type === 'EXPENSE' || type === 'INCOME')

    // M-35: build recurrence metadata when enabled (create mode, INCOME/EXPENSE/TRANSFER)
    const hasRecurrence =
      !isEditMode &&
      recurrenceEnabled &&
      (type === 'INCOME' || type === 'EXPENSE' || type === 'TRANSFER')

    const txId = hasInstallments ? parentId : isEditMode ? transaction.id : uuid()

    const payload: Transaction = {
      id: txId,
      accountId: accountId || activeAccounts[0]?.id || '',
      categoryId: type === 'CREDIT_PAYMENT' ? '' : categoryId,
      amount,
      type,
      date,
      description,
      notes: notes.trim() || undefined,
      isPaid,
      tags: selectedTags,
      ...((type === 'CREDIT_PAYMENT' || type === 'TRANSFER') && transferAccountId
        ? { transferAccountId }
        : {}),
      // Preserve the invoice period a CREDIT_PAYMENT settles (Option 2) when editing it.
      ...(isEditMode && transaction.referenceMonth
        ? { referenceMonth: transaction.referenceMonth }
        : {}),
      // B-24: preserve the original creation timestamp across edits — updateTransaction
      // replaces the whole record, so without this an edit would wipe it and break
      // "recently added" ordering in Dashboard.
      ...(isEditMode && transaction.createdAt ? { createdAt: transaction.createdAt } : {}),
      ...(isEditMode && transaction.installment ? { installment: transaction.installment } : {}),
      // M-74: the drawer has no Caixinha picker, so resend the original links — otherwise the
      // whole-record replace drops them. BX-08 in the store still relinks Quadrantes on date change.
      ...(isEditMode && transaction.budgetIds ? { budgetIds: [...transaction.budgetIds] } : {}),
      ...(hasInstallments
        ? { installment: { parentId, currentIndex: 1, total: installmentCount } }
        : {}),
      // M-35: preserve recurrence when editing an occurrence; set it when creating a series.
      ...(isEditMode && transaction.recurrence ? { recurrence: transaction.recurrence } : {}),
      ...(hasRecurrence
        ? {
            recurrence: {
              frequency: recurrenceFrequency,
              parentId: txId,
              ...(recurrenceEndDate ? { endDate: recurrenceEndDate } : {}),
            },
          }
        : {}),
    }
    if (isEditMode) {
      // Parcela/recorrência com ocorrências seguintes: pergunta o escopo antes de gravar.
      const inst = transaction.installment
      const rec = transaction.recurrence
      const hasFollowers =
        (inst !== undefined || rec !== undefined) &&
        data.transactions.some((t) =>
          inst
            ? t.installment?.parentId === inst.parentId &&
              t.installment.currentIndex > inst.currentIndex
            : t.recurrence?.parentId === rec?.parentId &&
              t.id !== transaction.id &&
              t.date.slice(0, 10) > transaction.date.slice(0, 10)
        )
      if (hasFollowers) {
        setPendingEdit(payload)
        return
      }
      updateTransaction(payload)
    } else {
      addTransaction(payload)
    }
    onClose()
  }

  function handleConfirmEdit(scope: 'this' | 'following') {
    if (!pendingEdit) return
    if (scope === 'following') updateTransactionAndFollowing(pendingEdit)
    else updateTransaction(pendingEdit)
    setPendingEdit(null)
    onClose()
  }

  // CC-26 / M-35: Intercept delete for installment and recurring transactions
  function handleDelete() {
    if (!transaction) return
    if (transaction.installment) {
      setShowInstallmentDeleteModal(true)
    } else if (transaction.recurrence) {
      setShowRecurrenceDeleteModal(true)
    } else {
      deleteTransaction(transaction.id)
      onClose()
    }
  }

  function handleDeleteOnlyThis() {
    if (!transaction) return
    deleteTransaction(transaction.id)
    setShowInstallmentDeleteModal(false)
    setShowRecurrenceDeleteModal(false)
    onClose()
  }

  // M-35: delete this occurrence and all later ones in the series
  function handleDeleteThisAndFuture() {
    if (!transaction?.recurrence) return
    deleteRecurrenceFrom(transaction.recurrence.parentId, transaction.date)
    setShowRecurrenceDeleteModal(false)
    onClose()
  }

  function handleDeleteAllInstallments() {
    if (!transaction?.installment) return
    deleteInstallmentGroup(transaction.installment.parentId)
    setShowInstallmentDeleteModal(false)
    onClose()
  }

  // M-58: move a CREDIT charge/credit to the previous/next invoice by setting its
  // referenceMonth (CC-32/B-18). Real closing dates are fuzzy, so the user gets the final
  // say — moving never touches tx.date, only the invoice it posts to.
  function handleMoveInvoice(direction: -1 | 1) {
    if (!transaction || !selectedAccount?.creditMetadata) return
    const period = getTxInvoicePeriod(transaction, selectedAccount)
    let month = period.month + direction
    let year = period.year
    if (month < 1) {
      month = 12
      year -= 1
    } else if (month > 12) {
      month = 1
      year += 1
    }
    updateTransaction({ ...transaction, referenceMonth: invoicePeriodKey({ year, month }) })
    onClose()
  }

  const categories = sortCategoriesHierarchical(
    (data?.categories ?? []).filter((c) =>
      type === 'INCOME' ? c.type === 'INCOME' : c.type === 'EXPENSE'
    )
  )

  // Selected credit account (for invoice balance hint — CC-20)
  const selectedCreditAccount = useMemo(
    () => (type === 'CREDIT_PAYMENT' ? data?.accounts.find((a) => a.id === accountId) : undefined),
    [type, accountId, data]
  )

  // Which invoice this payment posts to (Option 2's referenceMonth default) — see
  // computeTargetInvoicePeriod above.
  const paymentInvoicePeriod = useMemo(
    () =>
      type === 'CREDIT_PAYMENT'
        ? computeTargetInvoicePeriod(selectedCreditAccount, date, isEditMode, transaction)
        : undefined,
    [type, selectedCreditAccount, isEditMode, transaction, date]
  )

  // Which invoice a CREDIT-account charge posts to — standard EXPENSE/INCOME account selector
  // (a card purchase/estorno), as opposed to paymentInvoicePeriod above (settling the bill).
  // Hidden during installments: each installment can land on a different invoice, so a single
  // period would be misleading — same reasoning as isPaidApplicable disabling isPaid there.
  const chargeInvoicePeriod = useMemo(
    () =>
      (type === 'EXPENSE' || type === 'INCOME') &&
      !installmentsEnabled &&
      selectedAccount?.type === 'CREDIT'
        ? computeTargetInvoicePeriod(selectedAccount, date, isEditMode, transaction)
        : undefined,
    [type, installmentsEnabled, selectedAccount, isEditMode, transaction, date]
  )

  const cfg = TYPE_CONFIG[type]

  // CC-23: Per-installment amount for hint
  const perInstallmentAmount = installmentCount >= 2 ? amount / installmentCount : 0

  // Original purchase total for the "Compra original em" hint below — not stored anywhere on the
  // installment itself, so it's rebuilt by summing every transaction in the group (parentId);
  // that sum is exact by construction (addTransaction puts the rounding remainder on the 1st
  // installment, see useDataStore.ts), and stays correct even if the user edits one installment's
  // amount later.
  const parentId = transaction?.installment?.parentId
  const originalPurchaseAmount = useMemo(
    () =>
      parentId
        ? (data?.transactions ?? []).reduce(
            (sum, t) => (t.installment?.parentId === parentId ? sum + t.amount : sum),
            0
          )
        : 0,
    [data, parentId]
  )

  // M-80: description autocomplete — create mode only (avoids surprise-overwriting an existing
  // transaction's category/account/tags while the user is just tweaking its description), and
  // scoped to the current type so a suggestion's categoryId is always valid for the visible
  // category list (EXPENSE/INCOME categories are disjoint — TRANSFER/CREDIT_PAYMENT don't have
  // one at all, and their two-account layout doesn't map onto a single "account" suggestion).
  const canSuggestDescriptions = !isEditMode && (type === 'EXPENSE' || type === 'INCOME')
  const descriptionIndex = useMemo(
    () =>
      canSuggestDescriptions
        ? buildDescriptionIndex((data?.transactions ?? []).filter((tx) => tx.type === type))
        : [],
    [canSuggestDescriptions, data, type]
  )
  const descriptionSuggestions = useMemo(
    () => matchDescriptionSuggestions(descriptionIndex, description),
    [descriptionIndex, description]
  )
  const showDescDropdown =
    showDescSuggestions &&
    description.trim().length >= DESCRIPTION_SUGGESTION_MIN_CHARS &&
    descriptionSuggestions.length > 0

  function handleDescriptionKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDescDropdown) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveSuggestionIndex((i) => (i + 1) % descriptionSuggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveSuggestionIndex((i) => (i <= 0 ? descriptionSuggestions.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeSuggestionIndex >= 0) {
      e.preventDefault()
      selectDescriptionSuggestion(descriptionSuggestions[activeSuggestionIndex])
    } else if (e.key === 'Escape') {
      setShowDescSuggestions(false)
      setActiveSuggestionIndex(-1)
    }
  }

  // dassan/ui-adjustments: shared between the standard case (paired with the account selector,
  // and with isPaidField when it applies, in a grid row) and CREDIT_PAYMENT/TRANSFER (which
  // already spend that row on two account selects, so this stays full-width below them) — same
  // JSX either way, only one instance ever mounts per render since the branches below are
  // mutually exclusive. Split out from the isPaid toggle (own variable below): together they
  // needed more width than half the drawer has once paired with the account selector — this
  // way the caller can give isPaidField just the narrow column it actually needs instead of
  // splitting the row evenly in two.
  const dateField = (
    <div>
      <label className="label text-on-surface/40 block mb-2">{t('transactions.date')}</label>
      <div className="relative">
        <Calendar
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 text-on-surface/40"
        />
        <DatePicker
          value={date}
          onChange={handleDateChange}
          className="w-full rounded-xl bg-surface-container-low py-3 pl-9 pr-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>
    </div>
  )

  // M-95: original purchase date (+ total, added later) for installments past the 1st —
  // moved here from the credit-card invoice list (M-64), which showed it inline on every row
  // regardless of whether the user cared; only relevant when reviewing a specific installment.
  // Rendered as a col-span-full grid item in the standard-case account+date row (not inside
  // dateField) so the line gets the whole drawer's width — needed to stay on one line — and a
  // tight `gap-3` from that row instead of the parent's `space-y-6` sibling spacing.
  const originalPurchaseHint = isEditMode &&
    transaction?.installment &&
    transaction.installment.purchaseDate &&
    transaction.installment.currentIndex > 1 && (
      <p className="col-span-full text-xs text-on-surface/40">
        {t('transactions.originalPurchaseDate', {
          date: parseDateLocal(transaction.installment.purchaseDate).toLocaleDateString(
            i18n.language,
            { day: '2-digit', month: '2-digit', year: 'numeric' }
          ),
          amount: formatCurrency(originalPurchaseAmount),
        })}
      </p>
    )

  // dassan/ui-adjustments: label stacked directly above its own toggle, both centered in a
  // narrow (content-width) column — same "label above control" rhythm as every other field in
  // this row, instead of a shared header spanning the whole row (whose "PAGO" text never lined
  // up with the pill below it, different widths) or a label glued inline beside the toggle
  // (didn't leave enough room for the date input once this row is squeezed to half the drawer's
  // width). Only ever rendered in the standard-case grid — CREDIT_PAYMENT/TRANSFER never have
  // isPaidApplicable true (neither type is EXPENSE nor INCOME). Disabled (not hidden) for a
  // CREDIT charge — see isPaidDisabled above for why.
  const isPaidField = isPaidApplicable && (
    <div className={cn('flex flex-col items-center shrink-0', isPaidDisabled && 'opacity-40')}>
      <label className="label text-on-surface/40 block mb-2 whitespace-nowrap">
        {t('transactions.isPaid')}
      </label>
      <button
        role="switch"
        aria-checked={isPaid && !isPaidDisabled}
        aria-label={t('transactions.isPaid')}
        disabled={isPaidDisabled}
        title={isPaidDisabled ? t('transactions.isPaidDisabledCredit') : undefined}
        onClick={() => setIsPaid((v) => !v)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          isPaidDisabled && 'cursor-not-allowed',
          isPaid && !isPaidDisabled ? 'bg-primary' : 'bg-on-surface/20'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
            isPaid && !isPaidDisabled ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  )

  // TRANSFER has no "Pago" column, so its recurrence toggle sits beside the date, looking
  // exactly like the one in the Parcelar/Repetir box of EXPENSE/INCOME (inline label + switch),
  // bottom-aligned with the date input (h-11 = the input's py-3 + text-sm line height).
  const recurrenceInDateRow = type === 'TRANSFER' && canToggleRecurrence
  const recurrenceField = recurrenceInDateRow && (
    <div className="flex h-11 items-center gap-2 self-end">
      <label className="text-sm font-medium text-on-surface">{t('transactions.recurrence')}</label>
      <button
        role="switch"
        aria-checked={recurrenceEnabled}
        aria-label={t('transactions.recurrence')}
        onClick={() => setRecurrenceEnabled((v) => !v)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          recurrenceEnabled ? 'bg-primary' : 'bg-on-surface/20'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
            recurrenceEnabled ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  )

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-50 bg-on-surface/20 backdrop-blur-sm transition-opacity duration-300',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={onClose}
      />

      {/* Sheet
          MB-04: Mobile = full-height bottom sheet (slides up from bottom, 100dvh, no gap at
                 the top — CC-35 follow-up). Desktop = right-side panel (slides in from right,
                 full height, max 480px).
          translate-y / translate-x toggled by the `open` state — responsive via Tailwind. */}
      <aside
        className={cn(
          'fixed z-50 flex flex-col bg-surface-container-low shadow-card-ambient transition-transform duration-300 ease-[var(--ease-fluid)]',
          // Mobile layout: full-height bottom sheet
          'max-sm:bottom-0 max-sm:left-0 max-sm:right-0 max-sm:h-dvh max-sm:rounded-t-2xl',
          // Desktop layout: right-side panel
          'sm:right-0 sm:top-0 sm:h-full sm:w-full sm:max-w-[480px]',
          // Animation: slide direction differs per viewport
          open
            ? 'max-sm:translate-y-0 sm:translate-x-0'
            : 'max-sm:translate-y-full sm:translate-x-full'
        )}
      >
        {/* Mobile drag handle indicator */}
        <div className="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
          <div className="h-1 w-10 rounded-full bg-on-surface/20" />
        </div>

        {/* Close — floats over the scroll area instead of reserving its own header row
            (`fixed` on <aside> already establishes the positioning context, so this needs no
            `relative` wrapper); the amount block's centered "R$" label leaves the corner clear. */}
        <button
          onClick={onClose}
          className="absolute right-4 top-3 sm:right-5 sm:top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full text-on-surface/40 hover:bg-surface-container-low transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex-1 overflow-y-auto scrollbar-hide px-6 pb-6 pt-3 sm:pt-4 space-y-6">
          {/* Amount */}
          <div className="text-center">
            <p className="label text-on-surface/40 mb-1">R$</p>
            <input
              ref={amountInputRef}
              type="text"
              inputMode="numeric"
              value={amountStr}
              onChange={handleAmountInput}
              className="w-full text-center text-4xl sm:text-5xl font-bold text-on-surface outline-none bg-transparent"
              placeholder="0,00"
            />
          </div>

          {/* Type selector — M-28: CREDIT_PAYMENT removed from tabs (payment initiated via
              "Pagar Agora" on /credit-card/:id instead). When editing an existing
              CREDIT_PAYMENT the type is fixed, so the selector is hidden entirely. */}
          {!(isEditMode && type === 'CREDIT_PAYMENT') && (
            <div className="flex rounded-2xl bg-surface-container-low p-1 gap-1">
              {(['EXPENSE', 'INCOME', 'TRANSFER'] as TxType[]).map((key) => (
                <button
                  key={key}
                  onClick={() => handleTypeChange(key)}
                  className={cn(
                    'flex-1 rounded-xl py-2 text-sm font-medium transition-all',
                    type === key
                      ? cn('bg-surface-container-high shadow-ambient', TYPE_CONFIG[key].color)
                      : 'text-on-surface/40 hover:text-on-surface/60'
                  )}
                >
                  {t(TYPE_CONFIG[key].label)}
                </button>
              ))}
            </div>
          )}

          {/* Description — M-80: autocomplete from history when creating an EXPENSE/INCOME */}
          <div className="relative" ref={descMenuRef}>
            <label className="label text-on-surface/40 block mb-2">
              {t('transactions.description')}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value)
                setActiveSuggestionIndex(-1)
                if (canSuggestDescriptions) setShowDescSuggestions(true)
              }}
              onFocus={() => canSuggestDescriptions && setShowDescSuggestions(true)}
              onKeyDown={handleDescriptionKeyDown}
              placeholder={t('transactions.descriptionPlaceholder')}
              autoComplete="off"
              className="w-full rounded-xl bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
            />
            {showDescDropdown && (
              <div
                role="listbox"
                aria-label={t('transactions.description')}
                className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-xl bg-surface-container-high border border-outline-variant shadow-ambient p-1.5"
              >
                {descriptionSuggestions.map((s, i) => {
                  const cat = (data?.categories ?? []).find((c) => c.id === s.categoryId)
                  const acc = (data?.accounts ?? []).find((a) => a.id === s.accountId)
                  return (
                    <button
                      key={s.description}
                      type="button"
                      role="option"
                      aria-selected={i === activeSuggestionIndex}
                      onClick={() => selectDescriptionSuggestion(s)}
                      className={cn(
                        'flex w-full flex-col items-start gap-0.5 rounded-xl px-4 py-2.5 text-left transition-colors hover:bg-surface-container-high',
                        i === activeSuggestionIndex && 'bg-surface-container-high'
                      )}
                    >
                      <span className="text-sm text-on-surface">{s.description}</span>
                      {(cat ?? acc) && (
                        <span className="text-xs text-on-surface/40">
                          {[cat?.name, acc?.name].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Account + Date — dassan/ui-adjustments: every account selector is paired with
              whatever else fits its row instead of sitting alone with a dead gap to the right:
              the standard case pairs account+date; CREDIT_PAYMENT/TRANSFER pair their own two
              account selects, with the date field full-width below. */}
          {type === 'CREDIT_PAYMENT' ? (
            /* ── CREDIT_PAYMENT: two-account layout ─────────────────────────── */
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Card to pay */}
                <div>
                  <label className="label text-on-surface/40 flex items-center gap-1.5 mb-2">
                    <CreditCard size={12} />
                    {t('transactions.cardToPay')}
                  </label>
                  <Select
                    value={accountId}
                    onChange={setAccountId}
                    ariaLabel={t('transactions.cardToPay')}
                    placeholder={t('common.noData')}
                    options={filterArchivedAccounts(creditAccounts, accountId).map((a) => ({
                      value: a.id,
                      label: a.name,
                    }))}
                    className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  {paymentInvoicePeriod && (
                    <p className="mt-1.5 text-xs text-on-surface/50">
                      {t('transactions.paymentInvoiceHint', {
                        month: monthName(i18n.language, paymentInvoicePeriod.month - 1),
                      })}
                    </p>
                  )}
                </div>

                {/* Pay from */}
                <div>
                  <label className="label text-on-surface/40 block mb-2">
                    {t('transactions.payFrom')}
                  </label>
                  <Select
                    value={transferAccountId}
                    onChange={setTransferAccountId}
                    ariaLabel={t('transactions.payFrom')}
                    placeholder={t('common.noData')}
                    options={filterArchivedAccounts(nonCreditAccounts, transferAccountId).map(
                      (a) => ({ value: a.id, label: a.name })
                    )}
                    className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              {dateField}
            </>
          ) : type === 'TRANSFER' ? (
            /* ── TRANSFER: origin + destination accounts ────────────────── */
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* From account */}
                <div>
                  <label className="label text-on-surface/40 block mb-2">
                    {t('transactions.transferFrom')}
                  </label>
                  <Select
                    value={accountId}
                    onChange={setAccountId}
                    ariaLabel={t('transactions.transferFrom')}
                    placeholder={t('common.noData')}
                    options={filterArchivedAccounts(nonCreditAccounts, accountId).map((a) => ({
                      value: a.id,
                      label: a.name,
                    }))}
                    className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* To account */}
                <div>
                  <label className="label text-on-surface/40 block mb-2">
                    {t('transactions.transferTo')}
                  </label>
                  <Select
                    value={transferAccountId}
                    onChange={setTransferAccountId}
                    ariaLabel={t('transactions.transferTo')}
                    placeholder={t('common.noData')}
                    options={filterArchivedAccounts(
                      nonCreditAccounts.filter((a) => a.id !== accountId),
                      transferAccountId
                    ).map((a) => ({ value: a.id, label: a.name }))}
                    className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-3">
                {dateField}
                {recurrenceField}
              </div>
            </>
          ) : (
            /* ── Standard case: account selector + date (+ Pago when it applies), side
                by side on desktop — Pago gets only the narrow column its toggle actually
                needs (grid-cols-[1fr_1fr_auto]) instead of splitting the row evenly in two,
                which left no room for the date input once Pago was in the mix. Stacks back
                to account-then-(date+pago) below sm: three fields plus a toggle just don't
                fit one row on a phone-width sheet — the `sm:contents` wrapper below makes
                that div transparent to the desktop grid (its children become direct grid
                items, landing in columns 2/3) while it's still a normal 2-col row on mobile. ── */
            <div
              className={cn(
                'grid gap-3',
                isPaidApplicable
                  ? 'grid-cols-1 sm:grid-cols-[1fr_1fr_auto]'
                  : 'grid-cols-1 sm:grid-cols-2'
              )}
            >
              <div>
                <label className="label text-on-surface/40 block mb-2">
                  {t('transactions.account')}
                </label>
                <Select
                  value={accountId}
                  onChange={handleAccountChange}
                  ariaLabel={t('transactions.account')}
                  placeholder={t('common.noData')}
                  options={accountGroupOptions}
                  className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                />
                {chargeInvoicePeriod && (
                  <p className="mt-1.5 text-xs text-on-surface/50">
                    {t('transactions.paymentInvoiceHint', {
                      month: monthName(i18n.language, chargeInvoicePeriod.month - 1),
                    })}
                  </p>
                )}
              </div>
              {isPaidApplicable ? (
                <div className="grid grid-cols-[1fr_auto] gap-3 sm:contents">
                  {dateField}
                  {isPaidField}
                </div>
              ) : (
                dateField
              )}
              {originalPurchaseHint}
            </div>
          )}

          {/* ── CC-23/CC-35: Installments + M-35: Recurrence — side-by-side toggles (any
              account type since CC-35), mutually exclusive via auto-off-on-click instead of
              hiding the other's whole section, create mode only ── */}
          {showToggleRow && (!recurrenceInDateRow || recurrenceEnabled) && (
            <div className="rounded-xl bg-surface-container-low py-3 space-y-3">
              {/* Toggle row — 2 columns when both apply, 1 when only recurrence does (INCOME).
                  dassan/ui-adjustments: no right padding here (unlike the rest of the box's
                  content, wrapped in its own px-4 below) so the recurrence toggle's justify-end
                  lands flush on the box's outer edge — the same edge the "Pago" toggle sits on
                  in the account/date row above, since neither has anything narrower boxing it
                  in. Left padding stays so the installments toggle still reads as indented. */}
              {!recurrenceInDateRow && (
                <div
                  className={cn(
                    'grid gap-4 pl-4',
                    canToggleInstallments && canToggleRecurrence ? 'grid-cols-2' : 'grid-cols-1'
                  )}
                >
                  {canToggleInstallments && (
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-on-surface">
                        {t('transactions.installments')}
                      </label>
                      <button
                        role="switch"
                        aria-label={t('transactions.installments')}
                        aria-checked={installmentsEnabled}
                        onClick={() => {
                          setInstallmentsEnabled((v) => !v)
                          if (!installmentsEnabled) {
                            setInstallmentCount(2)
                            setRecurrenceEnabled(false)
                          }
                        }}
                        className={cn(
                          'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                          installmentsEnabled ? 'bg-primary' : 'bg-on-surface/20'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                            installmentsEnabled ? 'translate-x-6' : 'translate-x-1'
                          )}
                        />
                      </button>
                    </div>
                  )}
                  {canToggleRecurrence && (
                    <div className="flex items-center justify-end gap-2">
                      <label className="text-sm font-medium text-on-surface">
                        {t('transactions.recurrence')}
                      </label>
                      <button
                        role="switch"
                        aria-label={t('transactions.recurrence')}
                        aria-checked={recurrenceEnabled}
                        onClick={() => {
                          setRecurrenceEnabled((v) => !v)
                          if (!recurrenceEnabled) setInstallmentsEnabled(false)
                        }}
                        className={cn(
                          'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                          recurrenceEnabled ? 'bg-primary' : 'bg-on-surface/20'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                            recurrenceEnabled ? 'translate-x-6' : 'translate-x-1'
                          )}
                        />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Count field + hint (installments) — own px-4 wrapper since the box itself no
                  longer pads horizontally (see toggle row above). */}
              {installmentsEnabled && (
                <div className="px-4 space-y-3">
                  <div>
                    <label className="label text-on-surface/40 block mb-2">
                      {t('transactions.installmentCount')}
                    </label>
                    <Select
                      value={String(installmentCount)}
                      onChange={(v) => setInstallmentCount(parseInt(v, 10))}
                      ariaLabel={t('transactions.installmentCount')}
                      options={INSTALLMENT_COUNT_OPTIONS.map((n) => ({
                        value: String(n),
                        label: String(n),
                      }))}
                      className="rounded-xl bg-surface-container-high py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                  {amount > 0 && (
                    <p className="text-xs text-on-surface/50">
                      {t('transactions.installmentHint', {
                        count: installmentCount,
                        value: formatCurrency(perInstallmentAmount),
                      })}
                    </p>
                  )}
                </div>
              )}

              {/* Frequency selector + end date + hint (recurrence) — same px-4 wrapper reasoning
                  as installments above. */}
              {recurrenceEnabled && (
                <div className="px-4 space-y-3">
                  <div>
                    <label className="label text-on-surface/40 block mb-2">
                      {t('transactions.recurrenceFrequency')}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['weekly', 'biweekly', 'monthly'] as const).map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => setRecurrenceFrequency(freq)}
                          className={cn(
                            'rounded-xl py-2.5 text-sm font-medium transition-colors',
                            recurrenceFrequency === freq
                              ? 'bg-primary text-white'
                              : 'bg-surface-container-high text-on-surface/60 hover:text-on-surface'
                          )}
                        >
                          {t(`transactions.recurrence_${freq}`)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional end date */}
                  <div>
                    <label className="label text-on-surface/40 block mb-2">
                      {t('transactions.recurrenceEndDate')}
                    </label>
                    <DatePicker
                      value={recurrenceEndDate}
                      min={date}
                      onChange={setRecurrenceEndDate}
                      className="w-full rounded-xl bg-surface-container-high py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>

                  <p className="text-xs text-on-surface/50">
                    {recurrenceEndDate
                      ? t('transactions.recurrenceHintEnd')
                      : t('transactions.recurrenceHintHorizon')}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Category — hidden for TRANSFER and CREDIT_PAYMENT */}
          {type !== 'TRANSFER' && type !== 'CREDIT_PAYMENT' && (
            <div>
              <label className="label text-on-surface/40 block mb-2">
                {t('transactions.category')}
              </label>
              <CategorySelect
                value={categoryId}
                onChange={setCategoryId}
                ariaLabel={t('transactions.category')}
                placeholder={t('transactions.category')}
                categories={categories}
                className="rounded-xl bg-surface-container-low py-3 px-4 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          )}

          {/* ── M-58: move charge/credit to previous/next invoice (CC-32/B-18) ── */}
          {showMoveInvoiceSection && (
            <div className="rounded-xl bg-surface-container-low px-4 py-3 flex items-center justify-between">
              <p className="text-xs text-on-surface/50">{t('creditCard.moveInvoice')}</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={t('creditCard.moveToPrevInvoice')}
                  title={t('creditCard.moveToPrevInvoice')}
                  onClick={() => handleMoveInvoice(-1)}
                  className="rounded-lg p-1.5 text-on-surface/40 hover:bg-surface-container-high hover:text-on-surface/70 transition-colors"
                >
                  <ChevronsLeft size={16} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  aria-label={t('creditCard.moveToNextInvoice')}
                  title={t('creditCard.moveToNextInvoice')}
                  onClick={() => handleMoveInvoice(1)}
                  className="rounded-lg p-1.5 text-on-surface/40 hover:bg-surface-container-high hover:text-on-surface/70 transition-colors"
                >
                  <ChevronsRight size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}

          {/* ── CC-20: current invoice balance hint for CREDIT_PAYMENT ────── */}
          {type === 'CREDIT_PAYMENT' && selectedCreditAccount?.creditMetadata && (
            <div className="rounded-xl bg-surface-container-low px-4 py-3 flex items-center justify-between">
              <p className="text-xs text-on-surface/50">{t('transactions.currentInvoice')}</p>
              <p className="text-sm font-semibold text-tertiary">
                {formatCurrency(
                  getCurrentInvoiceBalance(data?.transactions ?? [], selectedCreditAccount)
                )}
              </p>
            </div>
          )}

          {/* Tags + Notes — dassan/ui-adjustments: pushed to the bottom, below every field that
              drives the transaction's core numbers/accounting; these are secondary/optional. */}
          {(data?.tags ?? []).length > 0 && (
            <div>
              <label className="label text-on-surface/40 flex items-center gap-1 mb-2">
                <Tag size={12} />
                {t('transactions.tags')}
              </label>

              {/* Selected tags chips — dassan/ui-adjustments: shown above the trigger, since
                  the dropdown panel below it already opens downward; chips below the trigger
                  would sit between it and its own panel. */}
              {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {selectedTags.map((tagId) => {
                    const tag = (data?.tags ?? []).find((tg) => tg.id === tagId)
                    if (!tag) return null
                    return (
                      <span
                        key={tag.id}
                        className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-white"
                        style={{ backgroundColor: tag.color }}
                      >
                        #{tag.name}
                        <button
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          aria-label={`Remover ${tag.name}`}
                          className="flex items-center justify-center rounded-full hover:bg-white/20 transition-colors"
                        >
                          <X size={11} />
                        </button>
                      </span>
                    )
                  })}
                </div>
              )}

              {/* Dropdown trigger + panel */}
              <div className="relative" ref={tagMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowTagMenu((v) => !v)}
                  className="w-full flex items-center justify-between rounded-xl bg-surface-container-low py-3 px-4 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <span className="text-on-surface/40">{t('transactions.tagsPlaceholder')}</span>
                  <ChevronDown
                    size={16}
                    className={cn(
                      'text-on-surface/40 transition-transform',
                      showTagMenu && 'rotate-180'
                    )}
                  />
                </button>

                {(() => {
                  const availableTags = (data?.tags ?? []).filter(
                    (tag) => !selectedTags.includes(tag.id)
                  )
                  const tagOptions =
                    availableTags.length === 0 ? (
                      <p className="px-4 py-3 text-sm text-center text-on-surface/40">
                        {t('transactions.tagsAllSelected')}
                      </p>
                    ) : (
                      availableTags.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(tag.id)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-high transition-colors"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: tag.color }}
                          />
                          #{tag.name}
                        </button>
                      ))
                    )

                  return isMobile ? (
                    <MobileSheet
                      open={showTagMenu}
                      onClose={() => setShowTagMenu(false)}
                      role="group"
                      ariaLabel={t('transactions.tags')}
                      contentClassName="px-3 pb-2"
                    >
                      {tagOptions}
                    </MobileSheet>
                  ) : (
                    showTagMenu && (
                      <div className="absolute z-20 mt-1 w-full max-h-48 overflow-y-auto rounded-xl bg-surface-container-high border border-outline-variant shadow-ambient p-1.5">
                        {tagOptions}
                      </div>
                    )
                  )
                })()}
              </div>
            </div>
          )}

          {/* Notes — collapsed by default; expands into a short free-text field on click */}
          <div>
            {notesExpanded ? (
              <>
                <div className="mb-2 flex items-center justify-between">
                  <label className="label text-on-surface/40">{t('transactions.notes')}</label>
                  <span className="text-xs text-on-surface/40">{notes.length}/140</span>
                </div>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value.slice(0, 140))}
                  maxLength={140}
                  rows={2}
                  placeholder={t('transactions.notesPlaceholder')}
                  className="w-full resize-none rounded-xl bg-surface-container-low px-4 py-3 text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary/30"
                />
              </>
            ) : (
              <button
                type="button"
                onClick={() => setNotesExpanded(true)}
                className="flex items-center gap-1.5 text-sm text-on-surface/40 transition-colors hover:text-on-surface/70"
              >
                <StickyNote size={14} />
                {t('transactions.addNote')}
              </button>
            )}
          </div>
        </div>

        {/* Footer CTA — the sheet is a full-height overlay that paints above the bottom nav
            (both z-50, but this <aside> mounts later in AppLayout's JSX), so the footer only
            needs to clear the device's own safe area (home indicator), not the nav's height —
            M-79: the old flat max-sm:pb-20 for edit mode left a dead gap below "Remover
            Transação" once the nav-clearance rationale stopped applying. */}
        <div className="px-6 pb-8 pt-4 border-t border-surface-container-low space-y-3 max-sm:pb-[max(env(safe-area-inset-bottom),24px)]">
          {!isEditMode && (
            // Keyboard shortcut hint is meaningless on mobile (no physical Enter key) — hiding
            // it there reclaims a full line of the sheet's permanently-visible footer.
            <p className="hidden sm:block text-center text-xs text-on-surface/30">
              {t('transactions.shortcutHint')}
            </p>
          )}
          <button
            onClick={handleSave}
            disabled={amount === 0}
            className={cn(
              'w-full rounded-2xl py-4 text-sm font-semibold text-white transition-all disabled:opacity-40',
              cfg.btnClass
            )}
          >
            {isEditMode
              ? `${t('transactions.saveUpdate')} →`
              : `${t(`transactions.save.${type.toLowerCase()}`)} →`}
          </button>
          {isEditMode && (
            <div className="flex gap-3">
              {transaction.type !== 'CREDIT_PAYMENT' && (
                <button
                  onClick={() => setCopySource(transaction)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium text-on-surface/70 hover:bg-surface-container-high transition-colors"
                >
                  <Copy size={15} />
                  {t('transactions.copyTransaction')}
                </button>
              )}
              <button
                onClick={handleDelete}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium text-tertiary hover:bg-tertiary/5 transition-colors"
              >
                <Trash2 size={15} />
                {t('transactions.deleteTransaction')}
              </button>
            </div>
          )}
        </div>

        {/* ── Edição em série: escopo (só esta / esta e as seguintes) ───────── */}
        {pendingEdit && (
          <div className="absolute inset-0 z-10 flex items-end bg-on-surface/30 backdrop-blur-sm">
            <div className="w-full rounded-t-2xl bg-surface-container-low border-t border-outline-variant px-6 pb-8 pt-6 space-y-3">
              <h3 className="text-base font-semibold text-on-surface">
                {transaction?.installment
                  ? t('transactions.editInstallmentTitle')
                  : t('transactions.editRecurrenceTitle')}
              </h3>
              <button
                onClick={() => handleConfirmEdit('this')}
                className="w-full rounded-2xl border border-primary/30 py-3 text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
              >
                {t('transactions.editOnlyThis')}
              </button>
              <button
                onClick={() => handleConfirmEdit('following')}
                className="w-full rounded-2xl bg-primary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all"
              >
                {t('transactions.editThisAndFollowing')}
              </button>
              <button
                onClick={() => setPendingEdit(null)}
                className="w-full rounded-2xl py-3 text-sm font-medium text-on-surface/50 hover:bg-surface-container-low transition-colors"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}

        {/* ── CC-26: Installment deletion modal ────────────────────────────── */}
        {showInstallmentDeleteModal && transaction?.installment && (
          <div className="absolute inset-0 z-10 flex items-end bg-on-surface/30 backdrop-blur-sm">
            <div className="w-full rounded-t-2xl bg-surface-container-low border-t border-outline-variant px-6 pb-8 pt-6 space-y-3">
              <h3 className="text-base font-semibold text-on-surface">
                {t('transactions.deleteInstallmentTitle')}
              </h3>
              <button
                onClick={handleDeleteOnlyThis}
                className="w-full rounded-2xl border border-tertiary/30 py-3 text-sm font-medium text-tertiary hover:bg-tertiary/5 transition-colors"
              >
                {t('transactions.deleteOnlyThis', {
                  current: transaction.installment.currentIndex,
                  total: transaction.installment.total,
                })}
              </button>
              <button
                onClick={handleDeleteAllInstallments}
                className="w-full rounded-2xl bg-tertiary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all"
              >
                {t('transactions.deleteAllInstallments', {
                  total: transaction.installment.total,
                })}
              </button>
              <button
                onClick={() => setShowInstallmentDeleteModal(false)}
                className="w-full rounded-2xl py-3 text-sm font-medium text-on-surface/50 hover:bg-surface-container-low transition-colors"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}

        {/* ── M-35: Recurrence deletion modal ──────────────────────────────── */}
        {showRecurrenceDeleteModal && transaction?.recurrence && (
          <div className="absolute inset-0 z-10 flex items-end bg-on-surface/30 backdrop-blur-sm">
            <div className="w-full rounded-t-2xl bg-surface-container-low border-t border-outline-variant px-6 pb-8 pt-6 space-y-3">
              <h3 className="text-base font-semibold text-on-surface">
                {t('transactions.deleteRecurrenceTitle')}
              </h3>
              <button
                onClick={handleDeleteOnlyThis}
                className="w-full rounded-2xl border border-tertiary/30 py-3 text-sm font-medium text-tertiary hover:bg-tertiary/5 transition-colors"
              >
                {t('transactions.deleteRecurrenceOnlyThis')}
              </button>
              <button
                onClick={handleDeleteThisAndFuture}
                className="w-full rounded-2xl bg-tertiary py-3 text-sm font-semibold text-white hover:brightness-110 transition-all"
              >
                {t('transactions.deleteRecurrenceThisAndFuture')}
              </button>
              <button
                onClick={() => setShowRecurrenceDeleteModal(false)}
                className="w-full rounded-2xl py-3 text-sm font-medium text-on-surface/50 hover:bg-surface-container-low transition-colors"
              >
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}

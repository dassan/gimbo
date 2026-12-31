/**
 * Dados fictícios da v2 (V2-07): o cofre da persona "Ana Souza", usado em testes, E2E e capturas.
 *
 * As datas são fixas e só fazem sentido com o relógio em `ANA_TODAY`: `vi.setSystemTime()` no Vitest,
 * `openAnaSouza()` (`e2e/helpers/anaSouza.ts`) no Playwright. Os valores esperados estão conferidos
 * em `anaSouza.test.ts`; ao mudar um lançamento, atualize-os lá.
 *
 * Só importa tipos, de propósito: o Playwright carrega este arquivo sem o alias `@/`.
 */
import type { Account, Category, DataFile, Transaction } from '@/types'

export const ANA_TODAY = '2026-12-10'

/** Até onde o app mantém geradas as séries sem data final (24 meses a partir de `ANA_TODAY`). */
const SERIES_HORIZON = '2028-12-10'

export const ANA_IDS = {
  checking: 'acc-ana-corrente',
  reserve: 'acc-ana-reserva',
  investments: 'acc-ana-investimentos',
  /** Fecha dia 5, vence dia 15: em `ANA_TODAY`, a fatura de dezembro está fechada e não paga. */
  cardClosed: 'acc-ana-cartao-azul',
  /** Fecha dia 20, vence dia 28: as parcelas futuras passam do limite. */
  cardOverLimit: 'acc-ana-cartao-verde',
} as const

const CREATED_AT = '2026-10-01T09:00:00.000Z'

const accounts: Account[] = [
  {
    id: ANA_IDS.checking,
    name: 'Conta corrente',
    type: 'RETAIL',
    balance: 3000,
    includeInBalance: true,
  },
  {
    id: ANA_IDS.reserve,
    name: 'Reserva',
    type: 'SAVINGS',
    balance: 12000,
    includeInBalance: true,
    reserveMetadata: {},
  },
  // Sete dígitos: o Saldo Geral e o Patrimônio precisam caber no celular.
  {
    id: ANA_IDS.investments,
    name: 'Investimentos',
    type: 'STOCKS',
    balance: 1100000,
    includeInBalance: true,
  },
  {
    id: ANA_IDS.cardClosed,
    name: 'Cartão Azul',
    type: 'CREDIT',
    balance: 0,
    includeInBalance: false,
    creditMetadata: { limit: 8000, closingDay: 5, dueDay: 15 },
  },
  {
    id: ANA_IDS.cardOverLimit,
    name: 'Cartão Verde',
    type: 'CREDIT',
    balance: 0,
    includeInBalance: false,
    creditMetadata: { limit: 3000, closingDay: 20, dueDay: 28 },
  },
]

function category(
  id: string,
  name: string,
  icon: string,
  color: string,
  type: Category['type']
): Category {
  return { id, parentId: null, name, icon, color, type }
}

const categories: Category[] = [
  category('cat-ana-salario', 'Salário', 'briefcase', '#22C55E', 'INCOME'),
  category('cat-ana-moradia', 'Moradia', 'home', '#3B82F6', 'EXPENSE'),
  category('cat-ana-mercado', 'Mercado', 'shopping-cart', '#F59E0B', 'EXPENSE'),
  category('cat-ana-restaurante', 'Restaurante', 'utensils', '#FF8A83', 'EXPENSE'),
  category('cat-ana-transporte', 'Transporte', 'car', '#6366F1', 'EXPENSE'),
  category('cat-ana-saude', 'Saúde', 'heart', '#EC4899', 'EXPENSE'),
  category('cat-ana-compras', 'Compras', 'shopping-bag', '#8B5CF6', 'EXPENSE'),
  category('cat-ana-assinaturas', 'Assinaturas', 'tv', '#14B8A6', 'EXPENSE'),
  category('cat-ana-viagem', 'Viagem', 'plane', '#0EA5E9', 'EXPENSE'),
]

type TxInput = Omit<Transaction, 'tags' | 'isPaid'> & { isPaid?: boolean }

function tx(input: TxInput): Transaction {
  return { tags: [], isPaid: input.date <= ANA_TODAY, ...input }
}

/** Soma meses a uma data "YYYY-MM-DD". Os dias usados aqui existem em todos os meses (≤ 28). */
function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const index = y * 12 + (m - 1) + months
  const mm = String((index % 12) + 1).padStart(2, '0')
  return `${Math.floor(index / 12)}-${mm}-${String(d).padStart(2, '0')}`
}

function monthlySeries(first: TxInput, endDate?: string): Transaction[] {
  const result: Transaction[] = []
  for (let i = 0; ; i++) {
    const date = addMonths(first.date, i)
    if (date > (endDate ?? SERIES_HORIZON)) return result
    result.push(
      tx({
        ...first,
        id: i === 0 ? first.id : `${first.id}-${i + 1}`,
        date,
        recurrence: {
          frequency: 'monthly',
          parentId: first.id,
          ...(endDate ? { endDate } : {}),
        },
      })
    )
  }
}

function installments(first: TxInput, total: number): Transaction[] {
  return Array.from({ length: total }, (_, i) =>
    tx({
      ...first,
      id: i === 0 ? first.id : `${first.id}-${i + 1}`,
      date: addMonths(first.date, i),
      description: `${first.description} (${i + 1}/${total})`,
      installment: {
        parentId: first.id,
        currentIndex: i + 1,
        total,
        purchaseDate: first.date,
      },
    })
  )
}

function buildTransactions(): Transaction[] {
  const { checking, reserve, cardClosed, cardOverLimit } = ANA_IDS
  return [
    // ── Conta corrente ──
    ...monthlySeries({
      id: 'tx-ana-salario',
      accountId: checking,
      categoryId: 'cat-ana-salario',
      type: 'INCOME',
      amount: 9500,
      date: '2026-10-05',
      description: 'Salário',
    }),
    ...monthlySeries({
      id: 'tx-ana-aluguel',
      accountId: checking,
      categoryId: 'cat-ana-moradia',
      type: 'EXPENSE',
      amount: 2200,
      date: '2026-10-12',
      description: 'Aluguel',
    }),
    // Transferência não tem "pago": as ocorrências futuras só ficam fora do saldo pela data (B-45).
    ...monthlySeries(
      {
        id: 'tx-ana-guardar',
        accountId: checking,
        transferAccountId: reserve,
        categoryId: '',
        type: 'TRANSFER',
        amount: 800,
        date: '2026-10-01',
        description: 'Guardar na reserva',
      },
      '2027-06-01'
    ),
    tx({
      id: 'tx-ana-mercado',
      accountId: checking,
      categoryId: 'cat-ana-mercado',
      type: 'EXPENSE',
      amount: 412.8,
      date: '2026-12-07',
      description: 'Mercado do bairro',
    }),
    tx({
      id: 'tx-ana-luz',
      accountId: checking,
      categoryId: 'cat-ana-moradia',
      type: 'EXPENSE',
      amount: 187.45,
      date: '2026-12-15',
      description: 'Conta de luz',
    }),
    // Data futura marcada como paga: também não entra no saldo de hoje.
    tx({
      id: 'tx-ana-seguro',
      accountId: checking,
      categoryId: 'cat-ana-transporte',
      type: 'EXPENSE',
      amount: 1200,
      date: '2026-12-22',
      description: 'Seguro do carro',
      isPaid: true,
    }),

    // ── Cartão Azul: fatura de dezembro (5/11 a 4/12) fechada e não paga ──
    ...installments(
      {
        id: 'tx-ana-notebook',
        accountId: cardClosed,
        categoryId: 'cat-ana-compras',
        type: 'EXPENSE',
        amount: 500,
        date: '2026-11-08',
        description: 'Notebook',
      },
      6
    ),
    ...monthlySeries({
      id: 'tx-ana-streaming',
      accountId: cardClosed,
      categoryId: 'cat-ana-assinaturas',
      type: 'EXPENSE',
      amount: 39.9,
      date: '2026-11-20',
      description: 'Streaming',
    }),
    tx({
      id: 'tx-ana-supermercado',
      accountId: cardClosed,
      categoryId: 'cat-ana-mercado',
      type: 'EXPENSE',
      amount: 640.35,
      date: '2026-11-18',
      description: 'Supermercado',
    }),
    tx({
      id: 'tx-ana-estorno-azul',
      accountId: cardClosed,
      categoryId: 'cat-ana-compras',
      type: 'INCOME',
      amount: 120,
      date: '2026-12-02',
      description: 'Estorno de compra',
    }),
    tx({
      id: 'tx-ana-farmacia',
      accountId: cardClosed,
      categoryId: 'cat-ana-saude',
      type: 'EXPENSE',
      amount: 86.3,
      date: '2026-12-09',
      description: 'Farmácia',
    }),

    // ── Cartão Verde: fatura de novembro paga; dezembro (20/11 a 19/12) em aberto ──
    tx({
      id: 'tx-ana-restaurante',
      accountId: cardOverLimit,
      categoryId: 'cat-ana-restaurante',
      type: 'EXPENSE',
      amount: 310,
      date: '2026-11-03',
      description: 'Restaurante',
    }),
    tx({
      id: 'tx-ana-pagamento-verde',
      accountId: cardOverLimit,
      transferAccountId: checking,
      categoryId: '',
      type: 'CREDIT_PAYMENT',
      amount: 310,
      date: '2026-11-28',
      description: 'Pagamento Cartão Verde',
      referenceMonth: '2026-11',
    }),
    ...installments(
      {
        id: 'tx-ana-viagem',
        accountId: cardOverLimit,
        categoryId: 'cat-ana-viagem',
        type: 'EXPENSE',
        amount: 450,
        date: '2026-12-03',
        description: 'Passagens',
      },
      10
    ),
    tx({
      id: 'tx-ana-combustivel',
      accountId: cardOverLimit,
      categoryId: 'cat-ana-transporte',
      type: 'EXPENSE',
      amount: 230,
      date: '2026-12-06',
      description: 'Combustível',
    }),
    tx({
      id: 'tx-ana-estorno-verde',
      accountId: cardOverLimit,
      categoryId: 'cat-ana-viagem',
      type: 'INCOME',
      amount: 80,
      date: '2026-12-08',
      description: 'Estorno de taxa',
    }),
  ]
}

/** Devolve uma cópia nova a cada chamada: os testes podem alterar o resultado. */
export function buildAnaSouza(): DataFile {
  return structuredClone<DataFile>({
    schemaVersion: 22,
    user: { name: 'Ana Souza', createdAt: CREATED_AT, updatedAt: CREATED_AT },
    settings: {
      fileCreatedAt: CREATED_AT,
      fileUpdatedAt: CREATED_AT,
      auditLogRetentionLimit: 200,
      quadrantesEnabled: false,
      quadrantesInferFromHistory: false,
    },
    accounts,
    categories,
    tags: [],
    transactions: buildTransactions(),
    valuations: [
      {
        id: 'val-ana-1',
        accountId: ANA_IDS.investments,
        date: '2026-11-30',
        marketValue: 1234567.89,
      },
    ],
    auditLog: [],
    deletedIds: [],
    savedPeriods: [],
    budgets: [],
    devices: [],
    hypotheses: [],
  })
}

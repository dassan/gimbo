import { useTranslation } from 'react-i18next'
import { hiddenMoneyText, moneyParts, type MoneyKind, type MoneyTone } from '@/lib/money'
import { cn } from '@/lib/utils'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import { useValuesHidden } from '@/v2/hiddenValues'
import '@/v2/i18n'

const TONE_CLASS: Record<MoneyTone, string> = {
  'on-surface': 'text-on-surface',
  'on-surface-variant': 'text-on-surface-variant',
  primary: 'text-primary',
  secondary: 'text-secondary',
  error: 'text-error',
}

export interface MoneyProps {
  value: number
  kind?: MoneyKind
  /** Tamanho (`text-display-lg`…) e, em fundo preenchido, a cor do texto. */
  className?: string
}

/** O único componente que mostra dinheiro na v2 (design/v2/DESIGN.md §12.3). */
export function Money({ value, kind = 'balance', className }: MoneyProps) {
  const { t } = useTranslation('v2')
  const hidden = useValuesHidden()
  const currency = useWorkspaceStore((state) => state.workspace.currency)
  const locale = useWorkspaceStore((state) => state.workspace.locale)
  const base = 'whitespace-nowrap tabular-nums text-mono-md'

  if (hidden) {
    return (
      <span className={cn(base, TONE_CLASS['on-surface'], className)}>
        <span aria-hidden="true">{hiddenMoneyText(currency, locale)}</span>
        <span className="sr-only">{t('money.hidden')}</span>
      </span>
    )
  }

  const { text, tone } = moneyParts(value, kind, currency, locale)
  return <span className={cn(base, TONE_CLASS[tone], className)}>{text}</span>
}

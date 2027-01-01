import { useCallback } from 'react'
import { hiddenMoneyText, moneyParts, type MoneyKind } from '@/lib/money'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import { useValuesHidden } from '@/v2/hiddenValues'

/**
 * Valor como texto, para onde `<Money>` não cabe: eixo e dica de gráfico, título de notificação,
 * rótulo acessível. Respeita os valores ocultos.
 */
export function useMoneyText() {
  const hidden = useValuesHidden()
  const currency = useWorkspaceStore((state) => state.workspace.currency)
  const locale = useWorkspaceStore((state) => state.workspace.locale)

  return useCallback(
    (value: number, kind: MoneyKind = 'balance') =>
      hidden ? hiddenMoneyText(currency, locale) : moneyParts(value, kind, currency, locale).text,
    [hidden, currency, locale]
  )
}

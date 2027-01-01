import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { NOTICE_ACTION } from './styles'

export interface AlertProps {
  children: ReactNode
  /** A saída para o problema, com o mesmo link da faixa. */
  action?: { label: string; onClick: () => void }
}

/** Problema de uma seção, no lugar (design/v2/DESIGN.md §8.8). */
export function Alert({ children, action }: AlertProps) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl border border-error bg-error-container/40 px-4 py-2 text-body-sm lg:rounded-md"
    >
      <Icon name="error" size={15} className="text-error" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
        <span>{children}</span>
        {action && (
          <button type="button" onClick={action.onClick} className={NOTICE_ACTION}>
            {action.label}
          </button>
        )}
      </div>
    </div>
  )
}

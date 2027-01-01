import type { ReactNode } from 'react'
import { Icon } from './Icon'

export interface AlertProps {
  children: ReactNode
  /** A saída para o problema. */
  action?: ReactNode
}

/** Problema de uma seção, no lugar (design/v2/DESIGN.md §8.8). */
export function Alert({ children, action }: AlertProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-error bg-error-container/40 p-4 lg:rounded-md"
    >
      <Icon name="error" className="text-error" />
      <div className="min-w-0 flex-1 text-body-md">{children}</div>
      {action}
    </div>
  )
}

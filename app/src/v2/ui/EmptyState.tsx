import type { ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

export interface EmptyStateProps {
  icon: IconName
  title: string
  description: string
  /** **Uma** ação: criar, quando nunca houve dados; limpar filtros, quando o filtro não achou. */
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-outline-variant bg-card p-8 text-center">
      <Icon name={icon} size={56} className="text-outline-variant" />
      <h2 className="text-headline-lg">{title}</h2>
      <p className="text-body-md text-on-surface-variant">{description}</p>
      {action}
    </div>
  )
}

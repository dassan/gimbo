import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

export interface StatProps {
  label: string
  /** Em geral um `<Money>` com o tamanho: `display-lg`, `headline-lg` ou `headline-md`. */
  children: ReactNode
  support?: ReactNode
  icon?: IconName
  /** O indicador principal da Visão Geral é centralizado. */
  centered?: boolean
}

/** Indicador: micro-rótulo, valor e apoio (design/v2/DESIGN.md §7.3). */
export function Stat({ label, children, support, icon, centered = false }: StatProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', centered && 'items-center text-center')}>
      <span className="flex items-center gap-1 text-label-sm uppercase text-on-surface-variant">
        {icon && <Icon name={icon} size={15} />}
        {label}
      </span>
      <div>{children}</div>
      {support && <span className="text-body-sm text-on-surface-variant">{support}</span>}
    </div>
  )
}

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

const TONE = {
  success: 'bg-surface-variant text-primary',
  attention: 'bg-secondary-container text-on-secondary-container',
  error: 'bg-error-container text-on-error-container',
  neutral: 'bg-fill text-on-surface-variant',
  /** Contagem ao lado de um título. */
  count: 'bg-surface-container-high text-mono-sm tabular-nums text-on-surface',
}

export type BadgeTone = keyof typeof TONE

export interface BadgeProps {
  tone?: BadgeTone
  icon?: IconName
  children: ReactNode
}

export function Badge({ tone = 'neutral', icon, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-sm px-2 py-1 text-label-sm',
        TONE[tone]
      )}
    >
      {icon && <Icon name={icon} size={15} />}
      <span className="truncate">{children}</span>
    </span>
  )
}

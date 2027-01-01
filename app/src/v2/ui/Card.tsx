import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'

const VARIANT = {
  outlined: 'border border-outline-variant bg-card p-4 lg:px-6',
  /** **O** indicador da tela; no máximo um. Todo o texto de dentro passa a `on-primary`. */
  filled: 'bg-primary p-4 text-on-primary [&_*]:text-on-primary lg:px-6',
  /** Período atual, dia de hoje. */
  highlight: 'border border-primary bg-card p-4 lg:px-6',
  /** Bloco dentro de outro cartão, resumo em modal. */
  inset: 'border border-outline-variant bg-inset p-4',
}

export interface CardProps {
  variant?: keyof typeof VARIANT
  /** Com `to` ou `onClick`, o cartão inteiro vira link ou botão. */
  to?: string
  onClick?: () => void
  className?: string
  children: ReactNode
}

export function Card({ variant = 'outlined', to, onClick, className, children }: CardProps) {
  const interactive = to !== undefined || onClick !== undefined
  const classes = cn(
    // `flex-col`: um `<button>` centralizaria o conteúdo na vertical.
    'flex min-w-0 flex-col rounded-xl text-left lg:rounded-md',
    VARIANT[variant],
    interactive &&
      cn(
        'w-full p-4 transition-colors duration-100 ease-out hover:border-primary lg:p-4',
        FOCUS_RING
      ),
    className
  )

  if (to !== undefined) {
    return (
      <Link to={to} className={classes}>
        {children}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes}>
        {children}
      </button>
    )
  }
  return <div className={classes}>{children}</div>
}

export interface CardHeaderProps {
  title: string
  support?: ReactNode
  /** Total ou ação, à direita. */
  action?: ReactNode
}

export function CardHeader({ title, support, action }: CardHeaderProps) {
  return (
    <div className="mb-2 flex items-center justify-between gap-4 border-b border-outline-variant pb-2">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <h2 className="text-headline-md">{title}</h2>
        {support && <span className="text-body-sm text-on-surface-variant">{support}</span>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

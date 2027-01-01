import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'

/** Linhas separadas por divisor. */
export function List({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-outline-variant">{children}</ul>
}

export interface ListRowProps {
  /** Avatar ou bloco de data. */
  leading?: ReactNode
  title: string
  /** Metadados, unidos por ` · `. */
  meta?: (string | undefined)[]
  /** Selo de categoria, em coluna própria a partir de `sm`. */
  badge?: ReactNode
  /** Valor (`<Money>`) e situação. Nunca trunca nem quebra. */
  trailing?: ReactNode
  to?: string
  onClick?: () => void
}

export function ListRow({ leading, title, meta, badge, trailing, to, onClick }: ListRowProps) {
  const clickable = to !== undefined || onClick !== undefined
  const classes = cn(
    'flex w-full min-w-0 items-center gap-2 py-2 text-left',
    clickable && cn('rounded-sm py-4 hover:bg-hover lg:py-2', FOCUS_RING, '-outline-offset-2')
  )
  const content = (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-title-md">{title}</span>
        {meta && (
          <span className="truncate text-body-sm text-on-surface-variant">
            {meta.filter(Boolean).join(' · ')}
          </span>
        )}
      </span>
      {badge && <span className="hidden w-1/5 shrink-0 sm:flex">{badge}</span>}
      {trailing && (
        <span className="flex shrink-0 items-center justify-end gap-2 sm:min-w-36">{trailing}</span>
      )}
    </>
  )

  return (
    <li>
      {to !== undefined ? (
        <Link to={to} className={classes}>
          {content}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={classes}>
          {content}
        </button>
      ) : (
        <div className={classes}>{content}</div>
      )}
    </li>
  )
}

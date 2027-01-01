import { cn, parseDateLocal } from '@/lib/utils'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'

export interface DateBlockProps {
  /** `AAAA-MM-DD`. */
  date: string
  /** O compromisso merece atenção. */
  attention?: boolean
  /** Lista densa: 40 px. */
  dense?: boolean
}

/** Para listas que **não** estão agrupadas por dia. */
export function DateBlock({ date, attention, dense }: DateBlockProps) {
  const locale = useWorkspaceStore((state) => state.workspace.locale)
  const parsed = parseDateLocal(date)

  return (
    <time
      dateTime={date}
      className={cn(
        'flex shrink-0 flex-col items-center rounded-sm py-1',
        dense ? 'w-10' : 'w-11',
        attention ? 'bg-secondary-container text-on-secondary-container' : 'bg-fill text-on-surface'
      )}
    >
      <span className="text-title-md tabular-nums">{parsed.getDate()}</span>
      <span className="text-label-sm uppercase">
        {parsed.toLocaleDateString(locale, { month: 'short' })}
      </span>
    </time>
  )
}

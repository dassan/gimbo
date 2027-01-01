import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'
import { useRovingKeys } from './useRovingKeys'

const ACTIVE_TONE = { neutral: 'text-on-surface', primary: 'text-primary', error: 'text-error' }

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  /** Cor quando ativa: no tipo de lançamento, Despesa é `error` e os demais `primary`. */
  tone?: keyof typeof ACTIVE_TONE
}

export interface SegmentedProps<T extends string> {
  /** Nome acessível do grupo. */
  label: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  /** `tablist` quando troca de painel; `radiogroup` em escolha única de formulário. */
  role?: 'tablist' | 'radiogroup'
  className?: string
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  role = 'radiogroup',
  className,
}: SegmentedProps<T>) {
  const handleKeyDown = useRovingKeys(
    options.map((option) => option.value),
    value,
    onChange
  )

  return (
    <div
      role={role}
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex max-w-full gap-1 overflow-x-auto rounded-lg border border-outline-variant bg-inset p-1 lg:rounded-md',
        className
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            data-roving
            role={role === 'tablist' ? 'tab' : 'radio'}
            aria-selected={role === 'tablist' ? active : undefined}
            aria-checked={role === 'radiogroup' ? active : undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-9 flex-1 whitespace-nowrap rounded-sm border px-3 text-label-lg transition-colors duration-100 ease-out lg:min-h-7',
              FOCUS_RING,
              '-outline-offset-2 focus-visible:-outline-offset-2',
              active
                ? cn('border-outline-variant bg-raised', ACTIVE_TONE[option.tone ?? 'neutral'])
                : 'border-transparent text-on-surface-variant hover:bg-hover'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

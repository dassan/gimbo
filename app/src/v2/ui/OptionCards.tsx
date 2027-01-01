import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'
import { useRovingKeys } from './useRovingKeys'

export interface Option<T extends string> {
  value: T
  title: string
  badge?: ReactNode
  description?: string
  /** Motivo escrito de não poder escolher; deixa o cartão indisponível. */
  unavailable?: string
}

export interface OptionCardsProps<T extends string> {
  label: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export function OptionCards<T extends string>({
  label,
  options,
  value,
  onChange,
}: OptionCardsProps<T>) {
  const available = options.filter((option) => !option.unavailable).map((option) => option.value)
  const handleKeyDown = useRovingKeys(available, value, onChange)

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={handleKeyDown} className="grid gap-2">
      {options.map((option) => {
        const checked = option.value === value
        const disabled = option.unavailable !== undefined
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            data-roving={disabled ? undefined : true}
            aria-checked={checked}
            disabled={disabled}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-xl text-left lg:rounded-md',
              FOCUS_RING,
              // A borda de 2 px desconta 1 px do padding, para o conteúdo não pular.
              checked
                ? 'border-2 border-primary bg-card p-[15px]'
                : 'border border-outline-variant bg-card p-4 hover:border-primary',
              'disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-inset'
            )}
          >
            <span className="flex flex-wrap items-center gap-2 text-title-md">
              {option.title}
              {option.badge}
            </span>
            {(option.unavailable ?? option.description) && (
              <span className="block text-body-sm text-on-surface-variant">
                {option.unavailable ?? option.description}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

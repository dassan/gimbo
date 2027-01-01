import { useId } from 'react'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'

export interface SwitchProps {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

/** A linha inteira é a área de toque. */
export function Switch({ label, hint, checked, onChange, disabled }: SwitchProps) {
  const id = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      aria-describedby={hint ? `${id}-hint` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex min-h-11 w-full items-center justify-between gap-4 rounded-md text-left disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-8',
        FOCUS_RING
      )}
    >
      <span className="flex min-w-0 flex-col">
        <span id={`${id}-label`} className="text-label-lg">
          {label}
        </span>
        {hint && (
          <span id={`${id}-hint`} className="text-body-sm text-on-surface-variant">
            {hint}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-6 w-11 shrink-0 items-center rounded-full border px-px transition-colors duration-100 ease-out',
          checked ? 'border-primary bg-primary' : 'border-outline bg-surface-container-high'
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full transition-transform duration-100 ease-out motion-reduce:transition-none',
            checked ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-outline'
          )}
        />
      </span>
    </button>
  )
}

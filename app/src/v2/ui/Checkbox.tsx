import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import { FOCUS_RING } from './styles'

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'onChange'
> {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Checkbox({ label, checked, onChange, className, ...props }: CheckboxProps) {
  return (
    <label
      className={cn(
        'inline-flex min-h-11 items-center gap-2 text-label-lg has-[:disabled]:opacity-60 lg:min-h-6',
        className
      )}
    >
      <span className="relative flex size-4 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className={cn(
            'size-4 appearance-none rounded-sm border border-outline bg-card checked:border-primary checked:bg-primary',
            FOCUS_RING
          )}
          {...props}
        />
        {checked && (
          <Icon
            name="check"
            size={15}
            className="pointer-events-none absolute inset-0 m-auto text-on-primary"
          />
        )}
      </span>
      {label}
    </label>
  )
}

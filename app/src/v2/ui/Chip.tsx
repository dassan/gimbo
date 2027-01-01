import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from './styles'

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'> {
  /** Presente: chip de filtro (liga e desliga). Ausente: chip de sugestão (atalho). */
  pressed?: boolean
}

export function Chip({ pressed, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-label-sm transition-colors duration-100 ease-out lg:min-h-6 lg:rounded-sm lg:px-2',
        FOCUS_RING,
        pressed === undefined &&
          'bg-fill text-on-surface-variant hover:bg-surface-container-highest',
        pressed === true && 'bg-primary text-on-primary lg:bg-surface-variant lg:text-primary',
        pressed === false &&
          'border border-outline-variant bg-inset text-on-surface-variant hover:bg-hover lg:border-transparent lg:bg-transparent',
        className
      )}
      {...props}
    />
  )
}

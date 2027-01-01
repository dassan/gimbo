import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import type { IconName } from './iconNames'
import { buttonClass, type ButtonSize, type ButtonVariant } from './styles'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: IconName
  /** Enquanto presente, substitui o rótulo ("Salvando…") e bloqueia o botão. */
  loadingLabel?: string
  ref?: Ref<HTMLButtonElement>
}

export function Button({
  variant,
  size,
  icon,
  loadingLabel,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const loading = loadingLabel !== undefined
  return (
    <button
      type={type}
      className={cn(buttonClass(variant, size), className)}
      disabled={loading ? true : disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {icon && <Icon name={icon} />}
      {/* Os dois rótulos ocupam a mesma célula, para a largura não mudar ao carregar. */}
      <span className="grid">
        <span className={cn('col-start-1 row-start-1', loading && 'invisible')}>{children}</span>
        {loading && <span className="col-start-1 row-start-1">{loadingLabel}</span>}
      </span>
    </button>
  )
}

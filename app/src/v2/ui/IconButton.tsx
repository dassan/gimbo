import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import type { IconName } from './iconNames'
import { FOCUS_RING } from './styles'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconName
  /** Nome acessível, obrigatório: o ícone é decorativo. */
  label: string
  /** `sm` (28 px) em seletor de período e tabelas. No celular são sempre 44 px. */
  size?: 'sm' | 'md'
  /** Sem contorno nem fundo, para dentro de outro controle. */
  ghost?: boolean
  ref?: Ref<HTMLButtonElement>
}

export function IconButton({
  icon,
  label,
  size = 'md',
  ghost = false,
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors duration-100 ease-out hover:bg-hover hover:text-on-surface lg:rounded-md',
        size === 'sm' ? 'lg:size-7' : 'lg:size-8',
        !ghost && 'border border-outline-variant bg-card',
        FOCUS_RING,
        'disabled:cursor-not-allowed disabled:opacity-60',
        className
      )}
      {...props}
    >
      <Icon name={icon} />
    </button>
  )
}

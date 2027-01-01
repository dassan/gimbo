import { cn } from '@/lib/utils'
import type { IconName } from './iconNames'

/** design/v2/DESIGN.md §7.11: 15 em texto e selo, 18 em navegação e botão, 24 e 56. */
const SIZE_CLASS = { 15: 'text-[15px]', 18: 'text-[18px]', 24: 'text-[24px]', 56: 'text-[56px]' }

export interface IconProps {
  name: IconName
  size?: keyof typeof SIZE_CLASS
  /** Glifo preenchido: só o item ativo da barra inferior do celular. */
  filled?: boolean
  className?: string
}

/** Sempre decorativo: o rótulo acessível fica no botão ou no texto ao lado. */
export function Icon({ name, size = 18, filled = false, className }: IconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('v2-icon', SIZE_CLASS[size], className)}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  )
}

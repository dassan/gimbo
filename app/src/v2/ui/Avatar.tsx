import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

const TONE = {
  /** Perfil. */
  primary: 'bg-primary text-on-primary',
  /** Conta ou cartão em lista. */
  neutral: 'border border-outline-variant bg-fill text-on-surface',
  /** Categoria, caixinha, conta em Configurações. */
  selected: 'bg-surface-variant text-primary',
  attention: 'bg-secondary-container text-on-secondary-container',
  /** Lançamento no celular. */
  inset: 'border border-outline-variant bg-inset text-on-surface-variant',
}
const SIZE = { 32: 'size-8', 36: 'size-9', 40: 'size-10', 44: 'size-11' }
const SHAPE = { square: 'rounded-sm', rounded: 'rounded-md', circle: 'rounded-full' }

export interface AvatarProps {
  size?: keyof typeof SIZE
  shape?: keyof typeof SHAPE
  tone?: keyof typeof TONE
  icon?: IconName
  /** Emoji da caixinha, no lugar do ícone. */
  emoji?: string
  /** Iniciais, quando não há ícone nem emoji. */
  children?: ReactNode
}

/** Sempre decorativo: o nome do que ele representa está escrito ao lado. */
export function Avatar({
  size = 32,
  shape = 'square',
  tone = 'neutral',
  icon,
  emoji,
  children,
}: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center text-label-sm',
        SIZE[size],
        SHAPE[shape],
        TONE[tone]
      )}
    >
      {icon ? (
        <Icon name={icon} size={size >= 40 ? 24 : 18} />
      ) : emoji ? (
        <span className={size >= 40 ? 'text-[24px]' : 'text-[18px]'}>{emoji}</span>
      ) : (
        children
      )}
    </span>
  )
}

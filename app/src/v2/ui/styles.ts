import { cn } from '@/lib/utils'

/** Anel de foco da v2 (design/v2/DESIGN.md §9.3). `outline` para valer também em alto contraste. */
export const FOCUS_RING =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

const BUTTON_VARIANT = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container',
  secondary: 'border border-outline-variant bg-card text-on-surface hover:bg-inset',
  text: 'px-1 text-primary underline-offset-4 hover:underline',
  destructive: 'bg-error text-on-error hover:opacity-90',
  destructiveQuiet: 'text-error hover:bg-error-container hover:text-on-error-container',
}

export type ButtonVariant = keyof typeof BUTTON_VARIANT

/** `lg` é a ação principal de um painel no celular. */
export type ButtonSize = 'md' | 'lg'

/** Aparência de botão, para o que precisa ser um link (`<Link className={buttonClass()}>`). */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-label-lg transition-colors duration-100 ease-out lg:rounded-md',
    size === 'md' ? 'min-h-11 lg:min-h-9' : 'min-h-12',
    FOCUS_RING,
    BUTTON_VARIANT[variant],
    'disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-on-surface-variant disabled:opacity-60 disabled:hover:no-underline'
  )
}

/** O link de ação de um aviso (faixa e alerta). No celular, área de toque de 44 px. */
export const NOTICE_ACTION = cn(
  'min-h-11 text-label-lg underline underline-offset-4 lg:min-h-0',
  FOCUS_RING
)

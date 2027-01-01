import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import '@/v2/i18n'
import { Icon } from './Icon'
import { FOCUS_RING } from './styles'

const TONE = {
  attention: 'border-accent bg-secondary-container text-on-secondary-container',
  info: 'border-outline-variant bg-surface-variant text-on-surface',
}

export interface StripProps {
  tone: keyof typeof TONE
  children: ReactNode
  action?: { label: string; onClick: () => void }
  onDismiss?: () => void
}

/** Faixa de um estado que persiste, em largura total acima do conteúdo. */
export function Strip({ tone, children, action, onDismiss }: StripProps) {
  const { t } = useTranslation('v2')
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-x-4 border-b px-4 py-2 text-body-sm lg:px-8',
        TONE[tone]
      )}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <span>{children}</span>
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className={cn(
              'min-h-11 text-label-lg underline underline-offset-4 lg:min-h-0',
              FOCUS_RING
            )}
          >
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label={t('strip.dismiss')}
          onClick={onDismiss}
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-sm lg:size-6',
            FOCUS_RING
          )}
        >
          <Icon name="close" size={15} />
        </button>
      )}
    </div>
  )
}

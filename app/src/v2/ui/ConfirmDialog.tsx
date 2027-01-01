import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import '@/v2/i18n'
import { Button } from './Button'
import { Card } from './Card'
import { Dialog } from './Dialog'
import { Icon } from './Icon'
import type { IconName } from './iconNames'

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  /** Em forma de ação ("Excluir lançamento"). */
  title: string
  /** O botão repete o verbo do título, nunca "Sim". */
  confirmLabel: string
  /** Pergunta que cita o item. */
  question: string
  /** Resumo do item. */
  children?: ReactNode
  /** Uma linha: o que acontece com o resto. */
  consequence: string
  icon?: IconName
}

/** Confirmação destrutiva (design/v2/DESIGN.md §8.7). O foco começa em Cancelar. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  confirmLabel,
  question,
  children,
  consequence,
  icon = 'delete',
}: ConfirmDialogProps) {
  const { t } = useTranslation('v2')
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} data-autofocus>
            {t('dialog.cancel')}
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <span className="flex size-9 items-center justify-center rounded-md bg-error-container text-on-error-container">
          <Icon name={icon} />
        </span>
        <p className="text-body-md">{question}</p>
        {children && <Card variant="inset">{children}</Card>}
        <p className="text-body-sm text-on-surface-variant">{consequence}</p>
      </div>
    </Dialog>
  )
}

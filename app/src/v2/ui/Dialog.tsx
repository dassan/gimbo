import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import '@/v2/i18n'
import { IconButton } from './IconButton'
import { openLayer } from './dialogStack'

/** design/v2/DESIGN.md §8.3: confirmação, pagar fatura e lançamento. */
const WIDTH = { sm: 'lg:max-w-md', md: 'lg:max-w-xl', lg: 'lg:max-w-2xl' }

/** Quanto arrastar o cabeçalho para baixo fecha o painel do celular. */
const SWIPE_TO_CLOSE_PX = 80

export interface DialogProps {
  open: boolean
  /**
   * Pedido de fechar (botão, Esc, fundo ou arrasto). Um formulário com alterações pode confirmar
   * antes de descartar.
   */
  onClose: () => void
  title: string
  size?: keyof typeof WIDTH
  /** Ações: Cancelar e a primária, à direita. */
  footer?: ReactNode
  /** Ação extra, à esquerda do rodapé. */
  footerStart?: ReactNode
  /** Classe do corpo; o padrão é o de confirmação (24). Em formulário, `p-4`. */
  bodyClassName?: string
  children: ReactNode
}

/**
 * Modal no computador, painel que sobe da base no celular. Foco inicial no elemento marcado com
 * `data-autofocus` ou, sem ele, no primeiro focável do corpo; volta à origem ao fechar.
 */
export function Dialog({ open, ...props }: DialogProps) {
  return open ? createPortal(<DialogLayer {...props} />, document.body) : null
}

function DialogLayer({
  onClose,
  title,
  size = 'md',
  footer,
  footerStart,
  bodyClassName,
  children,
}: Omit<DialogProps, 'open'>) {
  const { t } = useTranslation('v2')
  const titleId = useId()
  const layerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const dragStart = useRef<number | null>(null)

  useEffect(() => {
    const layer = layerRef.current
    const panel = panelRef.current
    if (!layer || !panel) return
    const origin = document.activeElement
    const close = openLayer(layer)
    const focusable = 'input, select, textarea, button, a[href], [tabindex]:not([tabindex="-1"])'
    const target =
      panel.querySelector<HTMLElement>('[data-autofocus]') ??
      panel.querySelector<HTMLElement>(`[data-dialog-body] :is(${focusable})`) ??
      panel
    target.focus()
    return () => {
      close()
      if (origin instanceof HTMLElement && origin.isConnected) origin.focus()
    }
  }, [])

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    // O React propaga o evento pela árvore mesmo através do portal: só este diálogo fecha.
    event.stopPropagation()
    onClose()
  }

  function handlePointerUp(event: PointerEvent) {
    const start = dragStart.current
    dragStart.current = null
    if (start !== null && event.clientY - start > SWIPE_TO_CLOSE_PX) onClose()
  }

  return (
    <div
      ref={layerRef}
      className="fixed inset-0 z-40 flex items-end justify-center lg:items-center"
    >
      <div aria-hidden="true" className="absolute inset-0 bg-scrim" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'v2-surface-enter relative flex max-h-[88dvh] w-full flex-col rounded-t-xl border border-outline-variant bg-card text-on-surface shadow-xl outline-none lg:max-h-[90dvh] lg:rounded-xl',
          WIDTH[size]
        )}
      >
        <div
          className="shrink-0 touch-none lg:touch-auto"
          onPointerDown={(event) => {
            if (event.pointerType === 'touch') dragStart.current = event.clientY
          }}
          onPointerUp={handlePointerUp}
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-9 rounded-full bg-outline-variant lg:hidden"
          />
          <div className="flex items-center justify-between gap-4 border-b border-outline-variant px-4 py-2 lg:px-6">
            <h2 id={titleId} className="min-w-0 text-headline-md">
              {title}
            </h2>
            <IconButton icon="close" label={t('dialog.close')} onClick={onClose} ghost />
          </div>
        </div>
        <div data-dialog-body className={cn('min-h-0 overflow-y-auto p-6', bodyClassName)}>
          {children}
        </div>
        {Boolean(footer ?? footerStart) && (
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-outline-variant px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] lg:flex-row lg:items-center lg:px-6 lg:pb-4">
            {footerStart}
            <div className="flex flex-col-reverse gap-2 lg:ml-auto lg:flex-row">{footer}</div>
          </div>
        )}
      </div>
    </div>
  )
}

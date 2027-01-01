import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { dismissToast, useToastStore } from './toast'
import { FOCUS_RING } from './styles'

const DURATION_MS = 2800
const DURATION_WITH_ACTION_MS = 6000

/**
 * Onde o toast aparece; um por interface. A região `status` fica sempre montada, para o leitor de
 * tela anunciar o que entrar nela, e fora do `#root`, para valer com um diálogo aberto.
 */
export function Toaster() {
  const toast = useToastStore((state) => state.toast)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!toast || paused) return
    const duration = toast.action ? DURATION_WITH_ACTION_MS : DURATION_MS
    const timer = setTimeout(dismissToast, duration)
    return () => clearTimeout(timer)
  }, [toast, paused])

  function run() {
    toast?.action?.run()
    setPaused(false)
    dismissToast()
  }

  return createPortal(
    <div
      role="status"
      className="v2-toaster pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-50 flex justify-center lg:inset-x-auto lg:right-6 lg:bottom-6"
    >
      {toast && (
        <div
          key={toast.id}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="v2-surface-enter pointer-events-auto flex max-w-sm items-center gap-4 rounded-md border border-outline-variant bg-inverse-surface px-4 py-2 text-body-md text-inverse-on-surface shadow-md"
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={run}
              className={cn('min-h-9 shrink-0 text-label-lg text-inverse-primary', FOCUS_RING)}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>,
    document.body
  )
}

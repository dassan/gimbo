import { create } from 'zustand'

export interface Toast {
  message: string
  /** Com ação ("Ver", "Desfazer"), o toast fica mais tempo. */
  action?: { label: string; run: () => void }
}

export const useToastStore = create<{ toast: (Toast & { id: number }) | null }>(() => ({
  toast: null,
}))

let _lastId = 0

/** Resposta a uma ação do usuário. Evento do sistema vai para as notificações. */
export function showToast(toast: Toast): void {
  useToastStore.setState({ toast: { ...toast, id: ++_lastId } })
}

export function dismissToast(): void {
  useToastStore.setState({ toast: null })
}

import { create } from 'zustand'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'

/** Abaixo de `lg` vale o layout de celular (design/v2/DESIGN.md §13.5). */
const OPENED_ON_PHONE = window.matchMedia('(max-width: 1023px)').matches

interface HiddenValuesStore {
  /** O que o usuário escolheu nesta sessão; `null` enquanto vale o padrão ao abrir. */
  choice: boolean | null
  setHidden: (hidden: boolean) => void
}

export const useHiddenValuesStore = create<HiddenValuesStore>((set) => ({
  choice: null,
  setHidden: (choice) => set({ choice }),
}))

/**
 * Valores ocultos (plan/v2/PRD.md §4): preferência do aparelho, fora do sync. Sem escolha salva,
 * o app abre com os valores ocultos no celular e visíveis no computador.
 */
export function useValuesHidden(): boolean {
  const choice = useHiddenValuesStore((state) => state.choice)
  const onOpen = useWorkspaceStore((state) => state.workspace.hideValuesOnOpen)
  return choice ?? onOpen ?? OPENED_ON_PHONE
}

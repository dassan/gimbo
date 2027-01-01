import { create } from 'zustand'

/**
 * Versão nova do app esperando confirmação (M-76). Quem registra o service worker é o
 * `UpdateToast`, montado uma vez só no `App`; uma interface com aviso próprio assume a
 * apresentação com `claimed`.
 */
export const useAppUpdateStore = create<{
  /** Presente quando há versão nova; chamar atualiza e recarrega. */
  apply: (() => void) | null
  claimed: boolean
}>(() => ({ apply: null, claimed: false }))

import type { KeyboardEvent } from 'react'

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * Teclado de um grupo de escolha única (abas, opções): um só item entra na ordem do Tab e as setas
 * trocam o escolhido. Os itens são os filhos do contêiner marcados com `data-roving`.
 */
export function useRovingKeys<T extends string>(
  values: T[],
  value: T,
  onChange: (next: T) => void
) {
  return (event: KeyboardEvent<HTMLElement>) => {
    const step = STEP[event.key]
    if (!step) return
    event.preventDefault()
    const index = (values.indexOf(value) + step + values.length) % values.length
    onChange(values[index])
    event.currentTarget.querySelectorAll<HTMLElement>('[data-roving]')[index]?.focus()
  }
}

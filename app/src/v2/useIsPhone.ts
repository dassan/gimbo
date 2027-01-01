import { useSyncExternalStore } from 'react'

/** Abaixo de `lg` vale o layout de celular (design/v2/DESIGN.md §13.5). */
const QUERY = '(max-width: 1023px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** Só para quando o celular pede outra estrutura; diferença de estilo é classe `lg:`. */
export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
}

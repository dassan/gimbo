/** Diálogos abertos, do mais antigo ao que está na frente. */
const layers: HTMLElement[] = []

function apply() {
  const root = document.getElementById('root')
  if (root) root.inert = layers.length > 0
  layers.forEach((layer, index) => {
    layer.inert = index < layers.length - 1
  })
  document.body.style.overflow = layers.length > 0 ? 'hidden' : ''
  document.body.toggleAttribute('data-dialog-open', layers.length > 0)
}

/**
 * Deixa só o diálogo da frente interativo e trava a rolagem da página. Os avisos ficam fora do
 * `#root`, então continuam clicáveis. Devolve a função que fecha a camada.
 */
export function openLayer(layer: HTMLElement): () => void {
  layers.push(layer)
  apply()
  return () => {
    layers.splice(layers.indexOf(layer), 1)
    apply()
  }
}

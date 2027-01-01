import { cn } from '@/lib/utils'

const TONE = { primary: 'bg-primary', accent: 'bg-accent', error: 'bg-error' }
const HEIGHT = { 6: 'h-1.5', 8: 'h-2', 10: 'h-2.5' }

export interface ProgressBarProps {
  /** Nome acessível. O texto ao lado da barra repete o número. */
  label: string
  /** Trechos empilhados; no limite do cartão, a fatura atual e as futuras. */
  segments: { value: number; tone: keyof typeof TONE }[]
  max: number
  /** 10 no resumo de um detalhe, 8 em cartão e ranking, 6 no celular. */
  height?: keyof typeof HEIGHT
}

/** Largura de cada trecho em %. Acima de 100% a barra para no fim; o texto diz o valor real. */
function stack(segments: ProgressBarProps['segments'], max: number) {
  let used = 0
  const widths = segments.map(({ value, tone }) => {
    const width = max > 0 ? Math.min(100 - used, Math.max(0, (value / max) * 100)) : 0
    used += width
    return { width, tone }
  })
  return { widths, used }
}

export function ProgressBar({ label, segments, max, height = 8 }: ProgressBarProps) {
  const { widths, used } = stack(segments, max)

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(used)}
      className={cn(
        'flex w-full overflow-hidden rounded-full bg-surface-container-high',
        HEIGHT[height]
      )}
    >
      {widths.map(({ width, tone }, index) => (
        <span key={index} className={TONE[tone]} style={{ width: `${width}%` }} />
      ))}
    </div>
  )
}

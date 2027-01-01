import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Um bloco do esqueleto; o tamanho vem de `className`. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-fill motion-reduce:animate-none', className)}
    />
  )
}

export interface SkeletonGroupProps {
  /** Anunciado a quem não vê o esqueleto ("Carregando lançamentos"). */
  label: string
  /** Espera antes de mostrar, para carga rápida não piscar. */
  delayMs?: number
  /** A mesma grade da tela final. */
  className?: string
  children: ReactNode
}

export function SkeletonGroup({ label, delayMs = 200, className, children }: SkeletonGroupProps) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delayMs)
    return () => clearTimeout(timer)
  }, [delayMs])

  return (
    <div aria-busy="true" role="status" aria-label={label} className={className}>
      {visible && children}
    </div>
  )
}

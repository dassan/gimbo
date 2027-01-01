import { useLayoutEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { useAppShell } from '@/shell/useAppShell'
import AppShellOverlays from '@/shell/AppShellOverlays'

/**
 * Layout da interface v2 (V2-02). Ainda sem navegação própria — só o shell comum (banners de
 * backup/sync, toasts, telemetria) e a área de conteúdo, que ocupa a altura inteira da tela.
 */
export default function V2Layout() {
  const shell = useAppShell()

  // O tema da v2 fica no <html> para alcançar o fundo do `body` e o que for renderizado em portal.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.ui = 'v2'
    return () => {
      delete root.dataset.ui
    }
  }, [])

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <main className={`flex flex-1 flex-col ${shell.activeBanner ? 'pt-10' : ''}`}>
        <ErrorBoundary fallback="card">
          <Outlet />
        </ErrorBoundary>
      </main>

      <AppShellOverlays shell={shell} bannerTopClass="top-0" />
    </div>
  )
}

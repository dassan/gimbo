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

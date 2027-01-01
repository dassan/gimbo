import { useLayoutEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import DevOverlays from '@/shell/DevOverlays'
import { useAppShell } from '@/shell/useAppShell'
import ShellStrip from '@/v2/app/ShellStrip'
import { useSystemNotifications } from '@/v2/app/useSystemNotifications'
import WelcomeDialog from '@/v2/app/WelcomeDialog'
import { NotificationCenter } from '@/v2/notifications/NotificationCenter'
import { Toaster } from '@/v2/ui/Toaster'

/**
 * Layout da interface v2 (V2-02). Os avisos vêm do mesmo `useAppShell` da v1, com apresentação
 * própria (V2-11). Ainda sem navegação: o sino fica no canto até a barra lateral (V2-12).
 */
export default function V2Layout() {
  const shell = useSystemNotifications(useAppShell())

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
      <ShellStrip shell={shell} />
      <div className="relative flex flex-1 flex-col">
        <div className="absolute top-4 right-4 lg:right-8">
          <NotificationCenter placement="down" />
        </div>
        <main className="flex flex-1 flex-col">
          <ErrorBoundary fallback="card">
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {shell.showWelcome && <WelcomeDialog onClose={shell.closeWelcome} />}
      <Toaster />
      <DevOverlays shell={shell} />
    </div>
  )
}

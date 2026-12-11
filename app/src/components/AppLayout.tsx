import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useDataStore } from '@/store/useDataStore'
import Navbar from '@/components/Navbar'
import FAB from '@/components/FAB'
import TransactionDrawer from '@/components/TransactionDrawer'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import GlobalSearchModal from '@/components/GlobalSearchModal'
import { useAppShell } from '@/shell/useAppShell'
import AppShellOverlays from '@/shell/AppShellOverlays'
import type { Transaction } from '@/types'

export interface AppLayoutContext {
  openTransactionDrawer: (tx?: Transaction) => void
}

const NO_FAB_ROUTES = ['/settings']

/**
 * Layout da interface v1. O comportamento comum às interfaces (banners de backup/sync, toasts,
 * boas-vindas, telemetria) vive em `shell/` desde o V2-01 — aqui fica só o que é da v1.
 */
export default function AppLayout() {
  const shell = useAppShell()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTx, setEditingTx] = useState<Transaction | undefined>(undefined)
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()
  const data = useDataStore((s) => s.data)

  const showFAB = !NO_FAB_ROUTES.some((r) => location.pathname.startsWith(r))

  function openTransactionDrawer(tx?: Transaction) {
    setEditingTx(tx)
    setDrawerOpen(true)
  }

  function handleDrawerClose() {
    setDrawerOpen(false)
    setEditingTx(undefined)
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Navbar: desktop top bar + mobile bottom nav.
          onNewTransaction wires the bottom nav + button to the same drawer. */}
      <Navbar
        vaultName={data?.user.name}
        onNewTransaction={() => openTransactionDrawer()}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* max-sm: compensate for the full nav height (h-16 = 4rem + device safe area).
          On desktop (sm+) the bottom nav is hidden, so no padding needed. */}
      <main
        className={`flex-1 max-sm:pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0 ${
          shell.activeBanner ? 'pt-24' : 'pt-14'
        }`}
      >
        <ErrorBoundary fallback="card">
          <Outlet context={{ openTransactionDrawer } satisfies AppLayoutContext} />
        </ErrorBoundary>
      </main>

      {/* FAB: desktop only — mobile uses the + button in the bottom nav (MB-02) */}
      {showFAB && (
        <div className="hidden sm:block">
          <FAB onClick={() => openTransactionDrawer()} />
        </div>
      )}

      <TransactionDrawer open={drawerOpen} onClose={handleDrawerClose} transaction={editingTx} />

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <AppShellOverlays shell={shell} bannerTopClass="top-14" />
    </div>
  )
}

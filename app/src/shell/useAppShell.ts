import { useEffect, useState } from 'react'
import { useDataStore } from '@/store/useDataStore'
import { isDemoMode } from '@/lib/demo'
import { useTrackNavigation } from '@/hooks/useTrackNavigation'
import { usePerfMonitorToggle } from '@/hooks/usePerfMonitorToggle'
import { loadBackupDirHandle, clearBackupDirHandle } from '@/lib/backupDir'
import { isMultiDeviceEnabled } from '@/lib/cloudSync/multiDeviceMode'
import {
  initiateGoogleAuth,
  isGoogleConnected,
  googleNeedsReconnect,
} from '@/lib/cloudSync/googleAuth'

/**
 * Banner de topo ativo. No máximo um por vez: todos ocupam o mesmo slot fixo logo abaixo da
 * barra de navegação e se empilhariam quando mais de um transporte degradasse ao mesmo tempo.
 */
export type ShellBanner = 'demo' | 'backupPrompt' | 'backupDenied' | 'multiDevice' | 'google'

export interface AppShell {
  activeBanner: ShellBanner | null
  dismissBanner: () => void
  handleReconnectBackup: () => Promise<void>
  handleClearBackup: () => Promise<void>
  handleReconnectMultiDeviceSync: () => Promise<void>
  handleReconnectGoogle: () => Promise<void>
  quadrantesSuggestionFallbackCount: number | null
  dismissQuadrantesSuggestionNotice: () => void
  showWelcome: boolean
  closeWelcome: () => void
  perfMonitorOn: boolean
  togglePerfMonitor: () => void
}

/**
 * V2-01: comportamento comum a toda interface que roda com o cofre carregado (v1 em
 * `AppLayout`, v2 em `V2Layout`) — permissão da pasta de backup (BK), reconexão de sync
 * multi-dispositivo e do Google (CS-09), toast de fallback das Quadrantes (BX-12), boas-vindas,
 * telemetria de navegação (F-26) e o painel de performance (dev-only).
 *
 * Extraído do `AppLayout` para que uma interface nova não perca esses avisos sem perceber.
 * A apresentação fica em `AppShellOverlays`; este hook só guarda estado e handlers.
 */
export function useAppShell(): AppShell {
  useTrackNavigation()
  const [perfMonitorOn, togglePerfMonitor] = usePerfMonitorToggle()

  const [showWelcome, setShowWelcome] = useState(
    () =>
      localStorage.getItem('gimbo_welcome_pending') === 'true' &&
      localStorage.getItem('gimbo_welcome_dismissed') !== 'true'
  )

  const [backupPermState, setBackupPermState] = useState<'prompt' | 'denied' | null>(null)
  const [backupHandle, setBackupHandle] = useState<FileSystemDirectoryHandle | null>(null)

  useEffect(() => {
    async function checkBackupPermission() {
      const handle = await loadBackupDirHandle()
      if (!handle) return
      setBackupHandle(handle)
      const perm = await handle.queryPermission({ mode: 'readwrite' })
      if (perm === 'prompt' || perm === 'denied') setBackupPermState(perm)
    }
    void checkBackupPermission()
  }, [])

  async function handleReconnectBackup() {
    if (!backupHandle) return
    const perm = await backupHandle.requestPermission({ mode: 'readwrite' })
    if (perm === 'granted') setBackupPermState(null)
  }

  async function handleClearBackup() {
    await clearBackupDirHandle()
    setBackupHandle(null)
    setBackupPermState(null)
  }

  // Usability follow-up: multi-device sync going 'offline' is almost always a lapsed folder
  // permission (same root cause as backupPermState above) — surface the same "click to
  // reconnect" affordance instead of leaving the user to notice a stale badge in Settings.
  const [multiDeviceBannerDismissed, setMultiDeviceBannerDismissed] = useState(false)
  const syncStatus = useDataStore((s) => s.syncStatus)
  const runPeerSync = useDataStore((s) => s.runPeerSync)

  async function handleReconnectMultiDeviceSync() {
    const handle = backupHandle ?? (await loadBackupDirHandle())
    if (!handle) return
    const perm = await handle.requestPermission({ mode: 'readwrite' })
    if (perm === 'granted') await runPeerSync()
  }

  // CS-09: Google's refresh token can fail (revoked elsewhere, expired — S-15). googleAuth.ts
  // keeps the connection "configured" in that case and flags needsReconnect instead of silently
  // dropping it, so this banner can offer a one-click reconnect via the OAuth flow.
  const [googleBannerDismissed, setGoogleBannerDismissed] = useState(false)
  const googleReconnectNeeded = isGoogleConnected() && googleNeedsReconnect()

  async function handleReconnectGoogle() {
    await initiateGoogleAuth() // navigates away; Settings resumes the flow on redirect back
  }

  // F-30/BX-12: fallback toast for the Quadrantes "sugerir meta pelo histórico" config — set
  // whenever ensureQuadrantesBatch/setQuadrantesEnabled generates a batch with ≥1 slot that had
  // no history to suggest from.
  const quadrantesSuggestionFallbackCount = useDataStore((s) => s.quadrantesSuggestionFallbackCount)
  const dismissQuadrantesSuggestionNotice = useDataStore((s) => s.dismissQuadrantesSuggestionNotice)

  // Google takes priority over the shared folder since it's the transport CS-07 prefers when
  // both are configured; the backup-dir banners already cover the folder's root cause.
  let activeBanner: ShellBanner | null = null
  if (isDemoMode()) activeBanner = 'demo'
  else if (backupPermState === 'prompt') activeBanner = 'backupPrompt'
  else if (backupPermState === 'denied') activeBanner = 'backupDenied'
  else if (googleReconnectNeeded && !googleBannerDismissed) activeBanner = 'google'
  else if (isMultiDeviceEnabled() && syncStatus === 'offline' && !multiDeviceBannerDismissed)
    activeBanner = 'multiDevice'

  function dismissBanner() {
    if (activeBanner === 'backupPrompt' || activeBanner === 'backupDenied') setBackupPermState(null)
    else if (activeBanner === 'google') setGoogleBannerDismissed(true)
    else if (activeBanner === 'multiDevice') setMultiDeviceBannerDismissed(true)
  }

  return {
    activeBanner,
    dismissBanner,
    handleReconnectBackup,
    handleClearBackup,
    handleReconnectMultiDeviceSync,
    handleReconnectGoogle,
    quadrantesSuggestionFallbackCount,
    dismissQuadrantesSuggestionNotice,
    showWelcome,
    closeWelcome: () => setShowWelcome(false),
    perfMonitorOn,
    togglePerfMonitor,
  }
}

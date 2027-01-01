import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppUpdateStore } from '@/shell/appUpdate'
import type { AppShell, ShellBanner } from '@/shell/useAppShell'
import { useDataStore } from '@/store/useDataStore'
import { notify, removeNotification, useNotificationStore } from '@/v2/notifications/store'
import { bannerAction } from './bannerActions'

/**
 * Leva os eventos do sistema ao sino: lançamentos de outro dispositivo, versão nova e conexão
 * perdida (backup, pasta compartilhada ou Google Drive). A conexão perdida continua também como
 * faixa; dispensar a faixa mantém a notificação, e resolver o problema a retira.
 */
export function useSystemNotifications(shell: AppShell) {
  const navigate = useNavigate()
  const fromPeers = useDataStore((state) => state.peerNewTransactionsCount)
  const dismissPeers = useDataStore((state) => state.dismissPeerNewTransactionsNotice)
  const applyUpdate = useAppUpdateStore((state) => state.apply)
  const banner = shell.activeBanner
  const previousBanner = useRef<ShellBanner | null>(null)
  const dismissedByUser = useRef<ShellBanner | null>(null)
  const shellRef = useRef(shell)

  useEffect(() => {
    shellRef.current = shell
  })

  // A v2 apresenta o aviso de versão nova; o toast da v1 fica calado enquanto ela está montada.
  useEffect(() => {
    useAppUpdateStore.setState({ claimed: true })
    return () => useAppUpdateStore.setState({ claimed: false })
  }, [])

  useEffect(() => {
    if (!fromPeers) return
    const current = useNotificationStore.getState().items.find((item) => item.id === 'peers')
    notify({
      id: 'peers',
      icon: 'swap_horiz',
      messageKey: 'notifications.fromPeers',
      count: fromPeers + (current && !current.read ? (current.count ?? 0) : 0),
    })
    dismissPeers()
  }, [fromPeers, dismissPeers])

  useEffect(() => {
    if (!applyUpdate) return
    notify({
      id: 'update',
      icon: 'info',
      messageKey: 'notifications.update',
      action: { labelKey: 'notifications.reload', run: applyUpdate },
    })
  }, [applyUpdate])

  useEffect(() => {
    const previous = previousBanner.current
    previousBanner.current = banner
    if (previous && previous !== banner && previous !== dismissedByUser.current) {
      removeNotification(previous)
    }
    if (!banner || banner === 'demo') return
    notify({
      id: banner,
      icon: 'warning',
      messageKey: `banner.${banner}.message`,
      action: {
        labelKey: `banner.${banner}.action`,
        run: () => bannerAction(banner, shellRef.current, () => void navigate('/settings'))(),
      },
    })
  }, [banner, navigate])

  return {
    ...shell,
    dismissBanner: () => {
      dismissedByUser.current = shell.activeBanner
      shell.dismissBanner()
    },
  }
}

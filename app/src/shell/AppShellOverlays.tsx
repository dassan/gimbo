import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FlaskConical, FolderSync, ShieldAlert, X } from 'lucide-react'
import WelcomeModal from '@/components/WelcomeModal'
import PerfPanel from '@/components/PerfPanel'
import Toast from '@/components/Toast'
import PeerSyncToast from '@/components/PeerSyncToast'
import type { AppShell } from '@/shell/useAppShell'

export interface AppShellOverlaysProps {
  shell: AppShell
  /**
   * Classe Tailwind de posição vertical do banner de topo — cada interface decide onde ele
   * fica em relação à própria barra de navegação (v1: `top-14`, logo abaixo da Navbar).
   */
  bannerTopClass: string
}

const WARN_BANNER = 'bg-amber-400 text-amber-950'
const WARN_BUTTON = 'bg-amber-950/15 hover:bg-amber-950/25'

/**
 * V2-01: apresentação do `useAppShell` — banner de topo, toasts, boas-vindas e painel de
 * performance. Renderizado por qualquer layout com o cofre carregado.
 */
export default function AppShellOverlays({ shell, bannerTopClass }: AppShellOverlaysProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <>
      <ShellBanner
        shell={shell}
        topClass={bannerTopClass}
        onOpenSettings={() => void navigate('/settings')}
      />

      {shell.quadrantesSuggestionFallbackCount !== null && (
        <Toast
          message={t('budgets.suggestionFallbackToast', {
            count: shell.quadrantesSuggestionFallbackCount,
          })}
          onDismiss={shell.dismissQuadrantesSuggestionNotice}
        />
      )}

      <PeerSyncToast />

      {shell.showWelcome && <WelcomeModal onClose={shell.closeWelcome} />}

      {import.meta.env.DEV && shell.perfMonitorOn && (
        <PerfPanel onClose={shell.togglePerfMonitor} />
      )}
    </>
  )
}

interface ShellBannerProps {
  shell: AppShell
  topClass: string
  onOpenSettings: () => void
}

function ShellBanner({ shell, topClass, onOpenSettings }: ShellBannerProps) {
  const { t } = useTranslation()
  const { activeBanner } = shell
  if (!activeBanner) return null

  const base = `fixed ${topClass} left-0 right-0 z-40 flex items-center justify-center text-xs font-medium`

  if (activeBanner === 'demo') {
    return (
      <div className={`${base} gap-2 px-6 py-2.5 ${WARN_BANNER}`}>
        <FlaskConical size={14} strokeWidth={2} className="shrink-0" />
        <span>{t('demo.banner')}</span>
      </div>
    )
  }

  const config = {
    backupPrompt: {
      icon: FolderSync,
      tone: WARN_BANNER,
      button: WARN_BUTTON,
      message: t('settings.backupReconnectBanner'),
      action: t('settings.backupReconnect'),
      onAction: () => void shell.handleReconnectBackup(),
    },
    backupDenied: {
      icon: ShieldAlert,
      tone: 'bg-tertiary/90 text-white',
      button: 'bg-white/15 hover:bg-white/25',
      message: t('settings.backupDeniedBanner'),
      action: t('settings.backupClearFolder'),
      onAction: () => {
        void shell.handleClearBackup()
        onOpenSettings()
      },
    },
    // Usability follow-up: 'offline' almost always means the shared-folder permission lapsed.
    multiDevice: {
      icon: FolderSync,
      tone: WARN_BANNER,
      button: WARN_BUTTON,
      message: t('settings.multiDeviceReconnectBanner'),
      action: t('settings.multiDeviceReconnect'),
      onAction: () => void shell.handleReconnectMultiDeviceSync(),
    },
    // CS-09: Google refresh-token failure (S-15) — same "click to reconnect" affordance.
    google: {
      icon: FolderSync,
      tone: WARN_BANNER,
      button: WARN_BUTTON,
      message: t('settings.googleReconnectBanner'),
      action: t('settings.googleReconnect'),
      onAction: () => void shell.handleReconnectGoogle(),
    },
  }[activeBanner]
  const Icon = config.icon

  return (
    <div className={`${base} gap-3 px-4 py-2.5 ${config.tone}`}>
      <Icon size={14} strokeWidth={2} className="shrink-0" />
      <span className="flex-1 text-center">{config.message}</span>
      <button
        onClick={config.onAction}
        className={`rounded-md px-2.5 py-1 font-semibold transition-colors shrink-0 ${config.button}`}
      >
        {config.action}
      </button>
      <button onClick={shell.dismissBanner} className="shrink-0 hover:opacity-70">
        <X size={14} strokeWidth={2} />
      </button>
    </div>
  )
}

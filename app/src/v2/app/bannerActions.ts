import type { AppShell, ShellBanner } from '@/shell/useAppShell'

/** O que o botão de cada faixa faz. A demonstração não tem botão. */
export function bannerAction(
  banner: Exclude<ShellBanner, 'demo'>,
  shell: AppShell,
  openSettings: () => void
): () => void {
  return {
    backupPrompt: () => void shell.handleReconnectBackup(),
    backupDenied: () => {
      void shell.handleClearBackup()
      openSettings()
    },
    multiDevice: () => void shell.handleReconnectMultiDeviceSync(),
    google: () => void shell.handleReconnectGoogle(),
  }[banner]
}

import PerfPanel from '@/components/PerfPanel'
import type { AppShell } from '@/shell/useAppShell'

/** Ferramentas só de desenvolvimento, iguais em qualquer interface. */
export default function DevOverlays({ shell }: { shell: AppShell }) {
  if (!import.meta.env.DEV || !shell.perfMonitorOn) return null
  return <PerfPanel onClose={shell.togglePerfMonitor} />
}

import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { AppShell } from '@/shell/useAppShell'
import '@/v2/i18n'
import { Strip } from '@/v2/ui/Strip'
import { bannerAction } from './bannerActions'

/** A faixa do `useAppShell`, na cara da v2. */
export default function ShellStrip({ shell }: { shell: AppShell }) {
  const { t } = useTranslation('v2')
  const navigate = useNavigate()
  const banner = shell.activeBanner
  if (!banner) return null
  if (banner === 'demo') return <Strip tone="info">{t('banner.demo.message')}</Strip>

  return (
    <Strip
      tone="attention"
      action={{
        label: t(`banner.${banner}.action`),
        onClick: bannerAction(banner, shell, () => void navigate('/settings')),
      }}
      onDismiss={shell.dismissBanner}
    >
      {t(`banner.${banner}.message`)}
    </Strip>
  )
}

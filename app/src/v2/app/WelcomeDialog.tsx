import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { dismissWelcome } from '@/shell/welcome'
import '@/v2/i18n'
import { Button } from '@/v2/ui/Button'
import { Card } from '@/v2/ui/Card'
import { Checkbox } from '@/v2/ui/Checkbox'
import { Dialog } from '@/v2/ui/Dialog'

/** Boas-vindas da primeira execução, para quem chega pela v2. */
export default function WelcomeDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('v2')
  const navigate = useNavigate()
  const [dontShow, setDontShow] = useState(true)

  function leave(to?: string) {
    dismissWelcome(dontShow)
    onClose()
    if (to) void navigate(to)
  }

  return (
    <Dialog
      open
      onClose={() => leave()}
      title={t('welcome.title')}
      footer={
        <>
          <Button variant="secondary" onClick={() => leave()}>
            {t('welcome.skip')}
          </Button>
          <Button onClick={() => leave('/settings/backup')} data-autofocus>
            {t('welcome.setUpBackup')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Card variant="inset">
          <h3 className="text-title-md">{t('welcome.privacyTitle')}</h3>
          <p className="text-body-md text-on-surface-variant">{t('welcome.privacyBody')}</p>
        </Card>
        <Card variant="inset">
          <h3 className="text-title-md">{t('welcome.riskTitle')}</h3>
          <p className="text-body-md text-on-surface-variant">{t('welcome.riskBody')}</p>
          <Button
            variant="text"
            className="self-start"
            onClick={() => leave('/docs/why-browser-storage')}
          >
            {t('welcome.riskLink')}
          </Button>
        </Card>
        <Checkbox label={t('welcome.dontShow')} checked={dontShow} onChange={setDontShow} />
      </div>
    </Dialog>
  )
}

import { useTranslation } from 'react-i18next'
import Toast from '@/components/Toast'
import { useDataStore } from '@/store/useDataStore'

// M-111: avisa lançamentos que chegaram de outro dispositivo num sync automático.
export default function PeerSyncToast() {
  const { t } = useTranslation()
  const count = useDataStore((s) => s.peerNewTransactionsCount)
  const dismiss = useDataStore((s) => s.dismissPeerNewTransactionsNotice)

  if (!count) return null

  return <Toast message={t('sync.newFromPeerToast', { count })} onDismiss={dismiss} />
}

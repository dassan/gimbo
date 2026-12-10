import '@/lib/i18n'
import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PeerSyncToast from '@/components/PeerSyncToast'
import { useDataStore } from '@/store/useDataStore'

afterEach(() => {
  useDataStore.setState({ peerNewTransactionsCount: null })
})

describe('PeerSyncToast (M-111)', () => {
  it('não renderiza com contagem null', () => {
    render(<PeerSyncToast />)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('não renderiza com contagem 0', () => {
    useDataStore.setState({ peerNewTransactionsCount: 0 })
    render(<PeerSyncToast />)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('mostra o singular', () => {
    useDataStore.setState({ peerNewTransactionsCount: 1 })
    render(<PeerSyncToast />)
    expect(screen.getByRole('alert')).toHaveTextContent('1 lançamento novo de outro dispositivo')
  })

  it('mostra o plural', () => {
    useDataStore.setState({ peerNewTransactionsCount: 3 })
    render(<PeerSyncToast />)
    expect(screen.getByRole('alert')).toHaveTextContent('3 lançamentos novos de outro dispositivo')
  })

  it('dispensar zera a contagem e remove o alerta', () => {
    useDataStore.setState({ peerNewTransactionsCount: 3 })
    render(<PeerSyncToast />)
    fireEvent.click(screen.getByLabelText('dismiss'))
    expect(useDataStore.getState().peerNewTransactionsCount).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

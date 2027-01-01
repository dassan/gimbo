import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useAppUpdateStore } from '@/shell/appUpdate'
import type { AppShell } from '@/shell/useAppShell'
import { useDataStore } from '@/store/useDataStore'
import ShellStrip from '@/v2/app/ShellStrip'
import { useSystemNotifications } from '@/v2/app/useSystemNotifications'
import WelcomeDialog from '@/v2/app/WelcomeDialog'
import { NotificationCenter } from '@/v2/notifications/NotificationCenter'
import { notify, useNotificationStore } from '@/v2/notifications/store'
import { Alert } from '@/v2/ui/Alert'
import { ConfirmDialog } from '@/v2/ui/ConfirmDialog'
import { Dialog } from '@/v2/ui/Dialog'
import { Toaster } from '@/v2/ui/Toaster'
import { showToast, useToastStore } from '@/v2/ui/toast'

beforeEach(() => {
  useNotificationStore.setState({ items: [] })
  useToastStore.setState({ toast: null })
  useAppUpdateStore.setState({ apply: null, claimed: false })
  useDataStore.setState({ peerNewTransactionsCount: null })
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function shell(overrides: Partial<AppShell> = {}): AppShell {
  return {
    activeBanner: null,
    dismissBanner: vi.fn(),
    handleReconnectBackup: vi.fn(),
    handleClearBackup: vi.fn(),
    handleReconnectMultiDeviceSync: vi.fn(),
    handleReconnectGoogle: vi.fn(),
    quadrantesSuggestionFallbackCount: null,
    dismissQuadrantesSuggestionNotice: vi.fn(),
    showWelcome: false,
    closeWelcome: vi.fn(),
    perfMonitorOn: false,
    togglePerfMonitor: vi.fn(),
    ...overrides,
  }
}

describe('Dialog', () => {
  function Harness() {
    const [open, setOpen] = useState(false)
    const [confirm, setConfirm] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)}>Abrir</button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Novo lançamento">
          <input aria-label="Valor" />
          <button onClick={() => setConfirm(true)}>Excluir</button>
          <ConfirmDialog
            open={confirm}
            onClose={() => setConfirm(false)}
            onConfirm={() => setConfirm(false)}
            title="Excluir lançamento"
            confirmLabel="Excluir lançamento"
            question="Excluir?"
            consequence="Sem volta."
          >
            resumo
          </ConfirmDialog>
        </Dialog>
      </>
    )
  }

  it('foca o primeiro campo, isola a página e devolve o foco ao fechar com Esc', () => {
    const root = document.body.appendChild(document.createElement('div'))
    root.id = 'root'
    render(<Harness />, { container: root })
    const opener = screen.getByRole('button', { name: 'Abrir' })
    opener.focus()
    fireEvent.click(opener)

    expect(screen.getByRole('textbox', { name: 'Valor' })).toHaveFocus()
    expect(root.inert).toBe(true)
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Valor' }), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(root.inert).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(opener).toHaveFocus()
    root.remove()
  })

  it('com confirmação por cima, Esc fecha só ela e o foco começa em Cancelar', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const remove = screen.getByRole('button', { name: 'Excluir' })
    remove.focus()
    fireEvent.click(remove)

    const cancel = screen.getByRole('button', { name: 'Cancelar' })
    expect(cancel).toHaveFocus()

    fireEvent.keyDown(cancel, { key: 'Escape' })
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(remove).toHaveFocus()
  })

  it('fecha pelo fundo, pelo botão e arrastando o cabeçalho para baixo', () => {
    const onClose = vi.fn()
    render(
      <Dialog open onClose={onClose} title="Filtros">
        conteúdo
      </Dialog>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(document.querySelector('.bg-scrim')!)
    expect(onClose).toHaveBeenCalledTimes(2)

    const header = screen.getByRole('heading', { name: 'Filtros' })
    // O jsdom não tem PointerEvent: sem ele, `pointerType` e `clientY` não chegariam.
    const touch = (type: string, clientY: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientY })
      Object.defineProperty(event, 'pointerType', { value: 'touch' })
      fireEvent(header, event)
    }
    touch('pointerdown', 0)
    touch('pointerup', 40)
    expect(onClose).toHaveBeenCalledTimes(2)
    touch('pointerdown', 0)
    touch('pointerup', 120)
    expect(onClose).toHaveBeenCalledTimes(3)
  })
})

describe('Toast', () => {
  it('some em 2,8 s, ou em 6 s quando tem ação, e pausa com o ponteiro', () => {
    vi.useFakeTimers()
    render(<Toaster />)

    act(() => showToast({ message: 'Salvo' }))
    expect(screen.getByRole('status')).toHaveTextContent('Salvo')
    act(() => {
      vi.advanceTimersByTime(2800)
    })
    expect(screen.queryByText('Salvo')).not.toBeInTheDocument()

    const run = vi.fn()
    act(() => showToast({ message: 'Excluído', action: { label: 'Desfazer', run } }))
    fireEvent.pointerEnter(screen.getByText('Excluído').parentElement!)
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(screen.getByText('Excluído')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }))
    expect(run).toHaveBeenCalled()
    expect(screen.queryByText('Excluído')).not.toBeInTheDocument()
  })
})

describe('faixa e alerta', () => {
  it('a faixa mostra o estado, age e pode ser dispensada', () => {
    const value = shell({ activeBanner: 'google' })
    render(
      <MemoryRouter>
        <ShellStrip shell={value} />
        <Alert>Falhou</Alert>
      </MemoryRouter>
    )
    expect(screen.getByRole('status')).toHaveTextContent('Google Drive')
    fireEvent.click(screen.getByRole('button', { name: 'Reconectar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dispensar aviso' }))
    expect(value.handleReconnectGoogle).toHaveBeenCalled()
    expect(value.dismissBanner).toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Falhou')
  })

  it('a demonstração não tem botão, e sem aviso não há faixa', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ShellStrip shell={shell({ activeBanner: 'demo' })} />
      </MemoryRouter>
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <ShellStrip shell={shell()} />
      </MemoryRouter>
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it.each(['backupPrompt', 'backupDenied', 'multiDevice'] as const)('ação de %s', (banner) => {
    const value = shell({ activeBanner: banner })
    render(
      <MemoryRouter>
        <ShellStrip shell={value} />
      </MemoryRouter>
    )
    fireEvent.click(screen.getByRole('button', { name: /Reconectar|Remover pasta/ }))
    const handler = {
      backupPrompt: value.handleReconnectBackup,
      backupDenied: value.handleClearBackup,
      multiDevice: value.handleReconnectMultiDeviceSync,
    }[banner]
    expect(handler).toHaveBeenCalled()
  })
})

describe('notificações do sistema', () => {
  const ids = () => useNotificationStore.getState().items.map((item) => item.id)
  const render_ = (value: AppShell) =>
    renderHook((current: AppShell) => useSystemNotifications(current), {
      initialProps: value,
      wrapper: MemoryRouter,
    })

  it('soma o que chega de outro dispositivo enquanto não for lido', () => {
    render_(shell())
    act(() => useDataStore.setState({ peerNewTransactionsCount: 2 }))
    act(() => useDataStore.setState({ peerNewTransactionsCount: 3 }))

    expect(useNotificationStore.getState().items).toMatchObject([{ id: 'peers', count: 5 }])
    expect(useDataStore.getState().peerNewTransactionsCount).toBeNull()
  })

  it('assume o aviso de versão nova e o devolve ao desmontar', () => {
    const apply = vi.fn()
    const { unmount } = render_(shell())
    expect(useAppUpdateStore.getState().claimed).toBe(true)

    act(() => useAppUpdateStore.setState({ apply }))
    useNotificationStore.getState().items[0].action?.run()
    expect(apply).toHaveBeenCalled()

    unmount()
    expect(useAppUpdateStore.getState().claimed).toBe(false)
  })

  it('conexão perdida vira notificação, que sai quando o problema se resolve', () => {
    const value = shell({ activeBanner: 'backupPrompt' })
    const { rerender } = render_(value)
    expect(ids()).toEqual(['backupPrompt'])

    useNotificationStore.getState().items[0].action?.run()
    expect(value.handleReconnectBackup).toHaveBeenCalled()

    rerender(shell())
    expect(ids()).toEqual([])
  })

  it('dispensar a faixa mantém a notificação', () => {
    const value = shell({ activeBanner: 'google' })
    const { result, rerender } = render_(value)
    act(() => result.current.dismissBanner())
    rerender(shell())

    expect(value.dismissBanner).toHaveBeenCalled()
    expect(ids()).toEqual(['google'])
  })
})

describe('NotificationCenter', () => {
  const add = (id: string) => notify({ id, icon: 'info', messageKey: 'notifications.update' })

  it('conta as não lidas, limita em 9+ e marca como lidas ao fechar', () => {
    render(<NotificationCenter />)
    act(() => {
      for (let index = 0; index < 10; index++) add(`n${index}`)
    })
    expect(screen.getByText('9+')).toBeInTheDocument()

    const bell = screen.getByRole('button', { name: 'Notificações, 10 não lidas' })
    fireEvent.click(bell)
    expect(screen.getByRole('dialog', { name: 'Notificações' })).toHaveFocus()
    expect(screen.getAllByText('agora')).toHaveLength(10)

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bell).toHaveFocus()
    expect(bell).toHaveAccessibleName('Notificações')
  })

  it('mostra o tempo relativo, dispensa o item e fecha ao clicar fora', () => {
    vi.useFakeTimers()
    render(<NotificationCenter placement="down" />)
    act(() => add('a'))
    act(() => {
      vi.advanceTimersByTime(3 * 3600_000)
    })
    fireEvent.click(screen.getByRole('button', { name: /Notificações/ }))
    expect(screen.getByText(/há 3 h/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Dispensar notificação' }))
    expect(screen.getByText('Nenhuma notificação.')).toBeInTheDocument()

    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('no celular abre como painel', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    } as unknown as MediaQueryList)
    render(<NotificationCenter />)
    fireEvent.click(screen.getByRole('button', { name: 'Notificações' }))
    expect(screen.getByRole('dialog', { name: 'Notificações' })).toHaveAttribute('aria-modal')
  })
})

describe('WelcomeDialog', () => {
  it('lembra que foi dispensado', () => {
    localStorage.setItem('gimbo_welcome_pending', 'true')
    const onClose = vi.fn()
    render(
      <MemoryRouter>
        <WelcomeDialog onClose={onClose} />
      </MemoryRouter>
    )
    expect(screen.getByRole('button', { name: 'Configurar backup' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Seguir sem backup' }))

    expect(onClose).toHaveBeenCalled()
    expect(localStorage.getItem('gimbo_welcome_dismissed')).toBe('true')
    expect(localStorage.getItem('gimbo_welcome_pending')).toBeNull()
  })
})

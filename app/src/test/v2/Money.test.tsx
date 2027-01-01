import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, render, renderHook, screen } from '@testing-library/react'
import { useWorkspaceStore } from '@/store/useWorkspaceStore'
import { createDefaultWorkspace } from '@/lib/storage/schema'
import { useHiddenValuesStore } from '@/v2/hiddenValues'
import { Money } from '@/v2/ui/Money'
import { useMoneyText } from '@/v2/ui/useMoneyText'

beforeEach(() => {
  useHiddenValuesStore.setState({ choice: null })
  useWorkspaceStore.setState({ workspace: createDefaultWorkspace() })
})

describe('Money', () => {
  it('formata com sinal, cor e algarismos tabulares', () => {
    render(<Money value={84.9} kind="expense" />)
    const value = screen.getByText(/84,90/)
    expect(value.textContent).toMatch(/^− R\$/)
    expect(value).toHaveClass('tabular-nums', 'text-mono-md', 'text-on-surface')
  })

  it('aceita outro tamanho e outra cor sem perder um pelo outro', () => {
    render(<Money value={10} className="text-display-lg text-on-primary" />)
    const value = screen.getByText(/10,00/)
    expect(value).toHaveClass('text-display-lg', 'text-on-primary')
    expect(value).not.toHaveClass('text-mono-md', 'text-on-surface')
  })

  it('oculto: sem valor, sem sinal, sem cor e com nome acessível', () => {
    useHiddenValuesStore.getState().setHidden(true)
    const { container } = render(<Money value={5400} kind="income" />)
    expect(screen.getByText('valor oculto')).toHaveClass('sr-only')
    expect(container.textContent).not.toMatch(/5\.400|\+/)
    expect(container.firstChild).not.toHaveClass('text-primary')
  })

  it('a preferência do aparelho vale até o usuário escolher na sessão', () => {
    useWorkspaceStore.setState({
      workspace: { ...createDefaultWorkspace(), hideValuesOnOpen: true },
    })
    const { container } = render(<Money value={10} />)
    expect(container.textContent).toContain('••••••')

    act(() => useHiddenValuesStore.getState().setHidden(false))
    expect(container.textContent).toContain('10,00')
  })

  it('sem preferência salva, abre visível no computador', () => {
    const { container } = render(<Money value={10} />)
    expect(container.textContent).toContain('10,00')
  })

  it('sem preferência salva, abre oculto no celular', async () => {
    vi.resetModules()
    const matchMedia = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ matches: true } as MediaQueryList)
    const phone = await import('@/v2/hiddenValues')
    const { result } = renderHook(() => phone.useValuesHidden())
    expect(result.current).toBe(true)
    matchMedia.mockRestore()
  })
})

describe('useMoneyText', () => {
  it('respeita os valores ocultos', () => {
    const { result } = renderHook(() => useMoneyText())
    expect(result.current(-5)).toMatch(/^− R\$/)

    act(() => useHiddenValuesStore.getState().setHidden(true))
    expect(result.current(-5)).toBe('R$ ••••••')
  })
})

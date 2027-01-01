import { describe, it, expect, vi, afterEach } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Avatar } from '@/v2/ui/Avatar'
import { Button } from '@/v2/ui/Button'
import { Card } from '@/v2/ui/Card'
import { Chip } from '@/v2/ui/Chip'
import { DateBlock } from '@/v2/ui/DateBlock'
import { Field, Input } from '@/v2/ui/Field'
import { IconButton } from '@/v2/ui/IconButton'
import { List, ListRow } from '@/v2/ui/ListRow'
import { OptionCards } from '@/v2/ui/OptionCards'
import { ProgressBar } from '@/v2/ui/ProgressBar'
import { Segmented } from '@/v2/ui/Segmented'
import { Skeleton, SkeletonGroup } from '@/v2/ui/Skeleton'
import { Switch } from '@/v2/ui/Switch'

afterEach(() => {
  vi.useRealTimers()
})

describe('Button', () => {
  it('não envia formulário sem pedir e bloqueia enquanto carrega', () => {
    const { rerender } = render(<Button>Salvar</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')

    rerender(<Button loadingLabel="Salvando…">Salvar</Button>)
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByText('Salvar')).toHaveClass('invisible')
    expect(screen.getByText('Salvando…')).toBeInTheDocument()
  })

  it('o botão só de ícone tem nome acessível', () => {
    render(<IconButton icon="close" label="Fechar" />)
    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument()
  })
})

describe('Segmented', () => {
  function Harness() {
    const [value, setValue] = useState<'a' | 'b' | 'c'>('a')
    return (
      <Segmented
        label="Tipo"
        value={value}
        onChange={setValue}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
          { value: 'c', label: 'C' },
        ]}
      />
    )
  }

  it('só o escolhido entra no Tab, e as setas trocam e levam o foco, dando a volta', () => {
    render(<Harness />)
    const [a, b, c] = screen.getAllByRole('radio')
    expect([a.tabIndex, b.tabIndex, c.tabIndex]).toEqual([0, -1, -1])

    fireEvent.keyDown(a, { key: 'ArrowLeft' })
    expect(c).toBeChecked()
    expect(c).toHaveFocus()

    fireEvent.keyDown(c, { key: 'ArrowRight' })
    expect(a).toBeChecked()

    fireEvent.click(b)
    expect(b).toBeChecked()
    fireEvent.keyDown(b, { key: 'x' })
    expect(b).toBeChecked()
  })
})

describe('OptionCards', () => {
  it('as setas pulam a opção indisponível, que mostra o motivo', () => {
    const onChange = vi.fn()
    render(
      <OptionCards
        label="Modelo"
        value="a"
        onChange={onChange}
        options={[
          { value: 'a', title: 'A' },
          { value: 'b', title: 'B', unavailable: 'Sem memória' },
          { value: 'c', title: 'C' },
        ]}
      />
    )
    const [a, b, c] = screen.getAllByRole('radio')
    expect(b).toBeDisabled()
    expect(b).toHaveTextContent('Sem memória')

    fireEvent.keyDown(a, { key: 'ArrowDown' })
    expect(onChange).toHaveBeenCalledWith('c')
    expect(c).toHaveFocus()
  })
})

describe('Field', () => {
  it('liga rótulo, ajuda e erro ao controle', () => {
    const { rerender } = render(
      <Field label="Conta" optional hint="Entra na fatura">
        <Input />
      </Field>
    )
    const input = screen.getByRole('textbox', { name: 'Conta (opcional)' })
    expect(input).toHaveAccessibleDescription('Entra na fatura')
    expect(input).not.toHaveAttribute('aria-invalid')

    rerender(
      <Field label="Conta" hint="Entra na fatura" error="Escolha uma conta.">
        <Input />
      </Field>
    )
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Escolha uma conta.')
  })
})

describe('Switch e Chip', () => {
  it('o interruptor alterna pela linha inteira e se anuncia pelo rótulo', () => {
    const onChange = vi.fn()
    render(<Switch label="Avisar" hint="Vale na hora" checked={false} onChange={onChange} />)
    const control = screen.getByRole('switch', { name: 'Avisar' })
    expect(control).toHaveAccessibleDescription('Vale na hora')
    fireEvent.click(screen.getByText('Avisar'))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('só o chip de filtro tem estado pressionado', () => {
    render(
      <>
        <Chip pressed>Todos</Chip>
        <Chip>+ Receita</Chip>
      </>
    )
    expect(screen.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '+ Receita' })).not.toHaveAttribute('aria-pressed')
  })
})

describe('ProgressBar', () => {
  it('soma os trechos e para em 100%', () => {
    const { rerender } = render(
      <ProgressBar
        label="Limite"
        max={200}
        segments={[
          { value: 50, tone: 'primary' },
          { value: 20, tone: 'accent' },
        ]}
      />
    )
    const bar = screen.getByRole('progressbar', { name: 'Limite' })
    expect(bar).toHaveAttribute('aria-valuenow', '35')

    rerender(<ProgressBar label="Limite" max={100} segments={[{ value: 130, tone: 'error' }]} />)
    expect(bar).toHaveAttribute('aria-valuenow', '100')

    rerender(<ProgressBar label="Limite" max={0} segments={[{ value: 10, tone: 'error' }]} />)
    expect(bar).toHaveAttribute('aria-valuenow', '0')
  })
})

describe('Card e ListRow', () => {
  it('com destino viram link; com ação, botão; sem nada, só contêiner', () => {
    const onClick = vi.fn()
    render(
      <MemoryRouter>
        <Card to="/v2">Conta</Card>
        <Card onClick={onClick}>Caixinha</Card>
        <Card>Resumo</Card>
        <List>
          <ListRow title="Mercado" meta={['Conta', undefined, 'Casa']} to="/v2/x" />
          <ListRow title="Luz" onClick={onClick} />
          <ListRow title="Água" />
        </List>
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: 'Conta' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Caixinha' }))
    fireEvent.click(screen.getByRole('button', { name: 'Luz' }))
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('link', { name: 'Mercado Conta · Casa' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })
})

describe('DateBlock e Avatar', () => {
  it('a data é lida no fuso local', () => {
    const { container } = render(<DateBlock date="2026-12-01" />)
    expect(container.textContent).toBe('1dez.')
  })

  it('o avatar é decorativo e aceita emoji', () => {
    const { container } = render(<Avatar size={44} emoji="✈️" />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('✈️')).toHaveClass('text-[24px]')
  })
})

describe('SkeletonGroup', () => {
  it('só mostra o esqueleto depois de 200 ms', () => {
    vi.useFakeTimers()
    render(
      <SkeletonGroup label="Carregando">
        <Skeleton className="h-4" />
      </SkeletonGroup>
    )
    const group = screen.getByRole('status', { name: 'Carregando' })
    expect(group).toBeEmptyDOMElement()
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(group).not.toBeEmptyDOMElement()
  })
})

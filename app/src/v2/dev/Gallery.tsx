/**
 * Galeria dos componentes base (V2-10), só em desenvolvimento: `/v2/dev/ui`. Dados fictícios,
 * textos fora do i18n de propósito.
 */
import { useState, type ReactNode } from 'react'
import { useHiddenValuesStore, useValuesHidden } from '@/v2/hiddenValues'
import { notify } from '@/v2/notifications/store'
import { Alert } from '@/v2/ui/Alert'
import { ConfirmDialog } from '@/v2/ui/ConfirmDialog'
import { Dialog } from '@/v2/ui/Dialog'
import { Strip } from '@/v2/ui/Strip'
import { showToast } from '@/v2/ui/toast'
import { Avatar } from '@/v2/ui/Avatar'
import { Badge } from '@/v2/ui/Badge'
import { Button } from '@/v2/ui/Button'
import { Card, CardHeader } from '@/v2/ui/Card'
import { Checkbox } from '@/v2/ui/Checkbox'
import { Chip } from '@/v2/ui/Chip'
import { DateBlock } from '@/v2/ui/DateBlock'
import { EmptyState } from '@/v2/ui/EmptyState'
import { Field, Input, Textarea } from '@/v2/ui/Field'
import { Icon } from '@/v2/ui/Icon'
import { IconButton } from '@/v2/ui/IconButton'
import { ICON_NAMES } from '@/v2/ui/iconNames'
import { List, ListRow } from '@/v2/ui/ListRow'
import { Money } from '@/v2/ui/Money'
import { OptionCards } from '@/v2/ui/OptionCards'
import { ProgressBar } from '@/v2/ui/ProgressBar'
import { Segmented } from '@/v2/ui/Segmented'
import { Skeleton, SkeletonGroup } from '@/v2/ui/Skeleton'
import { Stat } from '@/v2/ui/Stat'
import { Switch } from '@/v2/ui/Switch'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-label-sm uppercase text-on-surface-variant">{title}</h2>
      {children}
    </section>
  )
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2">{children}</div>
)

export default function Gallery() {
  const hidden = useValuesHidden()
  const setHidden = useHiddenValuesStore((state) => state.setHidden)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [type, setType] = useState<'expense' | 'income' | 'transfer'>('expense')
  const [filter, setFilter] = useState('Todos')
  const [unpaid, setUnpaid] = useState(true)
  const [warnDue, setWarnDue] = useState(true)
  const [model, setModel] = useState<'local' | 'api' | 'gpu'>('local')

  const [dialog, setDialog] = useState<'form' | 'confirm' | null>(null)
  const closeDialog = () => setDialog(null)

  const toggleDark = (next: boolean) => {
    document.documentElement.classList.toggle('dark', next)
    setDark(next)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 p-4 text-on-surface lg:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-headline-lg">Componentes da v2</h1>
        <div className="grid w-48 gap-1">
          <Switch label="Tema escuro" checked={dark} onChange={toggleDark} />
          <Switch label="Ocultar valores" checked={hidden} onChange={setHidden} />
        </div>
      </header>

      <Section title="Indicadores e cartões">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <Stat label="Fluxo do mês">
              <Money value={1840.5} kind="income" className="text-headline-lg" />
            </Stat>
          </Card>
          <Card>
            <Stat label="Saldo hoje" support="em 3 contas">
              <Money value={1234567.89} className="text-headline-lg" />
            </Stat>
          </Card>
          <Card>
            <Stat label="Faturas em aberto" icon="credit_card">
              <Money value={980} kind="commitment" className="text-headline-lg" />
            </Stat>
          </Card>
          <Card variant="filled">
            <Stat label="Previsto no fim do mês">
              <Money value={-120} className="text-headline-lg" />
            </Stat>
          </Card>
        </div>
        <Card onClick={() => undefined} className="max-w-xs">
          <span className="text-title-md">Conta Corrente (cartão clicável)</span>
          <Money value={4250} />
        </Card>
        <Card>
          <Stat label="Saldo hoje" icon="visibility" centered>
            <Money value={16385.14} className="text-display-lg-mobile lg:text-display-lg" />
          </Stat>
        </Card>
      </Section>

      <Section title="Lista por dia">
        <Card variant="highlight">
          <CardHeader
            title="10 dez. 2026"
            support="hoje"
            action={<Money value={4861.1} kind="income" />}
          />
          <List>
            <ListRow
              leading={<Avatar icon="shopping_cart" />}
              title="Mercado do Bairro"
              meta={['Conta Corrente']}
              badge={<Badge>Supermercado</Badge>}
              trailing={
                <>
                  <Money value={187.4} kind="expense" />
                  <Icon name="check_circle" className="text-primary" />
                </>
              }
              onClick={() => undefined}
            />
            <ListRow
              leading={<Avatar tone="attention">F</Avatar>}
              title="Financiamento do apartamento com um nome comprido que precisa truncar"
              meta={['Conta Corrente', 'Parcela 12/84']}
              badge={<Badge tone="attention">Financiamento</Badge>}
              trailing={
                <>
                  <Money value={1234567.89} kind="expense" />
                  <Icon name="schedule" className="text-on-surface-variant" />
                </>
              }
              onClick={() => undefined}
            />
            <ListRow
              leading={<Avatar tone="selected">S</Avatar>}
              title="Salário"
              meta={['Conta Corrente']}
              badge={<Badge tone="success">Salário</Badge>}
              trailing={
                <>
                  <Money value={5400} kind="income" />
                  <Icon name="check_circle" className="text-primary" />
                </>
              }
              onClick={() => undefined}
            />
          </List>
        </Card>
        <Card>
          <CardHeader
            title="Próximos compromissos"
            action={<Button variant="text">Ver tudo</Button>}
          />
          <List>
            <ListRow
              leading={<DateBlock date="2026-12-15" attention />}
              title="Fatura do Cartão Roxo"
              meta={['Vence em 5 dias']}
              trailing={<Money value={980} kind="commitment" />}
            />
            <ListRow
              leading={<DateBlock date="2026-12-20" />}
              title="Conta de luz"
              meta={['Casa']}
              trailing={<Money value={142.3} kind="expense" />}
            />
          </List>
        </Card>
      </Section>

      <Section title="Modal, painel e avisos">
        <Row>
          <Button variant="secondary" onClick={() => setDialog('form')}>
            Abrir formulário
          </Button>
          <Button variant="secondary" onClick={() => setDialog('confirm')}>
            Abrir confirmação
          </Button>
          <Button variant="secondary" onClick={() => showToast({ message: 'Lançamento salvo' })}>
            Toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              showToast({
                message: 'Lançamento salvo',
                action: { label: 'Ver', run: () => undefined },
              })
            }
          >
            Toast com ação
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              notify({
                id: 'peers',
                icon: 'swap_horiz',
                messageKey: 'notifications.fromPeers',
                count: 3,
              })
            }
          >
            Gerar notificação
          </Button>
        </Row>
        <Strip
          tone="attention"
          action={{ label: 'Reconectar', onClick: () => undefined }}
          onDismiss={() => undefined}
        >
          A pasta de backup precisa de autorização para continuar funcionando.
        </Strip>
        <Strip tone="info">Modo demonstração: os dados são fictícios.</Strip>
        <Alert action={{ label: 'Reconectar', onClick: () => undefined }}>
          O navegador perdeu o acesso à pasta.
        </Alert>
        <Dialog
          open={dialog === 'form'}
          onClose={closeDialog}
          title="Novo lançamento"
          size="lg"
          bodyClassName="p-4"
          footerStart={<Button variant="text">Registrar e criar outro</Button>}
          footer={
            <>
              <Button variant="secondary" onClick={closeDialog}>
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  closeDialog()
                  showToast({ message: 'Lançamento registrado' })
                }}
              >
                Registrar lançamento
              </Button>
            </>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {['Valor', 'Data', 'Descrição', 'Conta ou cartão', 'Categoria', 'Situação'].map(
              (label) => (
                <Field key={label} label={label}>
                  <Input />
                </Field>
              )
            )}
          </div>
        </Dialog>
        <ConfirmDialog
          open={dialog === 'confirm'}
          onClose={closeDialog}
          onConfirm={closeDialog}
          title="Excluir lançamento"
          confirmLabel="Excluir lançamento"
          question="Excluir “Mercado do Bairro” de 10 dez.?"
          consequence="O saldo da conta é recalculado."
        >
          <div className="flex justify-between gap-4 text-title-md">
            <span>Mercado do Bairro</span>
            <Money value={187.4} kind="expense" />
          </div>
        </ConfirmDialog>
      </Section>

      <Section title="Botões">
        <Row>
          <Button icon="add">Novo lançamento</Button>
          <Button variant="secondary">Cancelar</Button>
          <Button variant="text">Limpar</Button>
          <Button variant="destructive">Excluir lançamento</Button>
          <Button variant="destructiveQuiet" icon="delete">
            Excluir
          </Button>
          <Button disabled>Desabilitado</Button>
          <Button loadingLabel="Salvando…">Salvar alterações</Button>
        </Row>
        <Button size="lg" className="w-full max-w-sm">
          Pagar fatura
        </Button>
        <Row>
          <IconButton icon="close" label="Fechar" />
          <IconButton icon="notifications" label="Notificações" />
          <IconButton icon="visibility" label="Ocultar valores" />
          <IconButton icon="chevron_left" label="Mês anterior" size="sm" ghost />
          <IconButton icon="chevron_right" label="Próximo mês" size="sm" ghost />
        </Row>
      </Section>

      <Section title="Selos">
        <Row>
          <Badge tone="success" icon="check_circle">
            Pago
          </Badge>
          <Badge icon="schedule">Pendente</Badge>
          <Badge tone="attention">Aberta</Badge>
          <Badge tone="error">Erro de sincronização</Badge>
          <Badge tone="count">57</Badge>
        </Row>
      </Section>

      <Section title="Seleção">
        <Segmented
          label="Tipo de lançamento"
          value={type}
          onChange={setType}
          className="max-w-sm"
          options={[
            { value: 'expense', label: 'Despesa', tone: 'error' },
            { value: 'income', label: 'Receita', tone: 'primary' },
            { value: 'transfer', label: 'Transferência', tone: 'primary' },
          ]}
        />
        <Row>
          {['Todos', 'Despesas', 'Receitas', 'Pendentes'].map((name) => (
            <Chip key={name} pressed={filter === name} onClick={() => setFilter(name)}>
              {name}
            </Chip>
          ))}
        </Row>
        <Row>
          <Chip>+ Despesa rápida</Chip>
          <Chip>+ Receita</Chip>
        </Row>
        <Row>
          <Checkbox label="Incluir não pagos" checked={unpaid} onChange={setUnpaid} />
        </Row>
        <div className="max-w-sm">
          <Switch
            label="Avisar sobre vencimentos"
            hint="Vale na hora"
            checked={warnDue}
            onChange={setWarnDue}
          />
        </div>
        <div className="max-w-md">
          <OptionCards
            label="Onde o Assistente roda"
            value={model}
            onChange={setModel}
            options={[
              {
                value: 'local',
                title: 'Neste dispositivo',
                badge: <Badge tone="success">Local</Badge>,
                description: 'Nada sai do aparelho.',
              },
              {
                value: 'api',
                title: 'API externa',
                badge: <Badge tone="attention">API externa</Badge>,
                description: 'Envia a pergunta ao serviço escolhido.',
              },
              { value: 'gpu', title: 'Modelo grande', unavailable: 'Precisa de mais memória.' },
            ]}
          />
        </div>
      </Section>

      <Section title="Campos">
        <Card className="max-w-md">
          <div className="flex flex-col gap-4">
            <Field label="Valor">
              <Input prefix="R$" inputMode="decimal" placeholder="0,00" />
            </Field>
            <Field label="Descrição" error="Informe uma descrição.">
              <Input />
            </Field>
            <Field label="Conta" hint="Entra na fatura de jan. 2027">
              <Input defaultValue="Cartão Roxo" />
            </Field>
            <Field label="Observação" optional>
              <Textarea placeholder="Até 140 caracteres" maxLength={140} />
            </Field>
            <Field label="Desabilitado">
              <Input disabled defaultValue="Não editável" />
            </Field>
            <Input icon="search" aria-label="Buscar" placeholder="Buscar por descrição ou conta" />
            <Field label="Horizonte" compact>
              <Input compact defaultValue="12 meses" />
            </Field>
          </div>
        </Card>
      </Section>

      <Section title="Avatares">
        <Row>
          <Avatar tone="primary" size={32} shape="rounded">
            AS
          </Avatar>
          <Avatar>CC</Avatar>
          <Avatar tone="selected" size={40} shape="rounded" icon="savings" />
          <Avatar tone="selected" size={36} shape="rounded" icon="restaurant" />
          <Avatar tone="attention" size={36} shape="rounded" icon="home" />
          <Avatar tone="selected" size={44} shape="rounded" emoji="✈️" />
          <Avatar tone="inset" size={40} shape="circle" icon="directions_car" />
        </Row>
      </Section>

      <Section title="Barras de progresso">
        <div className="flex max-w-md flex-col gap-4">
          <ProgressBar
            label="Limite do cartão"
            height={10}
            max={5000}
            segments={[
              { value: 1600, tone: 'primary' },
              { value: 1000, tone: 'accent' },
            ]}
          />
          <ProgressBar
            label="Meta da viagem"
            max={100}
            segments={[{ value: 70, tone: 'accent' }]}
          />
          <ProgressBar
            label="Dívida acima do recomendado"
            height={6}
            max={100}
            segments={[{ value: 130, tone: 'error' }]}
          />
        </div>
      </Section>

      <Section title="Carregamento">
        <SkeletonGroup label="Carregando" className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </SkeletonGroup>
      </Section>

      <Section title="Vazio">
        <EmptyState
          icon="receipt_long"
          title="Seu cofre está vazio"
          description="Registre o primeiro lançamento para ver o saldo do mês."
          action={<Button icon="add">Registrar lançamento</Button>}
        />
      </Section>

      <Section title="Ícones">
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-6 lg:grid-cols-9">
          {ICON_NAMES.map((name) => (
            <span key={name} className="flex flex-col items-center gap-1 text-on-surface-variant">
              <Icon name={name} size={24} />
              <span className="max-w-full truncate text-body-sm">{name}</span>
            </span>
          ))}
        </div>
      </Section>
    </div>
  )
}

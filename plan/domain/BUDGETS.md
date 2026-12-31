# Caixinhas (Budgets) — F-30

> Histórico de produto e design da feature **Caixinhas** (rotas `/budgets` e `/budgets/:budgetId`).
> Estado atual: **implementada e resolvida** — épico completo `BX-01` a `BX-11` (entidade `Budget`
> real no `DataFile`, CRUD via `useDataStore`, telas reais em `pages/Budgets/*` sem `mock.ts`,
> receita "Quadrantes" automática, sync/merge multi-dispositivo, dados de demo e testes E2E). A
> branch `dassan/caixinhas` já foi mergeada em `main` (PR #10) e não existe mais separadamente.
> Última atualização: 2026-08-12 (ver `plan/v1/BACKLOG.md`, seção "Caixinhas — F-30", para o histórico
> completo de resolução). O restante deste documento é o registro histórico das decisões de
> produto/UX que guiaram a implementação — continua válido como referência de "por quê".

---

## 1. Objetivo

Permitir que o usuário **se planeje** em relação às suas receitas e despesas: define um orçamento de
referência (a "caixinha"), associa lançamentos a ela e acompanha o progresso contra a meta.

Diferença em relação às telas que já existem: Relatórios e Saúde Financeira olham para o **passado
consolidado** (o que aconteceu, o que já está comprometido). A caixinha olha para um **objetivo
declarado pelo usuário** — uma viagem, uma reforma, uma meta de renda extra — e mede a distância
até ele. É a primeira superfície do app onde o usuário diz o que *pretende*, não apenas registra o
que ocorreu.

---

## 2. Modelo conceitual

Uma caixinha tem:

| Propriedade | Descrição |
|-------------|-----------|
| Nome | Texto livre |
| Emoji | Avatar visual (hoje uma paleta fixa de 9 opções) |
| Tipo | `expense` (teto de gasto) ou `income` (meta a atingir) |
| Meta (`target`) | Valor de referência |
| Período | **Data única** (data-alvo) **ou** intervalo fechado (início → fim) |
| Lançamentos | Lista de transações associadas |
| Valor atual | Σ dos lançamentos associados (derivado) |
| Diferença | `target − atual` (despesa) ou `atual − target` (receita) — sempre orientada para que **positivo = folga** |

### Semântica do tipo

O tipo inverte o sentido do medidor, e isso é intencional:

- **Despesa** — a meta é um **teto**. Chegar a 100% é ruim.
- **Receita** — a meta é um **piso**. Chegar a 100% é o objetivo.

Régua de status (`helpers.ts` → `getBudgetStatus`):

| Tipo | Faixa | Status | Cor |
|------|-------|--------|-----|
| Despesa | < 80% | `onTrack` — "No ritmo" | `#2D6A4F` verde |
| Despesa | 80–100% | `warning` — "Atenção" | `#D4A017` âmbar |
| Despesa | > 100% | `exceeded` — "Estourou" | `#C0392B` vermelho |
| Receita | < 100% | `warning` — "Atenção" | `#D4A017` âmbar |
| Receita | ≥ 100% | `reached` — "Atingida" | `#2D6A4F` verde |

As três cores são exatamente as mesmas dos medidores de Saúde Financeira, de propósito.

---

## 3. Anatomia das telas

### Navbar

Item **"Caixinhas"** entre "Lançamentos" e "Relatórios" na navbar desktop, conforme pedido.
**Não entra no bottom nav mobile** — os 5 slots já estão ocupados (Visão Geral, Lançamentos, +,
Relatórios, Configurações), mesma decisão tomada em Patrimônio e Saúde.

### Tela 1 — Lista (`/budgets`)

Título + subtítulo, botão **"Nova caixinha"** à direita, e a grade de cards. Nada mais: o painel de
"Visão geral" (contagem, total atual, total das metas) chegou a existir e **foi removido** a pedido,
para a primeira versão ficar só nos cards.

Grade responsiva: **1 coluna** (mobile) → **2** (`sm`) → **4** (`xl`).

Cada card (~296px no desktop), inteiro clicável:

```
Viagem para Portugal      [No ritmo]
Despesa · 4 lançamentos

META
R$ 18.000,00

▓▓▓▓▓▓░░░░░░
57% da meta (R$ 10.180,55)
Disponível R$ 7.819,45
```

- O medidor é ancorado no rodapé (`mt-auto`), então as barras alinham entre cards de alturas
  diferentes na mesma linha.
- O card inteiro é o `Link` para o detalhe — num tile estreito não sobra espaço para uma área
  clicável menor.

### Tela 2 — Detalhe (`/budgets/:budgetId`)

Inspirada na tela de fatura de cartão (`/credit-card/:accountId`):

1. Link **"Todas as caixinhas"** (volta para `/budgets`).
2. **Cabeçalho**: emoji `lg` + nome + selo de status; subtítulo com `tipo · período · faltam N dias`;
   botão **"Editar"** à direita. Abaixo, 4 figuras (Meta · Atual · Disponível/Excedente ·
   Lançamentos) e o medidor com a mesma frase `X% da meta (<valor>)`.
3. **Lançamentos associados** (2/3 da largura) — linhas no molde de `InvoiceTxRow`: avatar da
   categoria, descrição, categoria · conta, valor e data. Ordenados do mais recente para o mais
   antigo. Ação **"Associar lançamento"** no cabeçalho da lista (ainda sem comportamento).
4. **Resumo por categoria** (1/3, sticky) — espelha o "Resumo de gastos" da fatura.

### Modal de caixinha (criação e edição)

Um componente único, `BudgetFormModal`, com dois modos (a prop `budget` presente = edição):

| Campo | Criação | Edição |
|-------|---------|--------|
| Tipo (Despesa/Receita) | segmentado de 2 botões | **oculto** (ver §5.2) |
| Nome | ✅ | ✅ |
| Emoji | paleta de 9 | **oculto** |
| Meta | ✅ | ✅ pré-preenchida |
| Período (Intervalo/Data única) | segmentado de 2 botões | ✅ pré-preenchido, inclusive o modo |
| Excluir caixinha | — | ✅ zona destrutiva no rodapé |

Tipo e período usam o **mesmo segmentado de dois botões** — não há dropdown no modal, já que ambas
as escolhas são binárias por construção.

### Exclusão

Vive **dentro do modal de edição**, no rodapé, separada do "Salvar alterações" por uma divisória e
com peso de link (`text-xs`, `text-tertiary`) — nunca competindo com a ação primária.

Ao clicar, o link é substituído **no mesmo lugar** (sem empilhar um segundo modal) por um bloco de
confirmação:

> **Excluir esta caixinha?**
> Os 4 lançamentos associados continuam nos seus registros — só perdem o vínculo com esta caixinha.
> A ação não pode ser desfeita.
> `[ Cancelar ] [ Excluir ]`

O texto é a parte mais importante: "excluir caixinha" é ambíguo para quem tem lançamentos dentro
dela, e o medo de apagar transações reais trava o usuário na hora de reorganizar suas caixinhas.

---

## 4. Arquivos

| Arquivo | Papel |
|---------|-------|
| `app/src/pages/Budgets/index.tsx` | Lista `/budgets` + `BudgetCard` + `EmptyState` |
| `app/src/pages/Budgets/BudgetDetail.tsx` | Detalhe `/budgets/:budgetId` + `BudgetTxRow` |
| `app/src/pages/Budgets/BudgetFormModal.tsx` | Modal de criação/edição + zona de exclusão |
| `app/src/pages/Budgets/mock.ts` | **Dados mockados** + derivações (`budgetCurrent`, `budgetDelta`, `budgetProgress`) |
| `app/src/pages/Budgets/helpers.ts` | Status, cores, formatação de período, dias restantes |
| `app/src/pages/Budgets/shared.tsx` | `ProgressBar`, `BudgetAvatar` |
| `app/src/App.tsx` | Rotas `/budgets` e `/budgets/:budgetId` |
| `app/src/components/Navbar.tsx` | Item "Caixinhas" no `NAV_ITEMS` |
| `app/src/lib/i18n/locales/{pt-BR,en-US}.json` | Namespace `budgets.*` |

> `helpers.ts` e `shared.tsx` estão separados por causa da regra `react-refresh/only-export-components`
> do ESLint: um arquivo `.tsx` que exporta componentes não pode exportar também constantes e funções.

**6 caixinhas mockadas**, escolhidas para cobrir todos os estados: viagem (57%, no ritmo), reforma
(89%, atenção), presentes de Natal (16%, no ritmo, período de data única), freelas (75%, receita em
andamento), carro (113%, estourou), bônus anual (105%, receita atingida).

---

## 5. Decisões tomadas

### 5.1 Rota em inglês, label em português
`/budgets`, não `/caixinhas`. Segue a convenção do resto do app (`/net-worth`, `/health`), com o
nome em português vindo do i18n. **Reversível em uma linha** se você preferir a URL em português.

### 5.2 Tipo e emoji não são editáveis
Trocar o tipo de uma caixinha que já tem lançamentos associados **inverteria o sentido de todos eles
de uma vez** — de teto de gasto para meta de receita. É o tipo de mudança que merece ser bloqueada
ou avisada, não um toggle silencioso. O emoji ficou de fora só porque não foi pedido; reativar é
trivial.

### 5.3 A diferença tem rótulo variável, não sinal
Em vez de um número assinado, o card mostra **"Disponível R$ X"** quando há folga e **"Excedente
R$ X"** em vermelho quando estourou.

### 5.4 A frase do medidor é a mesma nas duas telas
`X% da meta (<valor atual>)` — o valor atual não ocupa uma figura própria no card, ele vive entre
parênteses na frase do percentual.

### 5.5 Confirmação de exclusão in-place
Sem segundo modal empilhado: a confirmação substitui o link no próprio rodapé (ver §3).

### 5.6 Caixinhas são o primitivo; "receitas" geram lotes de caixinhas automaticamente
Decisão de arquitetura (2026-08-05, ver `plan/archive/FINANCIAL_PLAN.md` para o contexto do método DSM de
Eduardo Amuri que motivou essa análise): **Caixinha continua sendo a única entidade de dados**
(nome, meta, período, lançamentos vinculados). Funcionalidades do método DSM que pareciam exigir
modelos próprios (ex.: os "Quadrantes") são implementadas como **receitas** — módulos opt-in,
habilitados em Preferências, que criam e mantêm um conjunto de caixinhas automaticamente. Isso evita
introduzir uma segunda entidade de orçamento no schema.

#### Receita "Quadrantes" (primeira receita, implementada em `BX-07`/`BX-08`)

Toggle em **Preferências** (Settings), reaproveitando o padrão visual já existente do toggle de
retenção do audit log (`Settings/index.tsx` — label + descrição + switch, dentro da seção
`activeSection === 'preferences'`). Ao ser habilitada, a receita cria 4 caixinhas por mês, uma por
intervalo fixo de dias do mês corrente (dia 1–8, 9–16, 17–24, 25–fim do mês). Decisões tomadas para
a v1:

- **Associação de lançamentos**: automática, por data — todo lançamento **do tipo `EXPENSE`** cuja
  `date` cai dentro do intervalo do quadrante é vinculado a ele. `TRANSFER` e `CREDIT_PAYMENT` ficam
  de fora — do contrário uma transferência entre contas próprias ou o pagamento da fatura do cartão
  contariam como "gasto" do quadrante, e o `CREDIT_PAYMENT` ainda duplicaria um valor que já foi
  contado quando a compra original caiu em algum quadrante (mesmo raciocínio de `CLAUDE.md` sobre
  `CREDIT_PAYMENT` ficar fora de Receitas×Despesas). **Sem distinção fixo/variável na v1** — dentro do
  universo `EXPENSE`, não há filtro por categoria (isso exigiria a classificação `budgetType` de
  categoria, etapa `PL-01` de `FINANCIAL_PLAN.md`, fora de escopo por ora).
- **Origem da meta**: os 4 valores são digitados manualmente pelo usuário na primeira vez que a
  receita gera o lote do mês. **Sugestão opcional por histórico (2026-08-24, decisão completa em
  §5.9):** com a configuração "Sugerir meta pelo histórico" habilitada (opt-in, default desligado), o
  campo chega pré-preenchido com a mediana das despesas realizadas nos últimos 6 meses naquele mesmo
  slot — só uma sugestão, o usuário aceita ou edita livremente antes de salvar.
- **Virada de mês**: automática e silenciosa — ao carregar `/budgets` (ou no boot do app), se a
  receita estiver ativa, a checagem é "já existem caixinhas com `recipeSlug='quadrantes'` cujo
  período cobre o mês corrente?"; se não, cria as 4. Checagem por existência, não por tempo
  decorrido — idempotente a abrir o app várias vezes no mesmo mês. Alinhado ao princípio DSM "nunca
  recuperar o atraso": **não back-filla** meses pulados — se o usuário ficar 2 meses sem abrir o app,
  ao abrir vê direto o lote do mês atual, sem gerar retroativamente os lotes intermediários.
- **Identidade do slot no schema**: caixinhas geradas pela receita carregam dois campos extras (nulos
  em caixinhas manuais): `recipeSlug: 'quadrantes'` e `recipeSlot: 1 | 2 | 3 | 4`. Sem eles não dá
  pra achar "o quadrante equivalente do mês anterior" de forma confiável — o nome se repete todo mês
  e o período muda. O mês do lote não precisa de campo próprio: já está implícito em `period.start`.
- **Herança de meta entre meses**: cada novo lote herda o `target` da **última** caixinha existente
  com aquele `recipeSlot` (`period.start` mais recente antes do mês corrente) — no valor em que ela
  estiver no momento da virada, inclusive se editada manualmente. Não existe um "valor-modelo"
  separado da receita; a cópia é sempre caixinha → caixinha.
- **Slot excluído pelo usuário**: a receita **recria** o slot no mês seguinte, puxando a meta da
  última instância viva dele (que pode ser de mais de um mês atrás, se ele ficou uma ou mais viradas
  sem existir) — a exclusão não "aposenta" o slot permanentemente.
- **Desabilitar a receita**: só impede a geração de **novos** lotes. Caixinhas já criadas continuam
  existindo, editáveis e excluíveis normalmente, como qualquer caixinha manual — nada é apagado ou
  congelado. Reabilitar depois não faz backfill: gera direto o lote do mês corrente, mesmo fluxo do
  primeiro ativamento.
- **Nome dos 4 quadrantes gerados**: fixo, "Quadrante 1" a "Quadrante 4" — sem mês no nome, já que o
  card exibe o período abaixo do nome e a informação ficaria duplicada.
- **Emoji e cor dos 4 quadrantes (2026-08-10)**: fixos, não escolhidos pelo usuário. Emoji numérico
  por slot — 1️⃣/2️⃣/3️⃣/4️⃣, batendo com `recipeSlot` — e uma única cor neutra compartilhada pelos 4,
  `#6B7280` (Bambu 600, já usada como cor secundária/estrutural em `design/v1/DESIGN.md` e em
  `mock.ts` na categoria "Serviços"). A cor única (em vez de uma por caixinha, como nas manuais)
  sinaliza visualmente "isto foi gerado pelo sistema", distinto das cores escolhidas à mão pelo
  usuário nas caixinhas comuns.
- **Arquivamento automático ao fim do mês (P-4, escopo desta receita — 2026-08-05)**: quando o lote
  do novo mês é gerado, o lote do mês anterior é arquivado no mesmo passo — mesmo gatilho idempotente
  descrito acima, só que arquivando em vez de criando. Segue o princípio DSM de só olhar pra frente:
  o usuário não precisa decidir nada, o quadrante encerrado simplesmente sai da lista principal.
  Arquivar é um estado de visibilidade, não exclusão — vínculos com lançamentos e histórico
  permanecem intactos, e a busca de "última instância de um `recipeSlot`" (herança de meta, acima)
  **inclui** caixinhas arquivadas, senão a cadeia de herança quebraria a cada virada de mês.
  **Esta regra vale só para caixinhas com `recipeSlug='quadrantes'`** — caixinhas manuais não são
  tocadas; o comportamento delas ao fim do período é o arquivamento manual descrito em §5.7.
  **v1 não tem tela/relatório de caixinhas arquivadas** — fica inacessível pela UI até uma iteração
  futura (registrado abaixo).
- **Desvincular lançamento associado automaticamente**: sim, permitido — mesmo vínculo N:N de sempre
  (P-1/P-2 em §6.1), sem estado "travado" especial pra vínculo de receita. Requisito de mecânica pra
  isso funcionar de verdade: a varredura por data **liga o vínculo uma vez só**, no momento em que a
  transação é criada ou editada de um jeito que passa a qualificar (ex.: data muda pra dentro do
  intervalo) — nunca como reconciliação de fundo que reimporia o vínculo depois que o usuário o
  removeu. Editar a **data** de uma transação pra fora/dentro de um intervalo ainda deve mover o
  vínculo de acordo (isso é a data mudando de verdade, diferente de um desvínculo deliberado); uma
  edição que não mexe na data não deve reacionar a regra. Eventuais efeitos colaterais inesperados
  dessa mecânica ficam para resolução em v2, não bloqueiam a v1.
- **Escopo v1 = uma receita hardcoded, não um framework de receitas**: "receita" no sentido de §5.6
  é um conceito de produto (um módulo opt-in que gera caixinhas), não uma abstração técnica genérica
  na v1. Não existe registro/gestão de "receitas" plural, nem tela pra habilitar/configurar múltiplas
  receitas — é um toggle único ("Quadrantes") em Preferências, com a lógica de geração específica
  dela. ~~Se e quando uma segunda receita for proposta, aí sim vale generalizar.~~

  > **Revisado em 2026-08-24 — ver §5.9.** Generalizado antes de existir uma segunda receita de fato:
  > o gatilho não foi "receita 2 chegou", foi uma segunda opção de configuração dentro da própria
  > Quadrantes (sugestão de meta por histórico) somada à intenção declarada do mantenedor de propor
  > outras receitas em breve (fora de escopo desta sessão, ainda em estudo — o app pretende virar
  > ferramenta de migração para quem já tem histórico financeiro em outro app, caso de uso pessoal do
  > próprio mantenedor com 11 anos de dados no Organizze). Decisão consciente de generalizar com N=1
  > receita real, não N=2 — aceita porque o custo da tela em si é pequeno e a alternativa (inline em
  > Preferências) já estava ficando apertada com uma segunda config por receita.

#### Gestão de receitas (v2, decidido em 2026-08-24 — ver §5.9)

Tela dedicada em Preferências, substituindo o toggle único solto: cada receita ganha uma linha
(nome + toggle habilitar/desabilitar + ícone de engrenagem); a engrenagem abre uma subpágina de
configurações específica daquela receita. Ver §5.9 para o desenho completo e para a primeira
configuração real que ela hospeda (sugestão de meta por histórico, Quadrantes).

#### Pendente para uma iteração futura (registrado a pedido, não priorizado)

- **Tracking de "meses bem-sucedidos"**: histórico de quantos meses o usuário ficou dentro da meta
  em cada quadrante (ou no agregado dos 4), para dar visibilidade de tendência/consistência ao longo
  do tempo. Não desenhado ainda — nem a definição de "sucesso" (ficar ≤ 100% da meta? dos 4
  quadrantes juntos?) nem a superfície de UI foram discutidas.
- **Relatório/consulta de caixinhas arquivadas**: os quadrantes de meses encerrados ficam guardados
  (nada é apagado), mas sem nenhuma tela para revisitá-los na v1. Precisa de uma superfície de
  consulta histórica quando priorizado.

### 5.7 Arquivamento manual para caixinhas comuns (P-4, escopo geral — 2026-08-05)
Ao contrário da receita Quadrantes (§5.6, arquivamento automático), uma caixinha manual **nunca é
arquivada por causa da data** — o fim do período não dispara nada sozinho, fica só a critério do
usuário. Botão **"Arquivar"** no cabeçalho de `BudgetDetail.tsx`, ao lado de "Editar" — fora da zona
destrutiva do modal (arquivar não é excluir: dado e vínculos continuam intactos, é só um estado de
visibilidade). Confirmação simples antes de arquivar, no mesmo espírito da confirmação de exclusão
(§3), avisando que a caixinha sai da lista principal.

**Sem tela de "desarquivar" na v1** — mesma limitação já aceita para os quadrantes (§5.6): o dado
não se perde, mas reverter só será possível quando a superfície de consulta de arquivadas for
construída (v2, item já registrado em §5.6 como pendência futura). O diálogo de confirmação existe
justamente para deixar isso claro no momento da ação.

### 5.8 Representação técnica do arquivamento (2026-08-10)
Um único campo cobre os dois caminhos (§5.6 automático e §5.7 manual): `archivedAt?: string` — ISO
8601, ausente/`undefined` = caixinha ativa. Timestamp em vez de `boolean` pelo mesmo custo de
implementação, mas guarda "quando" de graça — útil pra ordenar/filtrar na futura tela de consulta
de arquivadas (v2) sem precisar de outro campo depois.

### 5.9 Framework de receitas + sugestão de meta por histórico (2026-08-24)

Motivação de produto: o mantenedor está migrando 11 anos de histórico financeiro do Organizze para o
Gimbo (via `scripts/sync_gimbo.py`) e pretende, em um futuro breve (ainda em estudo, fora de escopo
desta decisão), oferecer isso como ferramenta para outras pessoas migrarem de seus controles atuais.
Para quem já chega com histórico real, digitar a meta dos 4 Quadrantes "no escuro" desperdiça um dado
que o app já tem. As duas decisões abaixo foram tomadas juntas porque a segunda opção de configuração
da Quadrantes (a sugestão) é o próprio gatilho que tornou a tela de receitas genérica necessária —
ver revisão em §5.6.

#### 5.9.1 Sugestão de meta por histórico (Quadrantes)

- **Opt-in, aninhado sob a receita**: só aparece/faz efeito se "Quadrantes" já estiver habilitada.
  Configuração própria, **default desligado** — nunca muda o comportamento de quem não pediu.
- **Método**: mediana das despesas realizadas (`EXPENSE`, `isCashRealized` — mesmo critério de P-6)
  dentro do intervalo de dias daquele slot especificamente (ex.: Quadrante 2 = dia 9–16), uma
  observação por mês, olhando os **últimos 6 meses**. Mediana, não média — um mês fora da curva
  (conserto, viagem) não deve puxar a sugestão para cima ou para baixo.
- **É sugestão, não automação**: só pré-preenche o campo de meta no momento em que o usuário digitaria
  o valor manualmente; ele aceita, edita ou ignora antes de salvar. Nunca grava o `target` sem
  passar pela mesma tela/confirmação que já existe hoje.
- ~~Restrita à primeira geração do slot — nunca recalculada nas viradas de mês seguintes.~~
  **Revisado abaixo (2026-08-24) — ver segunda nota de revisão.** A herança de meta entre meses
  (§5.6, "cada novo lote herda o `target` da última caixinha existente com aquele `recipeSlot`")
  continua intocada — a mecânica de herança em si nunca vira meta rolante — mas o *gatilho* da
  sugestão deixou de ser "é a primeira geração do slot" (na prática, um evento único na vida
  inteira de cada slot, quase inatingível pelo usuário — ver a nota de revisão).
- **Fallback sem histórico suficiente**: se não houver dados o bastante no slot (conta nova, poucos
  meses de uso, ou um slot específico sem nenhum gasto na janela de 6 meses), a sugestão não é
  calculada — o campo fica vazio para preenchimento manual, com um **toast informativo** explicando o
  motivo (ex.: "Sem histórico suficiente no Quadrante 2 para sugerir uma meta — defina o valor
  manualmente."). Nunca sugere R$ 0 nem bloqueia a criação do lote.

> **Resolvido em 2026-08-24 (`BX-12`, ver `plan/v1/BACKLOG.md`).** Um ponto de "É sugestão, não
> automação" acima mereceu uma leitura pragmática na implementação: como a geração do lote mensal já
> era **automática e silenciosa** desde a `BX-07` (sem nenhuma tela/modal no momento da criação — o
> usuário só vê/edita a meta depois, abrindo a caixinha), não existe um "campo" para pré-preencher
> literalmente. A sugestão em vez disso vira o valor inicial de `target` diretamente (no lugar do `0`
> de sempre), continuando 100% editável pelo fluxo normal de edição — nunca bloqueia nem exige
> confirmação, mas também não pausa o boot silencioso para perguntar nada. Decisão validada com o
> humano em `EnterPlanMode` antes da implementação.

> **Revisado em 2026-08-24 (mesmo dia, `BX-12` correção) — bug real achado pelo mantenedor ao usar
> a feature.** O gatilho original ("sugestão só na primeira geração do slot, sem `lastInstance`")
> não é um evento que se repete a cada ativação — é uma janela **única na vida inteira de cada
> slot**: uma vez que qualquer instância de um `recipeSlot` já existiu (mesmo arquivada, mesmo
> excluída-e-recriada, BX-07 já garante isso), toda geração futura sempre acha um `lastInstance`
> pra herdar, para sempre. Como a engrenagem "Sugerir meta pelo histórico" só é alcançável depois
> que "Receita Quadrantes" já está ligada (mesma linha, `RecipeSettings.tsx`), a sequência real do
> usuário — ligar a receita primeiro, achar a engrenagem depois — chegava sempre tarde demais: a
> janela já tinha fechado no instante em que a receita foi ligada a primeira vez. Na prática, ligar
> a flag depois de já usar a receita **nunca tinha efeito nenhum**.
>
> **Correção:** novo campo `Budget.targetSource: 'auto' | 'manual'` — `'auto'` enquanto a meta veio
> de herança/sugestão e ninguém a confirmou à mão; `'manual'` a partir do instante em que o usuário
> edita a meta de uma caixinha de receita (trava a cadeia pra sempre, mesmo religando a flag depois).
> O gatilho da sugestão deixou de ser "é a primeira geração" e virou "o usuário ligou a flag agora"
> (`setQuadrantesInferFromHistory(true)`, `lib/budgetRecipes.ts` → `refreshQuadrantesSuggestions`):
> recalcula na hora toda caixinha Quadrantes **ativa** com `targetSource !== 'manual'`. Continua não
> sendo meta rolante — a virada de mês (`applyQuadrantesRecipe`) segue herança pura, sem recalcular
> nada; o recálculo só acontece nesse momento pontual, disparado pelo usuário. Schema:
> `CURRENT_SCHEMA_VERSION` 18→19 (memória), `PRAGMA user_version` 14→15 (físico,
> `migrations/v15.sql`). Decisão (entre duas propostas — a outra era um proxy mais simples,
> `target === 0`) tomada com o humano: `targetSource` explícito evita o risco de sobrescrever
> silenciosamente uma meta que o usuário genuinamente quisesse manter em R$ 0.

#### 5.9.2 Tela de gestão de receitas (generaliza o toggle único de §5.6)

- **Onde**: nova entrada em Preferências (Settings), substituindo a linha única do toggle
  "Quadrantes" hoje solta na seção. Lista de receitas — hoje uma linha, a "Quadrantes" — cada uma
  com: nome, toggle habilitar/desabilitar (mesmo comportamento do toggle atual, só reposicionado) e
  um ícone de engrenagem.
- **Engrenagem → subpágina dedicada**: clicar na engrenagem de uma receita navega para uma
  subpágina de configurações só dela (padrão de rota a definir na implementação — provavelmente
  `/settings` com um sub-estado, no mesmo espírito de `activeSection` já usado em `Settings/index.tsx`,
  em vez de uma rota top-level nova). É nessa subpágina que mora, por exemplo, o toggle "Sugerir meta
  pelo histórico" de §5.9.1 — a engrenagem só aparece/faz sentido quando a receita tem alguma
  configuração além de ligar/desligar.
- **Generalização deliberadamente pequena**: isso não introduz uma entidade "Receita" no schema nem
  um registro plugável de receitas — continua sendo o mesmo conceito de produto de §5.6 (módulo
  opt-in hardcoded). O que generaliza é só a **camada de apresentação** (lista + navegação para
  subpágina); a lógica de geração de cada receita continua sendo código específico dela, e a
  configuração de cada receita (ex.: `Settings.quadrantesInferFromHistory`) continua um campo próprio
  em `Settings`, não uma entrada num bag genérico — decisão a revisitar só se/quando o número de
  campos por receita começar a doer.
- **Sync**: `Settings.quadrantesInferFromHistory` (nome provisório) segue o mesmo tratamento de
  `Settings.quadrantesEnabled` — campo sincronizado entre dispositivos, não preferência local de
  `WorkspaceFile`.

---

## 6. Pendências que exigem revisão do humano

### 6.1 Produto — precisam de decisão antes da camada de dados

| # | Questão | Impacto |
|---|---------|---------|
| **P-1** | ~~Como um lançamento entra na caixinha?~~ **Resolvido (2026-08-05, §5.6): os dois.** Vínculo N:N manual continua existindo para caixinhas comuns; a receita "Quadrantes" popula o mesmo vínculo automaticamente por data. | Vínculo N:N único; a origem do vínculo (manual vs. receita) é o que muda |
| **P-2** | ~~Um lançamento pode estar em mais de uma caixinha?~~ **Resolvido (2026-08-05): sim, N:N.** Dentro da receita Quadrantes os 4 slots já são mutuamente exclusivos por construção (intervalos de data não se sobrepõem); nada impede a mesma transação de também estar numa caixinha manual (ex.: a passagem aérea conta pro "Quadrante 1" *e* pra "Viagem para Portugal" — métricas legítimas e diferentes sobre o mesmo lançamento). **Implementado em `BX-03` (2026-08-10)**: em memória, `Transaction.budgetIds?: string[]` — mesmo padrão de `tags`, não uma tabela de junção própria no `DataFile`; fisicamente, `transaction_budgets` (`transaction_id` + `budget_id`, mesma forma de `transaction_tags`). | `Transaction.budgetIds` (in-memory) / `transaction_budgets` (SQLite) |
| **P-3** | ~~Caixinha recorrente está no escopo?~~ **Resolvido (2026-08-05, §5.6): não como propriedade da caixinha individual.** Recorrência existe só no nível da receita "Quadrantes" (regenera o lote a cada virada de mês) — o modal de caixinha comum não ganha um toggle "repetir todo mês". | — |
| **P-4** | ~~O que acontece com uma caixinha depois do fim do período?~~ **Resolvido (2026-08-05).** Receita "Quadrantes" (§5.6): arquivamento **automático** na virada de mês. Caixinhas manuais (§5.7): arquivamento **manual**, a critério do usuário — o fim do período não dispara nada sozinho. Nenhum dos dois casos tem tela de consulta de arquivadas na v1 (deferido pra v2). | Botão "Arquivar" em `BudgetDetail.tsx`; filtro/aba de arquivadas fica pra v2 |
| **P-5** | ~~Caixinha do tipo receita faz sentido no produto?~~ **Resolvido (2026-08-05): sim, manter os dois tipos.** Cobre um caso de uso real que nenhuma outra tela resolve — "estou no caminho de bater minha meta de renda extra?" (Saúde Financeira olha renda já realizada; Patrimônio olha saldo acumulado; nenhuma responde isso). | Mantém o segmentado Despesa/Receita no modal e a régua de 4 estados — já pago no protótipo |
| **P-6** | ~~Lançamentos futuros/não pagos contam para o valor atual?~~ **Resolvido (2026-08-05): não — "valor atual" soma só `isCashRealized(tx)` (B-15, `utils.ts:46`), o mesmo critério já usado em Dashboard/Patrimônio/Fluxo de Caixa/Lançamentos.** Lançamento futuro fica vinculado (aparece na lista) mas não conta na soma, evitando progresso falso antes do dinheiro se mover de fato. | Aplica-se igual a caixinhas manuais e às geradas pela receita Quadrantes |
| **P-7** | ~~Compra parcelada — conta inteira ou parcela a parcela?~~ **Resolvido (2026-08-05): parcela a parcela — corolário direto do schema (cada parcela já é uma `Transaction` própria com seu `amount`/`date`, `types/index.ts:87-111`) + P-6 (só conta o realizado).** A receita Quadrantes já lida com isso de graça, varrendo por `date` de cada parcela. | Ver T-8 (nota de UX pra vincular a série inteira de uma vez) |

### 6.2 UX — decisões (2026-08-05)

| # | Questão | Decisão |
|---|---------|---------|
| **U-1** | Nomes longos truncam cedo no card de 4 colunas. Permitir 2 linhas de nome? | **Não** — mantém truncamento de 1 linha com reticências, comportamento atual preservado. |
| **U-2** | Mobile: a feature não tem entrada no bottom nav. Aceitável, ou merece substituir algum slot? | **Aceitável por ora** — Caixinhas não entra no bottom nav mobile; sem mudança de escopo mobile por enquanto. |
| **U-3** | Ordenação da lista: hoje é a ordem do mock. Configurável? | **Sim** — `<select>` em Preferências, mesmo padrão visual de `incomeWindowMonths`/`reserveTargetMonths` (`Settings/index.tsx`). Critérios: **Prazo** (vencimento mais próximo primeiro), **Progresso** (% decrescente), **Nome** (alfabética), **Criação** (mais recente primeiro — equivale à ordem atual do mock, é o padrão). |
| **U-4** | Não há estado visual para caixinha com período encerrado além do texto "período encerrado". | **CTA visual no card** ("Período encerrado" em destaque) — mas **não interativo**: o card inteiro continua sendo um único `Link` (§3), então o banner não pode ser um botão próprio (botão dentro de link é inválido e gera conflito de clique). Clicar em qualquer parte do card, banner incluso, leva ao detalhe; a ação "Arquivar" (§5.7) só existe lá. |

### 6.3 Técnico — quando virar feature real

Rastreamento de execução mora agora no épico **`BX-01` a `BX-11`** em `plan/v1/BACKLOG.md` (aberto
2026-08-10). Tabela abaixo mantida como registro histórico do que motivou cada item, com o
apontamento pra fase/item correspondente.

| # | Item | Fase/item em `BACKLOG.md` |
|---|------|---------|
| **T-1** | **Redirecionar após excluir**: a rota `/budgets/:id` deixa de existir; hoje cairia no fallback "sem dados". Precisa de `navigate('/budgets')`. | BX-06 |
| **T-2** | **Plural de verdade** em `budgets.linkedCount` / `budgets.daysLeft` / `deleteConfirmBody`. Segui a convenção existente (interpolação simples de `{{count}}`, como `health.months`) em vez de introduzir formas `_one`/`_other` só aqui — mas "os 1 lançamentos" fica errado. | BX-06 |
| **T-3** | ~~Schema: bump de `CURRENT_SCHEMA_VERSION` + migração DDL nova, e atualizar `SCHEMA_DDL`/`PRAGMA user_version` do `sync_gimbo.py` junto (armadilha recorrente registrada no CLAUDE.md — já mordeu em M-51 e M-64).~~ **Resolvido (2026-08-10).** `sync_gimbo.py` também mudou de lugar: estava em `data/` (gitignored, só numa máquina) e passou a ser versionado em `scripts/` — saída (`gimbo.db`) continua em `data/`. | BX-03 |
| **T-4** | **Sync/merge**: a nova entidade precisa de `updatedAt` e entrar no motor de merge (`lib/cloudSync/merge.ts`), incluindo `deletedIds`. | BX-09 |
| **T-5** | **Testes**: zero até agora. Precisa de unit tests das derivações (`budgetCurrent`/`budgetDelta`/`getBudgetStatus`, incluindo meta zero e período invertido) e um E2E do fluxo criar → associar → excluir. | BX-11 |
| **T-6** | **Demo mode**: `lib/demo.ts` precisa gerar caixinhas sintéticas, senão a tela fica vazia no deploy público. | BX-10 |
| **T-7** | ~~Registrar a feature no `PRD.md` (F-30) e o épico `BX-XX` no `BACKLOG.md`.~~ **Resolvido (2026-08-10)** — `PRD.md` §5 (F-30) e `BACKLOG.md` (épico "Caixinhas — F-30", `BX-01` a `BX-11`). | — |
| **T-8** | (P-7) "Associar lançamento" força vincular parcela por parcela, uma de cada vez, ao longo de vários meses. Um atalho "vincular a série inteira" (usando `installment.parentId` pra linkar as N parcelas — inclusive futuras — de uma vez) evitaria a fricção. Melhoria de UX, não bloqueia o modelo de dados. | BX-06 |

---

## 7. Estado de qualidade

Épico completo (`BX-01` a `BX-11`) implementado com testes unitários (derivações, receita
Quadrantes, `useDataStore`, merge) e E2E (`e2e/budgets.spec.ts`, 3 cenários × 2 projetos
Playwright). Números atuais de teste/cobertura em `CLAUDE.md` ("Estado Atual") — não duplicados
aqui para não ficarem obsoletos a cada mudança.

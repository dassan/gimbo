# Gimbo v2 — Requisitos

> **Versão inicial: 2026-12-31.** O que cada tela da v2 precisa fazer e como saber que está pronta.
>
> - **Por quê** (filosofia e decisões): `plan/v2/V2.md`
> - **Como se parece:** `design/v2/DESIGN.md`
> - **Em que ordem e por quem:** `plan/v2/BACKLOG.md`
>
> O `plan/v1/PRD.md` (F-1 a F-30) descreve a v1. A v2 cobre as mesmas funções, exceto Quadrantes; este
> documento registra só o que muda ou precisa ser definido. Se algo não estiver aqui nem nos
> documentos acima, a IA pergunta ao mantenedor.

---

## 1. Entregas

| Entrega | Conteúdo | Pronta quando |
|---|---|---|
| **1. Rotina diária** | Visão Geral/Início, Lançamentos, formulário/Captura, Cartões, busca ⌘K, alternância v1/v2; computador e celular | O mantenedor faz a rotina na v2 sem voltar à v1 para capturar, consultar ou pagar fatura |
| **2. Planejamento** | Caixinhas, Relatórios, Patrimônio, Saúde, Simulações, Configurações | A v1 não é mais necessária depois de o cofre estar aberto |
| **3. Entrada no app** | Onboarding, carregamento, cofre em outra aba, erros | Dá para usar o Gimbo do zero só pela v2 |
| **4. Assistente** | Teste de viabilidade; o resto depende do resultado | Decisão registrada no `V2.md` §5 |

Enquanto uma tela não existe na v2, o item de navegação abre a tela da v1, na mesma aba.

---

## 2. Regras de cálculo

Valem para todas as telas. Cada uma vive em `lib/`, com teste, e é o único lugar que faz a conta.

### 2.1 Saldo de hoje

- Usa `computeAccountBalances()` com `asOf` = hoje. Lançamento com data futura não entra, mesmo que
  esteja marcado como pago.
- **Transferência conta sempre como realizada** (`isCashRealized`), inclusive as ocorrências futuras
  de uma série. Sem o corte por data, o saldo sai errado: é o que acontece hoje na v1 (`B-45`).
- "Saldo Geral" soma as contas ativas com `includeInBalance`, sem cartões.

### 2.2 Fatura e limite do cartão

Três partes, separadas pelo **período da fatura** (`getTxInvoicePeriod`), nunca pela data da compra:

| Parte | Definição |
|---|---|
| **Fechada a pagar** | Fatura do período anterior, se já fechou e não foi quitada: total − pagamentos |
| **Atual** | Fatura que ainda recebe compras: total − pagamentos |
| **Futuras** | Períodos seguintes: parcelas, avulsos e recorrências, menos pagamentos |

- **Limite disponível = limite − fechada a pagar − atual − futuras.** Pode ficar negativo.
- Recorrência **sem data final** entra só nos próximos **12 meses**. O banco guarda ocorrências até
  24 meses à frente (`RECURRENCE_ROLLING_MONTHS`), então o corte precisa ser explícito.
- Séries com data final e parcelas entram inteiras.
- Faturas anteriores à última fechada são tratadas como quitadas, como na v1.
- **Faturas em aberto** (Visão Geral e Início) = soma de "fechada a pagar" + "atual" dos cartões.
- Estorno abate a fatura do período dele.

### 2.3 Passivo de cartão no Patrimônio

- Passivo = **fechada a pagar + atual + parcelas futuras**. Recorrências futuras **não** entram: são
  gasto previsto, não dívida.
- Vale para a v1 e a v2 (`NW-11`). O patrimônio exibido na v1 vai cair.
- A parcela que já está na fatura atual não pode ser contada de novo como futura. `getDebtBreakdown`
  separa por data, não por fatura; por isso o motor de §2.2 é a base, não ele.
- Saúde continua com "dívida total comprometida" por `getDebtBreakdown`: é outra pergunta.

### 2.4 Lançamentos: só caixa

- A lista e os totais mostram o que mexe nas contas, como na v1: **compra de cartão não aparece**, e
  a fatura entra no pagamento, na conta que pagou.
- Fluxo = receitas − despesas − pagamentos de fatura. Transferência entre contas não altera o fluxo.
- **Previsto no fim do mês** = saldo no fim do período + pendentes − faturas a vencer até lá. É o
  cálculo que hoje está em `pages/Transactions`; será extraído, não reescrito.

### 2.5 Caixinha

- **Toda caixinha nova pertence a uma conta** (que não seja cartão nem empréstimo). Ela representa
  dinheiro guardado ali. Várias caixinhas podem usar a mesma conta.

| Lançamento vinculado | Efeito na caixinha |
|---|---|
| Transferência **para** a conta da caixinha | Aporte (+) |
| Transferência **da** conta da caixinha | Resgate (−) |
| Receita na conta (rendimento, depósito) | Aporte (+) |
| Despesa paga pela conta | Resgate (−) |
| Qualquer outro | Não pode ser vinculado |

- Só conta o que já aconteceu: realizado **e** com data até hoje. Um aporte mensal agendado não
  aumenta a caixinha antes da hora.
- **Aportar** abre o formulário como **transferência** para a conta da caixinha; **Resgatar**, como
  transferência a partir dela. Também dá para vincular lançamentos existentes que se encaixem na
  tabela.
- **Caixinhas antigas, sem conta**, seguem com receitas − despesas vinculadas e mostram "Escolher
  conta". Ao escolher, vínculos que não se encaixam são listados antes de confirmar; nenhum
  lançamento é alterado.
- Se a conta for excluída, a caixinha volta a ficar sem conta.
- As geradas por Quadrantes não são listadas.

---

## 3. Telas

Todo item precisa também passar no "Pronto para revisão" do `design/v2/DESIGN.md` §12.5.

### 3.1 Visão Geral (computador) e Início (celular)

- **Topo, sem clique:** Saldo hoje (cartão preenchido), Faturas em aberto e Previsto no fim do mês.
- Logo abaixo, Contas e Cartões com barra de limite. Depois: próximos compromissos, últimos 7 dias,
  despesas por categoria.
- O período escolhido muda compromissos e categorias. **Nunca** muda Saldo hoje nem Faturas em aberto.
- "Últimos 7 dias" inclui compras de cartão, identificadas pelo cartão, sem total. No computador, ele
  substitui "2 de 4" e também "Últimos lançamentos", que mostraria o mesmo.
- **Aceite:** com uma transferência recorrente futura, o saldo de hoje não muda. Com fatura fechada e
  não paga, ela aparece em Faturas em aberto.

### 3.2 Lançamentos

- Regra de §2.4. Os mockups misturam compras de cartão na lista: ignorar.
- Quatro indicadores no computador; no celular, receitas, despesas e saldo do mês.
- Busca, tipo, conta, situação e tags. O filtro de tags da v1 não faz nada; na v2 ele funciona.
- Buscar um texto que só existe em compra de cartão mostra "Encontrado em cartões", com link.
- **Aceite:** para o mesmo período e conta, os totais são iguais aos da v1. Lista fluida com 25 mil
  lançamentos, medida em build de produção.

### 3.3 Formulário de lançamento e Captura

- Mesmo comportamento da v1: sugestão pela descrição, copiar, data futura desmarca "Pago", parcelas
  só na criação.
- **Situação não aparece em compra de cartão:** quem é paga é a fatura.
- **Edição de série:** "Só este" ou "Este e os próximos". **Exclusão de parcela ou recorrência:** as
  mesmas duas opções.
- O campo Caixinhas entra na entrega 2. Até lá, editar preserva os vínculos existentes.
- Vínculo com Quadrantes não aparece, mas é preservado ao salvar.
- **Aceite:** um lançamento criado na v2 é igual, no banco, ao criado na v1 com os mesmos dados.

### 3.4 Cartões

- Regra de §2.2, com a composição visível: fechada a pagar, atual, futuras e disponível.
- Navegação entre faturas, pagar (total ou parcial), ver e desfazer pagamento, mover para outra
  fatura, exportar.
- **Aceite:** entre o fechamento e o pagamento, o limite continua descontando a fatura fechada. Pagar
  devolve o valor ao limite uma única vez.

### 3.5 Busca (⌘K)

- Procura telas, ações, lançamentos (inclusive de cartão) e categorias. Tudo local.
- Sem Assistente, o campo não convida a perguntar: "Buscar lançamentos, telas e ações".

### 3.6 Caixinhas

- Regra de §2.5. Conta é obrigatória ao criar; meta e emoji também; prazo é opcional.
- **Aceite:** aportar nunca aumenta o Saldo Geral quando o dinheiro veio de outra conta do cofre.

### 3.7 Relatórios

- Montagem livre: agrupar por, métrica, granularidade, filtros. Relatório pode ser salvo com nome.
- Os cinco relatórios da v1 (Categorias, Entradas × Saídas, Contas, Tags, Faturas) viram modelos
  prontos. "Tag" precisa entrar em "Agrupar por"; o mockup não tem.
- **Aceite:** cada modelo dá os mesmos totais da aba correspondente na v1.

### 3.8 Patrimônio

- Regra de §2.3. Evolução de 12 meses, com a última avaliação repetida (`V2.md` §5.1). Resolve a
  parte histórica do `M-63b`; a projeção fica de fora.
- **Aceite:** o último ponto do gráfico é igual ao patrimônio líquido no topo.

### 3.9 Saúde

- Mesmos cálculos da v1. **Só o mês atual:** os motores dependem de hoje e a renda informada não tem
  histórico. O seletor de mês do mockup não entra nesta versão.

### 3.10 Simulações

- Horizonte de 6, 12, 24 ou 36 meses; hoje o motor é fixo em 12.
- Hipóteses na barra lateral, com liga/desliga, somadas à projeção atual.
- **Aceite:** com 12 meses, o resultado é igual ao da v1.

### 3.11 Configurações

- Cadastros, cofre, preferências, Backup & Sync, modificações recentes, reportar problema. No celular,
  a versão reduzida.
- O login do Google sempre volta para `/settings`. Quem saiu da v2 precisa voltar para a v2, sem
  mudar a URL autorizada no Google.
- **Quadrantes ligado:** a v1 continua gerando as caixinhas do mês; a v2 não mostra nem avisa.

---

## 4. Requisitos gerais

- **Idiomas:** português e inglês, como na v1. Textos da v2 em arquivos próprios.
- **Moeda:** segue a preferência do usuário; "R$" nos mockups é exemplo.
- **Valores ocultos:** preferência do aparelho, fora do sync. No celular, ligada ao abrir.
- **Sem dados pessoais** no repositório, em testes, capturas de tela ou PRs. Só dados fictícios.
- **Banco:** só campos e tabelas novos. Um aparelho que ainda não atualizou o app ignora os dados dos
  que já atualizaram, então as mudanças de banco vão juntas em **uma** migração (`V2-21`).

---

## 5. Pontos menores, com padrão adotado

Nenhum bloqueia. O padrão vale até o mantenedor decidir outra coisa.

| # | Ponto | Padrão |
|---|---|---|
| 1 | Barra inferior do celular sem Assistente | Três itens: Início, Lançamentos, Cartões |
| 2 | Bloco do Assistente na barra lateral, sem Assistente | Não aparece |
| 3 | Microfone no Assistente do celular | Fora: hoje o app bloqueia o microfone, e o reconhecimento de voz do navegador pode enviar áudio para fora |
| 4 | Caixinhas de uma conta somam mais que o saldo dela | Mostra o fato no detalhe, sem bloquear |
| 5 | Contador ao lado de "Lançamentos" | Pendentes vencidos até hoje. O mockup mostra o total do mês, que não pede ação |

# Gimbo Design System — v2

> Sistema visual da interface v2 (`/v2/*`, `src/v2/`). Fonte única para cores, tipografia,
> componentes e padrões de tela da v2. `design/v1/DESIGN.md` continua valendo para a v1.
>
> - **Filosofia e decisões de produto:** `plan/v2/V2.md`
> - **Telas:** projeto Stitch privado **Gimbo-v2** (índice em §14)
>
> **Dados pessoais:** as telas do Stitch não são públicas e podem conter dados reais. Nunca copie
> nomes, contas, valores, HTML ou imagens delas para este repositório. Exemplos em código, testes e
> documentos usam a persona fictícia "Ana Souza".

**Versão:** 2026-12-31, a partir do manifesto do design system e do HTML das telas de desktop, modo
escuro e celular. A v2 ainda não foi implementada; quando for, o código passa a ser o árbitro e este
documento deve ser atualizado junto.

**Como ler as marcações:**

- Sem marcação: está nas telas ou no manifesto.
- **[Canônico]**: as telas divergem entre si ou do modelo de dados; esta é a forma a implementar.
- **[Proposta]**: nenhuma tela cobre o caso; sugestão para não travar o desenvolvimento.
- As decisões do mantenedor sobre pontos em que as telas divergiam estão em §13 e já valem no texto.

---

## 1. Princípios

A v2 é **mineral e precisa**: superfícies claras de papel, contornos finos e números como
protagonistas.

1. **A tipografia faz a hierarquia.** O tamanho e o peso separam o que já aconteceu, o saldo de hoje
   e os compromissos futuros. Sombra e cor de fundo não fazem esse trabalho.
2. **Cada cor tem um significado.** Verde = saldo saudável, confiança, ação principal. Cobre =
   futuro, vencimento, atenção. Vermelho = saída, desvio negativo, destruição.
3. **Contorno em vez de sombra.** Cartões têm borda de 1 px. Só o que flutua tem sombra.
4. **Um único formulário de lançamento.** Criar, editar, aportar, resgatar e o que o Assistente
   preenche abrem o mesmo componente, já preenchido.
5. **O Assistente nunca grava sozinho** e sempre diz onde rodou.
6. **Privacidade não é isolamento.** Função com chamada externa é opcional, vem desligada e mostra o
   que sai do dispositivo.
7. **Nada pisca nem se anima continuamente.** A exceção é o esqueleto de carregamento (§9.4).
8. **O celular é um satélite do computador:** captura e consulta. O que é denso fica no desktop.

---

## 2. Diferenças em relação à v1

Não misture os dois sistemas na mesma tela.

| Aspecto | v1 (`design/v1/DESIGN.md`) | v2 |
| :--- | :--- | :--- |
| Primária | `#2D6A4F` | `#023727` |
| Acento | Âmbar `#D4A017` | Cobre `#C26D2D` / `#954A08` |
| Fundo | `#F4F5F0` | `#FCFCFA` |
| Separação de áreas | Superfície e sombra | Contorno de 1 px |
| Raio padrão | — | 6 px |
| Fonte | Inter | Figtree |
| Casing | Title Case em ações | Só a inicial maiúscula |
| Navegação no celular | Bottom nav da v1 | Início, Lançamentos, Assistente, Cartões |

---

## 3. Cores

Os componentes usam sempre o **nome do papel**, nunca o hex. Os prefixos `light-` e `dark-` dos
mockups não existem no código: o tema troca o valor da variável (§12.1).

### 3.1 Tokens

| Papel | Claro | Escuro | Uso |
| :--- | :--- | :--- | :--- |
| `primary` | `#023727` | `#A0D1BB` | Ação principal, item ativo, link, receita |
| `on-primary` | `#FFFFFF` | `#033828` | Texto sobre `primary` |
| `primary-container` | `#1F4E3D` | `#1F4E3D` | Hover do botão primário |
| `on-primary-container` | `#FFFFFF` | `#EBF9F2` | Texto sobre `primary-container` |
| `secondary` | `#954A08` | `#FFB787` | **Texto** de compromisso futuro, contador |
| `on-secondary` | `#FFFFFF` | `#512400` | Texto sobre `secondary` |
| `secondary-container` | `#FFEDE4` | `#8B4300` | Selo de atenção, bloco de data em destaque |
| `on-secondary-container` | `#733600` | `#FFDCC7` | Texto sobre `secondary-container` |
| `accent` | `#C26D2D` | `#C26D2D` | **Formas** em cobre: barras, pontos, bordas |
| `warning` | `#C26D2D` | `#C26D2D` | Igual a `accent`; use em contexto de alerta |
| `success` | `#1F4E3D` | `#1F4E3D` | Fundo de confirmação; como texto, prefira `primary` |
| `tertiary` | `#4D2320` | `#F9B6B0` | Reservado, sem uso nas telas |
| `on-tertiary` | `#FFFFFF` | `#4E2421` | Reservado |
| `tertiary-container` | `#FFEDEB` | `#683935` | Reservado |
| `on-tertiary-container` | `#4E2421` | `#FFDAD6` | Reservado |
| `error` | `#BA1A1A` | `#FFB4AB` | Saída, desvio negativo, ação destrutiva |
| `on-error` | `#FFFFFF` | `#690005` | Texto sobre `error` |
| `error-container` | `#FFDAD6` | `#93000A` | Fundo de erro, total devedor |
| `on-error-container` | `#93000A` | `#FFDAD6` | Texto sobre `error-container` |
| `background`, `surface` | `#FCFCFA` | `#121412` | Fundo da página |
| `on-background`, `on-surface` | `#1A1C1A` | `#E3E2DF` | Texto principal |
| `surface-dim` | `#DBDAD7` | `#121412` | Reservado |
| `surface-bright` | `#FCFCFA` | `#383938` | Reservado |
| `surface-container-lowest` | `#FFFFFF` | `#0D0F0D` | Ver §3.2 |
| `surface-container-low` | `#F7F7F4` | `#1A1C1A` | Barra lateral, área rebaixada |
| `surface-container` | `#EFEEEB` | `#1F201E` | Avatar, selo neutro, hover |
| `surface-container-high` | `#E9E8E5` | `#292A29` | Trilho de barra, selo numérico |
| `surface-container-highest` | `#E3E2DF` | `#343533` | Pressionado; grade de gráfico no claro |
| `surface-variant` | `#DCE5DE` | `#414944` | Seleção suave, selo de sucesso |
| `on-surface-variant` | `#414944` | `#C0C8C3` | Texto secundário, ícones |
| `outline` | `#717974` | `#8A938D` | Contorno forte, série "outros" |
| `outline-variant` | `#C0C8C3` | `#414944` | Contorno de cartão, divisor |
| `inverse-surface` | `#2F312F` | `#E3E2DF` | Toast |
| `inverse-on-surface` | `#F2F1EE` | `#2F312F` | Texto do toast |
| `inverse-primary` | `#A0D1BB` | `#396755` | Ícone do toast |

### 3.2 Superfícies por função

A escala não se inverte de forma mecânica no escuro: o cartão é a superfície **mais clara** no tema
claro, mas não pode ser a mais escura no tema escuro. Por isso, use estes papéis semânticos em vez
de `surface-container-*` direto nos componentes:

| Papel semântico | Claro | Escuro |
| :--- | :--- | :--- |
| `page` | `surface` | `surface` |
| `sidebar` | `surface-container-low` | `surface-container-low` |
| `card` (cartão, modal, painel, popover) | `surface-container-lowest` | `surface-container` |
| `inset` (área rebaixada, trilho de abas) | `surface-container-low` | `surface-container-low` |
| `field` (campo dentro de modal) | `surface-container-low` | `surface-container-high` |
| `raised` (aba ativa sobre `inset`) | `surface-container-lowest` | `surface-container-high` |
| `hover` | `surface-container` | `surface-container-high` |
| `fill` (selo neutro, bloco de data, avatar neutro, esqueleto) | `surface-container` | `surface-container-high` |
| `scrim` | `inverse-surface` a 40% | `#000000` a 60% |

### 3.3 Significado das cores em valores

| Situação | Cor | Forma |
| :--- | :--- | :--- |
| Receita, entrada, aporte | `primary` | `+ R$ 5.400,00` |
| Despesa ou resgate **em linha de lista ou tabela** | `on-surface` | `− R$ 84,90` |
| **Total** de despesas, saída agregada, desvio negativo | `error` | `− R$ 2.150,00` |
| Saldo de conta | `on-surface` | `R$ 4.250,00` |
| Saldo negativo | `error` | `− R$ 120,00` |
| Transferência | `on-surface-variant` | Sem sinal **[Proposta]** |
| Compromisso futuro, fatura aberta, parcela restante | `secondary` | `R$ 980,00` |
| Total devedor | `error` ou selo `error-container` | `R$ 2.480,00` |
| Dado apagado ou zerado | `on-surface` | `R$ 0,00` |

- Linha de despesa é neutra em todas as plataformas (§13.1): numa lista quase só de despesas, o
  vermelho deixa de destacar. Os mockups de desktop ainda mostram as linhas em vermelho.
- A cor **nunca é o único sinal**: há sempre `+` ou `−`, um ícone ou um rótulo.
- **[Canônico]** Sinal de menos tipográfico `−` (U+2212), seguido de espaço. As telas misturam hífen
  e `−`; o segundo tem a mesma largura do `+` e mantém a coluna alinhada.
- Estorno de cartão abate despesa. Aparece com `+` e o rótulo "Estorno", sem contar como receita.

### 3.4 Contraste

Medido contra WCAG 2.2 AA (4,5:1 para texto; 3:1 para texto grande e formas).

| Par | Razão | Regra |
| :--- | :--- | :--- |
| `primary` sobre branco | 13,3 | Livre |
| `error` sobre branco | 6,5 | Livre |
| `secondary` sobre branco | 6,4 | Use para texto em cobre |
| `accent` sobre branco | **3,8** | Só formas e texto grande, **nunca texto pequeno** |
| Branco sobre `accent` | **3,8** | **[Canônico]** O contador do sino usa `secondary`, não `accent` |
| `accent` sobre trilho `surface-container-high` | 3,1 | Aceito em barra de progresso |
| `outline-variant` sobre branco | **1,7** | Só decoração; não pode ser o único limite de um controle |
| `inverse-primary` sobre branco | **1,7** | Em gráficos, sempre com legenda e tabela |
| `primary` (escuro) sobre cartão | 9,6 | Livre |
| `accent` sobre cartão escuro | **4,3** | Só formas |

---

## 4. Tipografia

**Figtree** (400, 500, 600, 700) em tudo, inclusive nos números. Os tokens `mono-*` **não** são uma
fonte monoespaçada: são Figtree com `tabular-nums`.

| Token | Tamanho / linha | Peso | Espaçamento | Uso |
| :--- | :--- | :--- | :--- | :--- |
| `display-lg` | 36 / 42 | 700 | −0,75 px | Indicador principal, valor na Captura |
| `display-lg-mobile` | 28 / 34 | 700 | −0,5 px | Valor-herói no celular |
| `headline-lg` | 24 / 30 | 600 | −0,3 px | Título de página, indicador secundário |
| `headline-md` | 18 / 24 | 600 | −0,2 px | Título de cartão, modal e seção |
| `title-md` | 15 / 22 | 600 | 0 | Nome de item em lista |
| `body-md` | 14 / 21 | 400 | 0 | Corpo, texto de campo |
| `body-sm` | 12 / 18 | 400 | 0,1 px | Apoio, metadados, ajuda |
| `label-lg` | 13 / 18 | 600 | 0,1 px | Botão, link, rótulo de campo, navegação |
| `label-sm` | 11 / 16 | 600 | 0,4 px | Selo, chip, micro-rótulo em maiúsculas |
| `mono-md` | 14 / 20 | 600 | −0,1 px | Valor em lista |
| `mono-sm` | 12 / 16 | 500 | 0 | Valor em tabela, contador, período, atalho |

- Todo valor, data ou contagem que possa ser comparado em coluna usa `tabular-nums`.
- `label-sm` em maiúsculas (via CSS, não no texto) só como micro-rótulo **acima** de um valor ou
  grupo: "FATURA ATUAL", "ROTINA FINANCEIRA".
- Não use mais de um `display-lg` por cartão.

---

## 5. Espaço, forma, elevação e movimento

### 5.1 Espaçamento

| Token | px | Uso |
| :--- | :--- | :--- |
| `xs` | 4 | Entre rótulo e campo; dentro de grupos segmentados |
| `sm` | 8 | Entre ícone e texto; padding vertical de linha |
| `md` | 16 | Entre cartões da mesma grade; padding compacto; margem no celular |
| `lg` | 24 | Entre seções; padding de cartão no desktop |
| `xl` | 32 | Margem lateral da página no desktop |
| `section` | 40 | Respiro de estado vazio |

### 5.2 Raios

| Raio | Uso |
| :--- | :--- |
| 4 px | Selo, chip, aba, avatar de conta, bloco de data |
| **6 px** | **Padrão**: cartão, botão e campo no desktop |
| 8 px | Barra de comando, menu do perfil; botão e campo no celular |
| 12 px | Modal, popover, painel do celular, cartão no celular, cartão de Configurações e Onboarding |
| Total | Barra de progresso, interruptor, ponto de legenda, FAB, contador |

Selo e chip **não** são pílulas. As telas desviam em um ponto: a bolha do usuário no chat de desktop
(§8.9).

### 5.3 Elevação

| Nível | Sombra | Onde |
| :--- | :--- | :--- |
| Plano | nenhuma | Cartões, campos, botões, barra de comando |
| Sutil | `shadow-md` | Toast, FAB |
| Popover | `shadow-lg` | Menu do perfil, notificações, resultados do ⌘K |
| Modal | `shadow-xl` | Modal centralizado |

Todo elemento elevado também tem contorno, para funcionar no escuro (o toast usa a cor inversa).

### 5.4 Camadas

`20` cabeçalho fixo, barra inferior e rodapé fixo · `30` popover e painel do celular · `40` scrim e
modal · `50` toast **[Canônico]** (nas telas está em `40`; precisa ficar acima do modal).

### 5.5 Movimento

| Momento | Duração | Curva |
| :--- | :--- | :--- |
| Mudança de estado (hover, seleção) | 100 ms | `ease-out` |
| Entrada de superfície | 200 ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Saída de superfície | 140 ms | `cubic-bezier(0.3, 0, 1, 1)` |

Com `prefers-reduced-motion: reduce`, superfícies aparecem sem deslocamento e o esqueleto fica
estático. Nenhum mockup trata isso; é obrigatório no código.

---

## 6. Estrutura de página

### 6.1 Desktop

```text
┌──────────────┬───────────────────────────────────────────────┐
│ Barra lateral│ [Faixa de aviso, largura total, se houver]    │
│ 224 px       │ ┌ max 1152 px, margem 32, vertical 24 ──────┐ │
│              │ │ Título            Período   Ação principal│ │
│ Marca, Local │ │ Barra de comando                          │ │
│ Navegação    │ │ Indicadores                               │ │
│ Assistente   │ │ Conteúdo                                  │ │
│ Perfil       │ └───────────────────────────────────────────┘ │
└──────────────┴───────────────────────────────────────────────┘
```

**Barra lateral** (`sidebar`, borda direita, padding 16):

- **Marca:** símbolo de 24 px + "Gimbo" em `headline-md` + selo "Local".
- **Navegação:** ícone de 18 px + `label-lg`, padding 8, raio 6. Ativo: fundo `raised`, contorno e
  texto `primary`, com `aria-current="page"`. Hover: fundo `hover`, texto `on-surface`.
- **Itens:** Visão Geral, Lançamentos (com contador), Relatórios, Caixinhas, Patrimônio, Saúde,
  Simulações. Relatórios e Simulações aninham os itens salvos abaixo do próprio nome.
- **Assistente Gimbo:** micro-rótulo e até três perguntas em `body-sm`. **[Proposta]** Com o
  Assistente desligado, o bloco não aparece.
- **Rodapé:** avatar de 32 px, nome do cofre e "Privado" (abre o menu do perfil), sino e olho.
- **[Canônico]** A barra é fixa na altura da janela e rola por dentro; nos mockups ela cresce com a
  página.

**Cabeçalho da página:** `h1` em `headline-lg` à esquerda; à direita, seletor de período e **uma**
ação primária. Em telas de detalhe, o `h1` dá lugar a "‹ Voltar" e às ações do item, e o nome do item
vira o `h1` dentro do cartão de resumo.

**Grades recorrentes** (sempre com 16 px entre cartões):

| Grade | Uso |
| :--- | :--- |
| 3 colunas iguais | Indicadores da Visão Geral e do Patrimônio |
| 4 colunas (2 abaixo de 1024 px) | Indicadores de Lançamentos e do detalhe de caixinha |
| 2 colunas | Pares: contas e cartões, categorias e últimos lançamentos |
| 2/3 + 1/3 (24 px) | Detalhe do cartão; resumo da Saúde |
| Fluida + painel de 288 ou 320 px | Relatórios (288) e Simulações (320) |
| 224 px + conteúdo de até 768 px | Configurações |

### 6.2 Celular

Desenhado em 390 px. Coluna única de até 448 px, margem 16 px.

- **Barra superior fixa:** fundo `page`, borda inferior, botões de 44 px. Telas principais mostram
  título ou saudação, olho e sino; telas internas mostram voltar e título.
- **Barra inferior fixa:** 64 px, fundo `card`, borda superior, 4 colunas: Início, Lançamentos,
  Assistente, Cartões. Ícone sobre `label-sm`; o ativo fica em `primary`, com ícone preenchido.
- **FAB "+":** 56 px, redondo, `primary`, a 16 px da direita e 80 px da base. Abre a Captura.
- **Rodapé de ação:** em telas internas, a ação principal ocupa a largura toda, fixa na base, no
  lugar da barra inferior ("Pagar fatura").
- **Fim do conteúdo:** padding inferior de pelo menos 96 px, para nada ficar sob os fixos.
- **Área segura:** some `env(safe-area-inset-bottom)` a tudo que é fixo na base (os mockups não
  tratam; em PWA no iPhone é obrigatório).
- **Relatórios, Patrimônio, Saúde e Simulações** abrem pelo menu do perfil a tela "Melhor no
  computador". Caixinhas e Configurações têm versão própria reduzida.

### 6.3 Pontos de quebra

As telas cobrem só 390 e 1280 px. Decidido (§13.5): layout de celular
abaixo de 1024 px (`lg`) e de desktop a partir daí. As grades internas já reduzem colunas em `sm`,
`md` e `lg`.

---

## 7. Componentes básicos

Medidas em px. Onde houver duas, a segunda é a do celular.

### 7.1 Botões

| Variante | Aparência | Hover | Uso |
| :--- | :--- | :--- | :--- |
| Primário | `primary` / `on-primary` | `primary-container` / `on-primary-container` | Uma ação por região |
| Secundário | `card` + contorno, `on-surface` | `inset` | Cancelar, Editar, Exportar |
| Texto | `primary`, sem fundo | Sublinhado | Ver tudo, Limpar, Adicionar |
| Destrutivo | `error` / `on-error` | **[Proposta]** 90% de opacidade | Confirmação final em modal |
| Destrutivo discreto | Texto `error` | Fundo `error-container` | Excluir, Remover, Desconectar |
| Ícone | `card` + contorno, `on-surface-variant` | `hover` | Fechar, sino, olho |

- **Tamanho:** padding 16 × 8, `label-lg`, raio 6 (altura em torno de 34–40). No celular, altura
  mínima 44 e raio 8; a ação principal de um painel tem 48.
- **Botão de ícone:** 32 (28 em seletor de período e tabelas); no celular, 44.
- **Foco:** anel de 2 px em `primary` com `focus-visible`. **Desabilitado:** `surface-container-high`,
  `on-surface-variant`, 60% de opacidade, `cursor-not-allowed`.
- **Carregando [Proposta]:** mantém a largura, troca o rótulo pelo gerúndio ("Salvando…") e usa
  `aria-busy`.
- O rótulo é um verbo específico: "Registrar lançamento", "Pagar fatura". Nunca "OK" ou "Enviar".

### 7.2 Cartão

| Variante | Aparência | Uso |
| :--- | :--- | :--- |
| Contornado | `card`, contorno, padding 16 na vertical e 24 na horizontal (16 no celular) | Padrão |
| Preenchido | `primary` / `on-primary`, sem contorno | **O** indicador da tela; no máximo um |
| Em destaque | Contornado, com borda `primary` | Período atual, dia de hoje |
| Interativo | Contornado, padding 16; hover muda a borda para `primary` | Conta, caixinha |
| Rebaixado | `inset` + contorno, padding 16 | Bloco dentro de cartão, resumo em modal |

**Cabeçalho de cartão:** título em `headline-md`, apoio em `body-sm` ao lado, total ou ação à
direita, borda inferior e 8 px de respiro.

Cartão interativo é um `<button>` ou `<a>` de verdade, não uma `<div>` com clique.

### 7.3 Indicador

Micro-rótulo `label-sm` em maiúsculas, valor e apoio opcional em `body-sm`.

- **Principal:** centralizado, `display-lg`, com ícone ao lado do rótulo (Visão Geral).
- **Compacto:** alinhado à esquerda, `headline-lg` (Lançamentos, cartão, caixinha) ou `headline-md`
  (dentro de bloco rebaixado).

### 7.4 Selos

Padding 8 × 4, raio 4, `label-sm`, sem contorno.

| Variante | Cores | Exemplos |
| :--- | :--- | :--- |
| Sucesso | `surface-variant` / `primary` | Pago, Paga, Aporte, Local, Neste dispositivo |
| Atenção | `secondary-container` / `on-secondary-container` | Aberta, API externa, 2 hipóteses ativas |
| Erro | `error-container` / `on-error-container` | Resgate, Erro de sincronização |
| Neutro | `surface-container` / `on-surface-variant` | Pendente, categoria, tag |
| Numérico | `surface-container-high` / `on-surface`, `mono-sm` | Contagem ao lado de título |

**Situações [Canônico].** As telas usam "Conciliado", "Agendado" e "Débito", que não existem no
modelo. Use só o que é derivável dos dados:

| Objeto | Situação | Selo |
| :--- | :--- | :--- |
| Lançamento | Pago | Sucesso, `check_circle` |
| Lançamento | Pendente (inclusive com data futura) | Neutro, `schedule` |
| Fatura | Aberta | Atenção |
| Fatura | Parcial | Atenção **[Proposta]** |
| Fatura | Paga | Sucesso |
| Fatura | Prevista (mês futuro) | Neutro |

### 7.5 Seleção: abas, segmentos e chips

| Padrão | Contêiner | Ativo | Uso |
| :--- | :--- | :--- | :--- |
| Segmentado | `inset` + contorno, padding 4, raio 6 | Fundo `raised` + contorno | Abas, tipo de lançamento, troca de cartão |
| Chip de filtro | Nenhum | `surface-variant` / `primary` | Período, filtros de lista |
| Chip de sugestão | `surface-container` | — | Atalhos da barra de comando |

- Tipo de lançamento: a opção ativa ganha a cor do tipo: Despesa em `error`, Receita e
  Transferência em `primary`.
- **Celular:** chips de filtro com 44 px de altura e raio 8; ativo em `primary` / `on-primary`,
  inativo em `inset` com contorno.
- Semântica: `role="tablist"` quando troca de painel; `radiogroup` em escolha única de formulário;
  `aria-pressed` em filtro.

### 7.6 Campos de formulário

**[Canônico]** As telas têm três estilos de campo. O padrão é o do *Novo Lançamento*:

- **Rótulo** acima, `label-lg` em `on-surface`, com "(opcional)" em `body-sm`. Sem asterisco:
  marca-se o opcional, não o obrigatório.
- **Controle:** altura 40 (44 no celular), fundo `field`, contorno `outline-variant`, raio 6, padding
  lateral 16, texto `body-md`, placeholder `on-surface-variant`.
- **Foco:** borda `primary`. Os mockups removem o anel; no código, some um anel de 1 px `primary` no
  `focus-visible`, porque só a troca de cor da borda é sutil demais.
- **Erro [Proposta]** (tela pendente): borda `error`, mensagem `body-sm` em `error` abaixo, com
  ícone, `aria-invalid` e `aria-describedby`. Ao salvar, o foco vai ao primeiro campo inválido.
- **Desabilitado:** `inset`, 60% de opacidade.

| Campo | Particularidade |
| :--- | :--- |
| Valor | Prefixo "R$" fixo, `inputmode="decimal"`. No celular é o primeiro campo, em `display-lg` |
| Conta ou cartão | Se for cartão, mostra abaixo "Entra na fatura de jan. 2027" e "Trocar mês da fatura" |
| Tags, caixinhas | Campo com chips removíveis (`surface-variant` / `primary`) e entrada no fim |
| Observação | Recolhida em "+ Adicionar observação"; contador `0/140` |
| Busca | Ícone `search` de 15 px à esquerda, fundo `field` |

**Campo compacto** (painel lateral de Relatórios e Simulações): raio 4, padding 8 × 4, `body-sm`,
rótulo `label-sm`. Não use em modal.

### 7.7 Interruptor, caixa e opção

- **Interruptor:** 44 × 24, botão de 20; ligado em `primary`, desligado em `surface-container-high`
  com contorno. `role="switch"` e `aria-checked`. Versão de 28 × 16 só na barra de Simulações.
  **[Canônico]** Na Captura as telas usam 40 × 24; adote 44 × 24. A linha inteira é a área de toque.
- **Caixa de seleção:** 16 px, raio 4, marcada em `primary`.
- **Cartão de opção:** `role="radio"` com título, selo e descrição. Selecionado: borda de 2 px em
  `primary` (compense 1 px no padding para o conteúdo não pular). Indisponível: `inset`,
  `cursor-not-allowed` e o motivo escrito.
- Mudança em Configurações vale na hora e confirma com toast. Formulário com vários campos
  dependentes tem "Salvar".

### 7.8 Avatares

| Uso | Tamanho | Raio | Cores |
| :--- | :--- | :--- | :--- |
| Perfil | 32 / 44 | 6 / 8 | `primary` / `on-primary`, iniciais |
| Conta ou cartão em lista | 32 | 4 | `surface-container` + contorno; iniciais ou ícone |
| Conta em Configurações | 40 | 6 | `surface-variant` / `primary` |
| Categoria | 36 | 6 | `surface-variant` / `primary` ou `secondary-container` |
| Caixinha | 36; 44 no detalhe | 4; 6 | `surface-variant`, com o **emoji** da caixinha (§13.4) |
| Lançamento no celular | 40 | total | `inset` + contorno, ícone da categoria |

**Bloco de data:** 44 px de largura (40 em lista densa), raio 4, dia em `title-md` sobre mês em
`label-sm` maiúsculo. Fundo `surface-container`; `secondary-container` quando o compromisso merece
atenção. Use quando a lista **não** está agrupada por dia.

### 7.9 Barra de progresso

Trilho `surface-container-high`, raio total. Alturas: **10** no resumo de um detalhe, **8** em
cartão e ranking, **6** no celular. `role="progressbar"` com `aria-valuenow` e nome acessível.

| Uso | Cores |
| :--- | :--- |
| Caixinha | `accent` em andamento; `primary` ao atingir a meta **[Canônico]** |
| Limite de cartão | `primary` = fatura atual, `accent` = faturas futuras (rotule "Faturas futuras", não "Parcelas futuras"), trilho = disponível |
| Saúde | `primary` dentro da meta; `error` fora |
| Ranking de categorias | Ver §10.2 |
| Download | `primary` |

O texto ao lado sempre repete o número ("70% da meta", "Disponível R$ 2.400,00 de R$ 5.000,00").
Acima de 100% a barra para no fim e o texto diz o valor real.

### 7.10 Lista e tabela

**Linha de lista:** avatar ou bloco de data, título `title-md` + metadados `body-sm`, selo de
categoria e valor `mono-md` à direita. Divisor `outline-variant`, padding vertical 8 (16 quando a
linha é clicável). Título trunca com reticências; **o valor nunca trunca nem quebra**.

- Metadados separados por ` · `: "Alimentação · Cartão Roxo · 11 dez.".
- Parcela: "Parcela 3/10" nos metadados ou selo `3/10` ao lado do título.
- Agrupamento por dia: um cartão por dia, com a data em `headline-md`; o de hoje em destaque. No
  celular, a data vem fora do cartão, em `label-sm` maiúsculo ("HOJE, 30 DEZ.").

**Tabela** (Relatórios, Simulações): `<table>` real, cabeçalho em `inset` com `label-sm` maiúsculo,
células 8 × 8, texto à esquerda, números à direita em `mono-sm`; a coluna que importa em `mono-md`.
Rolagem horizontal dentro do cartão. Busca e "CSV" no cabeçalho do cartão.

Listas longas são virtualizadas. Resolva `Map`s pequenos no pai: nunca passe o `DataFile` ou o array
de lançamentos como prop de linha (`M-75`).

### 7.11 Ícones

**Material Symbols Outlined** em toda a v2 (§13.2). A v1 continua com `lucide-react`; não use as duas
bibliotecas na v2.

- **Tamanhos:** 18 px (navegação, botão), 15 px (dentro de texto e selo), 24 px (avatar grande),
  56 px (estado vazio).
- **Eixos:** `FILL` 0 e `wght` 400. `FILL` 1 só no item ativo da barra inferior do celular.
- **Acessibilidade:** o ícone tem sempre `aria-hidden="true"`, e o botão só de ícone tem
  `aria-label`. Sem isso, o leitor de tela lê o nome do glifo ("receipt_long").
- **Um componente `Icon`** recebe um nome de uma lista tipada. Não escreva o nome do glifo direto na
  tela: a fonte é um subconjunto (§12.3), e um nome fora dela aparece como texto.

| Conceito | Ícone |
| :--- | :--- |
| Visão Geral / Início (celular) | `dashboard` / `home` |
| Lançamentos | `receipt_long` |
| Relatórios | `pie_chart` |
| Caixinhas | `savings` |
| Patrimônio | `monitoring` |
| Saúde | `favorite` |
| Simulações | `calculate` |
| Cartões | `credit_card` |
| Assistente | `auto_awesome` |
| Receita / despesa / transferência | `trending_up` / `trending_down` / `swap_horiz` |
| Pago / pendente | `check_circle` / `schedule` |
| Mostrar / ocultar valores | `visibility` / `visibility_off` |
| Notificações | `notifications` |
| Modelo local | `memory` |

**Ícones de categoria.** O banco guarda nomes do Lucide (`Category.icon`), que a v1 continua lendo.
A v2 **não regrava** esses nomes: traduz na exibição e, ao editar uma categoria, salva o nome do
Lucide. Nome desconhecido vira `sell`.

| Salvo | v2 | Salvo | v2 |
| :--- | :--- | :--- | :--- |
| `utensils` | `restaurant` | `graduation-cap` | `school` |
| `shopping-cart` | `shopping_cart` | `tv` | `tv` |
| `car` | `directions_car` | `wrench` | `build` |
| `home` | `home` | `briefcase` | `work` |
| `heart` | `favorite` | `gift` | `redeem` |
| `plane` | `flight` | `tag` | `sell` |

A cor da categoria (`Category.color`) não é usada na v2 (§13.4).

### 7.12 Marca

Quadrado arredondado de 20 × 20 (raio 5, traço 2) em `primary`, com linha ascendente
`M7 13.5L10.5 10L13.5 13L17 8.5` e ponto final de raio 1,5 em `accent` (`secondary` no escuro), em
`viewBox` de 24. Usa 24 px na barra lateral e 28 px no onboarding.

---

## 8. Componentes compostos

### 8.1 Barra de comando

Cartão de raio 8 e padding 16 no topo da página. Borda `primary` enquanto há foco dentro.

- **Linha 1:** `auto_awesome` em `secondary`, campo sem borda, selo `⌘K` (`Ctrl K` fora do macOS) e
  botão "Executar".
- **Linha 2**, após divisor: "Atalhos:" ou "Sugestões:" com chips e, à direita, o intervalo ativo em
  `label-lg` `primary`.

| Entrada | Resultado |
| :--- | :--- |
| Texto com Assistente **desligado** | Busca local em lançamentos, categorias, ações e telas |
| Pedido de escrita, Assistente ligado | Abre o formulário existente, preenchido, com a faixa de revisão |
| Pergunta, Assistente ligado | Abre o chat com a pergunta respondida |

**Resultados:** popover logo abaixo, raio 12, grupos com micro-rótulo e divisor; item de padding 8,
o selecionado em `inset` com contorno e "Enter" à direita. Rodapé com "↑↓ navegar · Enter abrir ·
Esc fechar" e o aviso "Assistente desligado. Ative em Configurações → Assistente". Semântica de
`combobox` + `listbox` com `aria-activedescendant`.

### 8.2 Seletor de período

Caixa `card` com contorno e padding 4: chevrons de 28 px em volta de `calendar_today` e do período
em `mono-sm` ("Dezembro de 2026"), divisor vertical e chips. Os chips variam por tela:

| Tela | Chips |
| :--- | :--- |
| Visão Geral, Lançamentos | Este mês, 30 dias, Próx. 90 dias, Personalizado |
| Relatórios | 6 meses, 12 meses, Personalizado (entre outros) |
| Simulações | 6, 12, 24 e 36 meses |
| Saúde, cartão | Só os chevrons |

No celular: cartão de largura total com chevrons de 44 px e "Dezembro 2026" no centro.

### 8.3 Modal (desktop)

- **Largura:** 448 (confirmação), 576 (pagar fatura), 672 (lançamento). Máximo de 90% da altura, com
  rolagem só no corpo.
- **Superfície:** `card`, contorno, raio 12, `shadow-xl`, sobre `scrim`.
- **Cabeçalho:** 24 × 8, título `headline-md`, botão fechar de 32 e borda inferior.
- **Corpo:** padding 16 em formulários, 24 em confirmações; campos em 2 colunas.
- **Rodapé:** borda superior, ações à direita: Cancelar e a primária. Ação extra, como "Registrar e
  criar outro", fica à esquerda.
- **Comportamento:** `role="dialog"`, `aria-modal`, foco preso, foco inicial no primeiro campo, `Esc`
  fecha, foco volta à origem. Com alterações não salvas, confirme antes de descartar **[Proposta]**.

### 8.4 Painel que sobe da base (celular)

Substitui o modal. `card`, cantos superiores 12, alça de 36 × 4 em `outline-variant`, cabeçalho com
fechar de 44, corpo rolável e rodapé fixo. Scrim em `on-surface` a 50%.

- Altura máxima: 88% da janela; 75% para um seletor aberto sobre a Captura.
- Opções de seletor: 44 de altura; a escolhida em `surface-variant` / `primary` com `check`.
- Arrastar para baixo fecha, mas nunca é o único meio.

### 8.5 Formulário de lançamento

O componente mais importante da v2. Desktop: modal de 672. Celular: painel "Captura".

| Ordem | Desktop | Celular |
| :--- | :--- | :--- |
| 1 | Tipo: Despesa, Receita, Transferência | Valor em `display-lg` |
| 2 | Valor · Data | Tipo |
| 3 | Descrição | Descrição |
| 4 | Conta ou cartão · Categoria | Conta ou cartão |
| 5 | Situação · Tags | Data · Situação |
| 6 | Repetição · Caixinhas | Parcelar? · Repetir? |
| 7 | Opções de parcela ou recorrência | Categoria · Caixinha · Tags |
| 8 | Observação | Observação |

**Regras:**

- Em **Transferência**, a categoria dá lugar a "Conta de destino".
- A ação diz o que será salvo: "Registrar lançamento" no desktop; "Salvar despesa", "Salvar receita"
  ou "Salvar transferência" no celular.
- **[Canônico]** Parcelamento é sempre mensal; recorrência é semanal, quinzenal ou mensal, com data
  final opcional. Ignore "Semanas", "Anos" e "Anual" dos mockups: o modelo não tem essas opções.
- **Edição e exclusão de série:** pergunta "Só este" ou "Este e os próximos". No celular, a série é
  somente leitura, com a nota "editar a série é melhor no computador".
- **Preenchido pelo Assistente:** faixa no topo, "Preenchido pelo Assistente — revise antes de
  salvar", com selo de onde rodou.
- **Aportar e Resgatar** abrem este formulário com a caixinha vinculada, como transferência para a
  conta da caixinha ou a partir dela (`plan/v2/PRD.md` §2.5). Não existe painel próprio. No desktop, o detalhe da caixinha também permite vincular
  lançamentos já existentes.
- Ao salvar: fecha e mostra toast com "Ver".

### 8.6 Pagar fatura

Modal de 576 (painel no celular): resumo do cartão em bloco rebaixado, conta pagadora com saldo,
valor, data e observação. Valor menor que o total é permitido e deixa a fatura "Parcial".

**[Canônico]** O texto do mockup ("registrado como transferência entre contas") está errado:
pagamento de fatura é um tipo próprio. Use: "O pagamento sai da conta escolhida e quita a fatura.
Não conta como nova despesa."

### 8.7 Confirmação destrutiva

Modal de 448 com ícone de 36 em `error-container`, título em forma de ação ("Excluir lançamento"),
pergunta que cita o item, resumo em bloco rebaixado e uma linha com a **consequência** ("Os
lançamentos vinculados continuam no extrato"). Foco inicial em Cancelar. O botão repete o verbo do
título, nunca "Sim".

### 8.8 Avisos

| Tipo | Quando | Forma |
| :--- | :--- | :--- |
| Toast | Resposta a uma ação do usuário | Canto inferior direito, `inverse-surface`, 2,8 s, `role="status"` |
| Notificação | Evento do sistema | Lista no sino, só durante a sessão |
| Faixa | Estado que persiste | Largura total acima do conteúdo |
| Alerta no lugar | Problema de uma seção | `error-container` a 40% + borda `error`, na altura e com o link de ação da faixa, `role="alert"` |

- **Toast** com ação ("Ver", "Desfazer") fica 6 s e pausa no foco e no hover **[Proposta]**. No
  celular, acima da barra inferior; com um painel aberto, no topo, para não cobrir os botões dele.
- **Faixa:** 32 × 8, `body-sm`, ação sublinhada e dispensar. Atenção: `secondary-container` com borda
  `accent`. Informação: `surface-variant`. Uma por vez, na prioridade de `activeBanner` (`shell/`).
  Exemplos: backup em pasta desconectado, modo demonstração.
- **Notificações:** popover de 360, raio 12, acima do rodapé da barra lateral. Item com ícone de 32
  redondo, texto `body-sm`, tempo relativo, ação e dispensar. Não lida: fundo `inset` e ponto de 8 px
  em `accent` com texto acessível. Rodapé: "As notificações valem só para esta sessão e somem ao
  recarregar". Contador do sino: 16 px, `secondary` / `on-secondary`, "9+" acima de nove.

### 8.9 Assistente

| Elemento | Desktop | Celular |
| :--- | :--- | :--- |
| Coluna | Até 768 | Largura total |
| Usuário | Direita, `surface-container` + contorno, pílula | Direita, `primary` / `on-primary`, raio 12, até 85% |
| Assistente | Sem bolha, avatar de 32 | Cartão contornado, raio 12, até 92% |
| Entrada | Barra de comando fixa na base | Campo + microfone + enviar, acima da barra inferior |

**[Canônico]** A pílula do desktop quebra com texto de várias linhas: use raio 12.

Toda resposta traz:

1. **Onde rodou:** "Neste dispositivo" (sucesso) ou "API externa" (atenção).
2. **Idade dos dados** no celular: "Dados de hoje, 08:40".
3. **Como chegou lá**, recolhido no desktop: passos, "Ver consulta" com o SQL e o que saiu do
   navegador (ou "Nada saiu do seu navegador").
4. **Resultado** em cartão numérico, seguido de Copiar e Gerar novamente.

Escrita mostra uma prévia compacta com "Revisar e salvar", que abre o formulário. O botão de envio
tem o nome acessível "Perguntar". A conversa some ao recarregar, e a tela diz isso.

**Estados:** desligado (explica e leva a Configurações), baixando modelo (barra, MB e cancelar),
pensando (texto estático, sem pontos pulando), erro **[Proposta]** (o que houve e "Tentar de novo").

**Configuração** (Configurações → Assistente): interruptor geral desligado por padrão, escolha entre
"Neste dispositivo" e "API externa", e o cartão "O que sai do dispositivo", com colunas "Enviado à
API" e "Nunca enviado". A confirmação antes de gravar aparece ligada e **bloqueada**.

---

## 9. Estados

### 9.1 Valores ocultos

Todo valor monetário passa por um único componente (§12.3). Com valores ocultos, o texto vira
`R$ ••••••`, sem sinal e sem cor de receita ou despesa, com nome acessível "valor oculto". No celular
isso vem **ligado ao abrir**, por padrão.

**[Proposta]** (tela pendente) Também escondem: eixo e dica de gráfico, percentuais que permitam
deduzir um valor, título de notificação com valor e resultado do Assistente. O formato do gráfico e
as barras continuam visíveis.

### 9.2 Vazio

Cartão centralizado de até 448, raio 12, padding 32: ícone de 56 em `outline-variant`, título em
`headline-lg` ("Seu cofre está vazio"), uma frase e **uma** ação. Os indicadores zerados continuam
visíveis, em `on-surface`.

Diferencie os casos: **nunca houve dados** convida a criar; **o filtro não achou nada** oferece
"Limpar filtros".

### 9.3 Interação

| Estado | Tratamento |
| :--- | :--- |
| Hover | Fundo `hover` ou borda `primary`; nunca muda o tamanho |
| Foco | Anel de 2 px em `primary`, `focus-visible` |
| Pressionado **[Proposta]** | `surface-container-highest` |
| Selecionado | `surface-variant` / `primary` |
| Desabilitado | 60% de opacidade, com motivo em texto quando não for óbvio |

### 9.4 Carregamento

Esqueleto com a **mesma grade** da tela final: blocos `surface-container` de raio 6 com pulso suave,
sem brilho correndo. Títulos fixos aparecem de imediato. `aria-busy` no contêiner e o esqueleto com
`aria-hidden`. Mostre só se passar de 200 ms **[Proposta]**.

### 9.5 Erro e bloqueio

- **Erro genérico** (sem tela): cartão como o vazio, "Algo deu errado", "Recarregar" e
  "Reportar problema".
- **Reportar problema:** mostra a prévia exata do relatório técnico; nada é enviado sem ação.
- **Cofre aberto em outra aba:** tela inteira, "Usar aqui" (primário) e "Cancelar".

---

## 10. Gráficos

### 10.1 Regras gerais

- **Grade:** só linhas horizontais de 1 px; `surface-container-highest` no claro e
  `outline-variant` a 60% no escuro. Linha de base em `outline-variant`. Sem eixo vertical.
- **Eixos:** 11 px em `on-surface-variant`; valores abreviados ("R$ 15 mil"); período atual em
  `primary` 600.
- **Linha:** 2,5 px, pontas redondas, `primary`. Área opcional em `surface-variant` a 50%. Pontos de
  raio 4; o último preenchido.
- **Referência:** linha de 2 px tracejada `5 4` em `secondary`. A projeção sem hipóteses usa esse
  estilo.
- **Barra:** 44 px de largura máxima, topo com raio 2, base reta.
- **Legenda:** ponto de 10 px + `body-sm`, abaixo do gráfico, após divisor.
- **Tooltip [Proposta]:** `card`, contorno, `shadow-lg`, valores em `mono-sm`; também por teclado.
- **Acessibilidade:** `role="img"` com resumo em texto e uma tabela com os mesmos dados na tela.
- As cores vêm das variáveis CSS (`var(--color-primary)`), nunca de hex. Os SVGs dos mockups têm hex
  fixo; não os copie.

### 10.2 Cores de séries

**[Canônico]** Os mockups empilham `primary` ao lado de `primary-container` (contraste de 1,4 entre
si) e, no escuro, repetem a mesma cor em duas séries. Alterne verde e cobre, com 2 px da cor do
cartão entre segmentos:

| Ordem | Claro | Escuro |
| :--- | :--- | :--- |
| 1 | `#023727` | `#A0D1BB` |
| 2 | `#C26D2D` | `#C26D2D` |
| 3 | `#A0D1BB` | `#EBF9F2` |
| 4 | `#954A08` | `#6BA38B` |
| Outros | `#717974` | `#8A938D` |

- No máximo quatro séries e "Outros". Mais que isso, use tabela.
- A cor segue a posição no ranking, e fica fixa enquanto o filtro não muda.
- A ordem reduz a ambiguidade entre vizinhos, mas não garante distinção só pela cor (4 e "Outros"
  têm luminosidade próxima). Legenda na mesma ordem e tabela são obrigatórias.
- **Ranking em barras horizontais:** todas em `primary`; o comprimento já informa. As telas alternam
  cores sem que elas signifiquem algo.
- **Receitas × despesas:** `primary` e `error`.

---

## 11. Voz e conteúdo

Português do Brasil, "você", tom sereno e factual. Diz o que aconteceu e o que fazer; não julga
gasto, não comemora com exclamação.

| Regra | Certo | Errado |
| :--- | :--- | :--- |
| Só a inicial maiúscula | Próximos compromissos | Próximos Compromissos |
| Verbo específico | Registrar lançamento | OK, Enviar |
| Erro com saída | O navegador perdeu o acesso à pasta. Reconectar | Erro inesperado |
| Hipótese, não cenário | 2 hipóteses ativas | Cenário ativo |
| Projeção sem hipóteses | Projeção atual | Cenário base |

**Casing [Canônico]:** o manifesto pede só a inicial maiúscula, mas várias telas usam Title Case em
títulos de cartão. Siga o manifesto. Exceções: nomes de telas e seções do produto (Visão Geral,
Backup & Sync).

| Formato | Exemplo |
| :--- | :--- |
| Data completa | `11 dez. 2026` |
| Data curta | `11 dez.` (sempre com ponto, inclusive no celular) |
| Intervalo | `01 dez. – 31 dez. 2026` |
| Mês | `Dezembro de 2026`; curto `Dez. 2026` |
| Moeda | `R$ 1.234,56`, `+ R$ 5.400,00`, `− R$ 42,00` |
| Taxa mensal | `R$ 150,00/mês` |
| Percentual | `12,5%` |
| Tempo relativo | `há 2 min`, `há 3 h` |

**Vocabulário:** cofre, lançamento, fatura, parcela, caixinha, aportar, resgatar, hipótese, reserva
de emergência. Tipos de conta sempre por tradução, nunca o enum. Todo texto passa pelo i18n.

---

## 12. Implementação

### 12.1 Tokens no Tailwind 4

A v1 já define `--color-primary`, `--color-surface` e outros em `app/src/index.css`, com outros
valores. **Mantenha os mesmos nomes e troque os valores num escopo da v2**, sem alterar os da v1.

`V2Layout` marca `data-ui="v2"` no `<html>` ao montar e remove ao desmontar. O atributo precisa estar
no `<html>`, e não numa `<div>`, para alcançar o fundo do `body` e o que for renderizado em portal.
Arquivo sugerido, importado por `index.css`: `app/src/v2/theme.css`.

```css
/* Tokens que a v1 não tem: registrados para o Tailwind gerar as classes. */
@theme {
  --color-secondary: #954a08;
  --color-on-secondary: #ffffff;
  --color-secondary-container: #ffede4;
  --color-on-secondary-container: #733600;
  --color-accent: #c26d2d;
  --color-warning: #c26d2d;
  --color-success: #1f4e3d;
  --color-surface-variant: #dce5de;
  --color-inverse-surface: #2f312f;
  --color-inverse-on-surface: #f2f1ee;
  --color-inverse-primary: #a0d1bb;

  /* Papéis de superfície (§3.2) */
  --color-sidebar: #f7f7f4;
  --color-card: #ffffff;
  --color-inset: #f7f7f4;
  --color-field: #f7f7f4;
  --color-raised: #ffffff;
  --color-hover: #efeeeb;
  --color-fill: #efeeeb;
  --color-scrim: rgb(47 49 47 / 0.4);

  /* Séries de gráfico (§10.2) */
  --color-series-1: #023727;
  --color-series-2: #c26d2d;
  --color-series-3: #a0d1bb;
  --color-series-4: #954a08;
  --color-series-other: #717974;

  /* Tipografia (§4) */
  --text-display-lg: 2.25rem;
  --text-display-lg--line-height: 2.625rem;
  --text-display-lg--letter-spacing: -0.75px;
  --text-display-lg--font-weight: 700;
  --text-display-lg-mobile: 1.75rem;
  --text-display-lg-mobile--line-height: 2.125rem;
  --text-display-lg-mobile--letter-spacing: -0.5px;
  --text-display-lg-mobile--font-weight: 700;
  --text-headline-lg: 1.5rem;
  --text-headline-lg--line-height: 1.875rem;
  --text-headline-lg--letter-spacing: -0.3px;
  --text-headline-lg--font-weight: 600;
  --text-headline-md: 1.125rem;
  --text-headline-md--line-height: 1.5rem;
  --text-headline-md--letter-spacing: -0.2px;
  --text-headline-md--font-weight: 600;
  --text-title-md: 0.9375rem;
  --text-title-md--line-height: 1.375rem;
  --text-title-md--font-weight: 600;
  --text-body-md: 0.875rem;
  --text-body-md--line-height: 1.3125rem;
  --text-body-md--font-weight: 400;
  --text-body-sm: 0.75rem;
  --text-body-sm--line-height: 1.125rem;
  --text-body-sm--letter-spacing: 0.1px;
  --text-body-sm--font-weight: 400;
  --text-label-lg: 0.8125rem;
  --text-label-lg--line-height: 1.125rem;
  --text-label-lg--letter-spacing: 0.1px;
  --text-label-lg--font-weight: 600;
  --text-label-sm: 0.6875rem;
  --text-label-sm--line-height: 1rem;
  --text-label-sm--letter-spacing: 0.4px;
  --text-label-sm--font-weight: 600;
  --text-mono-md: 0.875rem;
  --text-mono-md--line-height: 1.25rem;
  --text-mono-md--letter-spacing: -0.1px;
  --text-mono-md--font-weight: 600;
  --text-mono-sm: 0.75rem;
  --text-mono-sm--line-height: 1rem;
  --text-mono-sm--font-weight: 500;

  /* Movimento (§5.5) */
  --ease-surface-enter: cubic-bezier(0.2, 0, 0, 1);
  --ease-surface-exit: cubic-bezier(0.3, 0, 1, 1);
}

/* Nomes que a v1 também usa: valores da v2, só quando ela está montada. */
:root[data-ui='v2'] {
  --font-sans: 'Figtree', system-ui, sans-serif;
  --color-primary: #023727;
  --color-on-primary: #ffffff;
  --color-primary-container: #1f4e3d;
  --color-on-primary-container: #ffffff;
  --color-tertiary: #4d2320;
  --color-on-tertiary: #ffffff;
  --color-tertiary-container: #ffedeb;
  --color-on-tertiary-container: #4e2421;
  --color-surface: #fcfcfa;
  --color-surface-container-lowest: #ffffff;
  --color-surface-container-low: #f7f7f4;
  --color-surface-container: #efeeeb;
  --color-surface-container-high: #e9e8e5;
  --color-surface-container-highest: #e3e2df;
  --color-on-surface: #1a1c1a;
  --color-on-surface-variant: #414944;
  --color-outline: #717974;
  --color-outline-variant: #c0c8c3;
  --color-error: #ba1a1a;
  --color-on-error: #ffffff;
  --color-error-container: #ffdad6;
  --color-on-error-container: #93000a;
}

:root.dark[data-ui='v2'] {
  --color-primary: #a0d1bb;
  --color-on-primary: #033828;
  --color-primary-container: #1f4e3d;
  --color-on-primary-container: #ebf9f2;
  --color-secondary: #ffb787;
  --color-on-secondary: #512400;
  --color-secondary-container: #8b4300;
  --color-on-secondary-container: #ffdcc7;
  --color-tertiary: #f9b6b0;
  --color-on-tertiary: #4e2421;
  --color-tertiary-container: #683935;
  --color-on-tertiary-container: #ffdad6;
  --color-surface: #121412;
  --color-surface-container-lowest: #0d0f0d;
  --color-surface-container-low: #1a1c1a;
  --color-surface-container: #1f201e;
  --color-surface-container-high: #292a29;
  --color-surface-container-highest: #343533;
  --color-surface-variant: #414944;
  --color-on-surface: #e3e2df;
  --color-on-surface-variant: #c0c8c3;
  --color-outline: #8a938d;
  --color-outline-variant: #414944;
  --color-error: #ffb4ab;
  --color-on-error: #690005;
  --color-error-container: #93000a;
  --color-on-error-container: #ffdad6;
  --color-inverse-surface: #e3e2df;
  --color-inverse-on-surface: #2f312f;
  --color-inverse-primary: #396755;

  --color-sidebar: #1a1c1a;
  --color-card: #1f201e;
  --color-inset: #1a1c1a;
  --color-field: #292a29;
  --color-raised: #292a29;
  --color-hover: #292a29;
  --color-fill: #292a29;
  --color-scrim: rgb(0 0 0 / 0.6);

  --color-series-1: #a0d1bb;
  --color-series-2: #c26d2d;
  --color-series-3: #ebf9f2;
  --color-series-4: #6ba38b;
  --color-series-other: #8a938d;
}
```

O bloco compila com o Tailwind 4 e o `index.css` atuais e gera as classes esperadas. Falta validar o
resultado visual no app.

### 12.2 Traduzir as classes dos mockups

As telas usam a escala do Tailwind 3 com nomes próprios. **Os nomes de raio mudam de valor:**

| Mockup | Valor | Tailwind 4 no app |
| :--- | :--- | :--- |
| `rounded-xs` | 4 px | `rounded-sm` |
| `rounded` | 6 px | `rounded-md` |
| `rounded-md` | 8 px | `rounded-lg` |
| `rounded-lg` | 12 px | `rounded-xl` |
| `gutter-xs`, `sm`, `md`, `lg`, `xl` | 4, 8, 16, 24, 32 | `1`, `2`, `4`, `6`, `8` (`p-4`, `gap-2`) |
| `section` | 40 | `10` |
| `light-x`, `dark-x` | — | O papel sem prefixo |
| `bg-light-surface-container-lowest` em cartão | — | `bg-card` |
| `duration-state-change` | 100 ms | `duration-100 ease-out` |
| `font-label`, `font-mono` etc. | — | Remova; tudo é Figtree |

### 12.3 Armadilhas

- **`cn()` apaga classes de tipografia.** `cn('text-label-lg text-primary')` devolve só
  `text-primary`: o `tailwind-merge` não conhece os tokens novos e os trata como cor. Configure
  `extendTailwindMerge({ extend: { theme: { text: [...] } } })` com todos os tokens de §4 **antes**
  de criar componentes, com teste.
- **Não use `dark:`.** O app troca de tema pela classe `.dark`, mas não declara `@custom-variant`;
  por isso `dark:` segue o sistema operacional. Com as variáveis de §12.1 ela é desnecessária.
- **Avisos do `shell/` herdam os tokens da v2** quando ela está montada. Um deles usa `bg-tertiary`,
  que é vermelho na v1 e marrom-escuro aqui. Revise as faixas e os toasts na primeira tela.
- **Nada de CDN.** Os mockups carregam Tailwind, Figtree e ícones de fora; a CSP só aceita `'self'`,
  e buscar fonte no Google contraria a promessa do produto (`SEC-15`). Hospede a Figtree variável
  (400–700) em `app/public/fonts/`, com licença e procedência no `README.md` da pasta.
- **Material Symbols também é hospedada pelo app.** Gere um subconjunto só com os glifos da lista
  tipada do `Icon`, mantendo o eixo `FILL`; a fonte completa é grande demais para o PWA. Use
  `font-display: block` e largura fixa de `1em` com `overflow: hidden`, para o nome do glifo não
  aparecer durante o carregamento. Ícone novo exige regenerar o arquivo: um teste deve falhar se a
  lista e a fonte divergirem.
- **Um único componente de valor.** `Money` concentra formato, sinal, cor, `tabular-nums` e valores
  ocultos. Nenhuma tela formata moeda por conta própria.
- **Nomes de classe de exemplo não são API.** `sensitive-value`, `period-chip` e afins só servem aos
  scripts do mockup.

### 12.4 Regras de domínio que a interface não pode contrariar

- Saldo vem de `computeAccountBalances()`; nunca de `acc.balance`.
- **Limite disponível = limite − fatura fechada a pagar − fatura atual − tudo que é futuro no
  cartão** (`plan/v2/PRD.md` §2.2; parcelas,
  recorrências e avulsos ainda não pagos). Difere da v1. Pode ficar negativo: mostre `− R$ x` em
  `error`, com a barra cheia e a composição visível.
- **Caixinha não tem tipo.** As geradas pelos Quadrantes não são listadas. Valor atual = aportes − resgates na conta
  dela (`plan/v2/PRD.md` §2.5); a meta é um alvo, sem
  "estouro"; o prazo é opcional.
- **Simulações** altera só fluxo de caixa e saldo das contas, nunca o patrimônio.
- Datas com `parseDateLocal()`. Fluxo de caixa com `getEffectiveCashFlowDate`; categoria com
  `tx.date`.
- `src/v2/` não importa de `pages/` nem de componentes visuais da v1; regra de negócio vai para
  `lib/`.

### 12.5 Ordem sugerida

1. Tema, fontes (texto e ícones), `cn()`, `Icon` e `Money`.
2. Base em `src/v2/ui/`: `Button`, `IconButton`, `Card`, `Badge`, `Segmented`, `Chip`, `Field`,
   `Switch`, `ProgressBar`, `Avatar`, `ListRow`, `Skeleton`, `EmptyState`.
3. `Dialog` com as duas formas: modal no desktop, painel no celular.
4. Barra lateral, barra inferior, cabeçalho e seletor de período.
5. Formulário de lançamento.
6. Lançamentos, por usar quase todo o conjunto; depois Visão Geral e Início.

**Pronto para revisão:** claro e escuro, 390 e 1280 px, só com teclado, valores ocultos, estado
vazio, estado de carregamento, texto longo e valor de sete dígitos sem quebra.

---

## 13. Decisões do mantenedor

Tomadas em 2026-12-31. Prevalecem sobre os mockups, que ainda não foram ajustados.

| # | Decisão |
| :--- | :--- |
| 13.1 | **Despesa em lista é neutra** (`on-surface`), no desktop e no celular. Vermelho só em totais e desvios |
| 13.2 | **Ícones: Material Symbols Outlined**, hospedados pelo app |
| 13.3 | **O bloco "2 de 4" da Visão Geral sai**, com sua margem de segurança. No lugar entra "Últimos 7 dias", como no Início do celular |
| 13.4 | **Caixinha mostra o emoji.** A cor da categoria e a cor da caixinha não são usadas |
| 13.5 | **Layout de celular abaixo de 1024 px**; de desktop a partir daí |
| 13.6 | **Lançamentos mostra só caixa:** as compras de cartão dos mockups não entram na lista |
| 13.7 | **Topo da Visão Geral:** Saldo hoje, Faturas em aberto e Previsto no fim do mês |
| 13.8 | **Sem Assistente até a última fase:** barra inferior com três itens e barra de comando só com busca |

**Telas que faltam no Stitch:** valores ocultos, erros de formulário, boas-vindas e erro
genérico. As propostas de §7.6, §9.1 e §9.5 valem até lá.

**Sobras dos mockups a ignorar:** granularidade "Por quadrante" em Relatórios; grupo "Patrimônio" na
navegação de Configurações; modal antigo de aporte escondido no detalhe da caixinha; textos com
"cenário" em Simulações; menção a arquivo `.json` no Onboarding (o formato é `.db`).

---

## 14. Índice de telas

Projeto `4901950581042862517`. O HTML de cada tela é baixado com `download_file` em
`projects/4901950581042862517/files/<ID>`. Salve fora do repositório.

### 14.1 Desktop

| Tela | ID |
| :--- | :--- |
| Visão Geral | `node_819773828250694764` |
| Visão Geral, vazia | `node_294cd4bc-01c5-461b-a7ec-81388e931989` |
| Visão Geral, busca local (⌘K) | `node_d8211f0b-27e7-4747-a85a-9f56f10cdf93` |
| Visão Geral, menu do perfil | `node_18145879253596581887` |
| Visão Geral, notificações | `node_17943127846295362438` |
| Visão Geral, backup desconectado | `node_2773775483737392104` |
| Visão Geral, modo demonstração | `node_1160275120555025348` |
| Visão Geral, carregamento | `node_2771169546896142047` |
| Lançamentos | `node_9514284121694661346` |
| Lançamentos, vazio | `node_2b75edc0-76be-4827-a9d4-ebd80b651c7b` |
| Lançamentos, editar | `node_9444049919835391151` |
| Lançamentos, editar recorrente | `node_3527180436604237689` |
| Lançamentos, excluir | `node_7237224435701039519` |
| Lançamentos, excluir parcela | `node_2550078141395037404` |
| Lançamentos, excluir recorrente | `node_1960565088462069198` |
| Novo lançamento | `node_5388168505307613130` |
| Novo lançamento, pelo Assistente | `node_0363ba93-4c98-42b8-a1de-a8af7565980b` |
| Nova transferência | `node_5901316139875802790` |
| Cartão, detalhe | `node_12481049009367643528` |
| Cartão, fatura paga | `node_8824828338704248728` |
| Pagar fatura | `node_15103090127039599169` |
| Ver pagamento | `node_10917639292930436098` |
| Relatórios | `node_3426263819435027674` |
| Relatórios, remover | `node_2450015510207591790` |
| Caixinhas | `node_18397359329422799719` |
| Caixinhas, vazio | `node_1597ed03-bdc6-46de-86ec-5318f44f5d9b` |
| Caixinha, detalhe | `node_676732914623497876` |
| Caixinha, aportar | `node_9255329245497727443` |
| Caixinha, resgatar | `node_5121164087426890373` |
| Caixinha, nova | `node_3869922963057011948` |
| Caixinha, remover | `node_4662748320615718783` |
| Patrimônio | `node_12337248959870171792` |
| Patrimônio, atualizar | `node_6835983327151011072` |
| Patrimônio, remover ativo | `node_8517267238974964116` |
| Saúde Financeira | `node_478168637699979294` |
| Simulações | `node_7620214666506714859` |
| Simulações, remover | `node_3387600968618447830` |
| Assistente, chat | `node_661297e0-73a1-4d9b-8aa0-aaafd70dbc6c` |
| Assistente, chat desligado | `node_63a31308-ce1d-436c-bc46-a648542f8e61` |
| Configurações, contas e cartões | `node_12813452118930587170` |
| Configurações, editar conta | `node_5201854927337565046` |
| Configurações, editar cartão | `node_10971641388506634429` |
| Configurações, editar empréstimo | `node_11369554056211761344` |
| Configurações, editar investimento ou bem | `node_17933429394010321335` |
| Configurações, categorias | `node_10142586915736186052` |
| Configurações, editar categoria | `node_10601217063267327678` |
| Configurações, excluir categoria | `node_16278718906767799426` |
| Configurações, tags | `node_13312669285276004025` |
| Configurações, editar tag | `node_2735398767962644306` |
| Configurações, excluir tag | `node_15734647024664594509` |
| Configurações, cofre | `node_11056772438745323740` |
| Configurações, preferências | `node_15608757858821408022` |
| Configurações, Assistente | `node_71982f37-7439-4623-8746-a6b4ab09e5f6` |
| Configurações, Backup & Sync | `node_15400112847511132069` |
| Backup & Sync, sem permissão | `node_5204741623838591629` |
| Backup & Sync, erro | `node_2092696085928425270` |
| Backup & Sync, restaurar | `node_428577899609795195` |
| Configurações, modificações recentes | `node_3018425141412322071` |
| Onboarding, novo cofre | `node_6642278542773547977` |
| Onboarding, importar backup | `node_2097752821948077614` |
| Onboarding, pasta compartilhada | `node_2965173711766138555` |
| Cofre aberto em outra aba | `node_261434534306244714` |
| Reportar problema | `node_13368751579605840931` |

### 14.2 Modo escuro

| Tela | ID |
| :--- | :--- |
| Visão Geral | `node_16763826010283193376` |
| Lançamentos | `node_5567805138959753468` |
| Novo lançamento | `node_11132374951466010358` |
| Relatórios | `node_6918738513754308020` |

As demais telas, e todo o celular, derivam do mapeamento de §3.2.

### 14.3 Celular

| Tela | ID |
| :--- | :--- |
| Início | `node_2387562313720194181` |
| Captura | `node_9549196835593683867` |
| Captura, contas | `node_1684235783673758038` |
| Captura, categorias | `node_10934360269007554708` |
| Captura, calendário | `node_1092480858504089831` |
| Lançamentos | `node_10349799179197871906` |
| Lançamentos, filtros | `node_7856424704939234140` |
| Lançamentos, detalhe | `node_14649950655540439462` |
| Lançamentos, busca | `node_17241527786424397062` |
| Lançamentos, vazio | `node_17110433290801242845` |
| Assistente | `node_9952451343262937970` |
| Assistente, pensando | `node_321842192734806716` |
| Assistente, baixando modelo | `node_3328462575738887727` |
| Assistente, desligado | `node_11982437016336505662` |
| Cartões | `node_317693838260286969` |
| Cartões, sem cartão | `node_5660840942544265847` |
| Fatura, aberta | `node_2842337514058107906` |
| Fatura, paga | `node_447541622274385080` |
| Pagar fatura | `node_10187519013614327683` |
| Menu do perfil | `node_12144660233943564462` |
| Melhor no computador | `node_17808256541293799486` |
| Caixinhas | `node_1789987543153771094` |
| Caixinha, detalhe | `node_6774051630442349166` |
| Caixinhas, vazio | `node_12519838640917723973` |
| Configurações | `node_3558841619785711898` |
| Backup & Sync | `node_5244825342874876973` |
| Configuração do Assistente | `node_13894391311275755056` |

### 14.4 O que foi lido para este documento

O HTML das telas principais de desktop, das quatro do modo escuro exceto Lançamentos, dos principais
modais e, no celular, de Início, Captura, Assistente, filtros e detalhe de Lançamentos e fatura
aberta. As demais seguem os mesmos componentes, mas **não foram conferidas uma a uma**: ao
implementar qualquer tela, abra o mockup dela. Se houver divergência não prevista aqui, registre a
decisão neste documento.

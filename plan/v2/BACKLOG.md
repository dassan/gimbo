# Gimbo v2 — Plano e backlog

> **Versão inicial: 2026-12-31.** Ordem de implementação, itens e forma de trabalho com agentes. Os
> requisitos de cada item estão em `plan/v2/PRD.md`. Bugs e melhorias da v1 continuam em
> `plan/v1/BACKLOG.md`.
>
> **Próximo ID livre: `V2-33`.** Tamanho: P, M ou G, relativo, para dividir o trabalho.

---

## 1. Ordem

```text
Fase 0  Fundação          um agente por vez
Fase 1  Rotina diária     formulário primeiro; depois até 3 telas em paralelo
        └─ uso real pelo mantenedor antes de seguir
Fase 2  Planejamento      migração primeiro; depois até 3 telas em paralelo
Fase 3  Entrada no app
Fase 4  Assistente        teste, decisão e só então itens novos
```

---

## 2. Itens

### Fase 0 — Fundação (em série)

| ID | Item | Depende de | Tam. | Status |
|---|---|---|---|---|
| V2-08 | **Tema e fonte.** `v2/theme.css`, `data-ui="v2"` no `<html>`, Figtree hospedada, `cn()` com os tokens de texto e teste. A v1 não muda | V2-07 | P | aberto |
| V2-09 | **`Icon`, `Money` e valores ocultos.** Subconjunto do Material Symbols com teste de divergência; `Money` como único formatador; tradução dos ícones de categoria | V2-08 | M | aberto |
| V2-10 | **Componentes base** em `v2/ui/` (`design/v2/DESIGN.md` §12.5, passo 2) e galeria só de desenvolvimento em `/v2/dev/ui`. **Aprovação visual do mantenedor** antes de seguir | V2-09 | G | aberto |
| V2-11 | **Modal, painel e avisos.** `Dialog` nas duas formas; toast, faixa e central de notificações próprios da v2, sobre `useAppShell()` | V2-10 | M | aberto |
| V2-12 | **Navegação e período.** Barra lateral, barra inferior, cabeçalho, seletor de período e a conta de períodos em `lib/`. Item sem tela na v2 abre a v1 | V2-11 | M | aberto |
| V2-13 | **Motor de saldo de hoje**, usado também para corrigir o `B-45` na v1 | V2-07 | P | aberto |
| V2-14 | **Motor do cartão** (PRD §2.2) e passivo do Patrimônio, com o `NW-11` na v1 | V2-13 | M | aberto |
| V2-15 | **Regras do lançamento fora do `TransactionDrawer`.** Extrair para `lib/` a montagem do lançamento, os padrões e o escopo de série; nova ação "excluir esta parcela e as próximas". A v1 passa a usar o que foi extraído, sem mudar de comportamento | V2-07 | M | aberto |

### Fase 1 — Rotina diária

| ID | Item | Depende de | Tam. | Status |
|---|---|---|---|---|
| V2-16 | **Formulário de lançamento e Captura.** Sozinho, antes das telas: todas dependem dele | V2-12, V2-15 | G | aberto |
| V2-17 | **Lançamentos**, computador e celular. Extrai de `pages/Transactions` a lista de caixa e o previsto | V2-16 | G | aberto |
| V2-18 | **Cartões**, computador e celular, com pagar e ver pagamento | V2-14, V2-16 | G | aberto |
| V2-19 | **Visão Geral e Início** | V2-13, V2-14, V2-16 | G | aberto |
| V2-20 | **Busca ⌘K** local | V2-12 | M | aberto |
| V2-04 | **Alternar entre v1 e v2.** Preferência por aparelho em `localStorage`, troca na mesma aba, link nas duas interfaces. Definir o que `/` e o app instalado abrem | V2-17, V2-18, V2-19 | P | aberto |

### Fase 2 — Planejamento

| ID | Item | Depende de | Tam. | Status |
|---|---|---|---|---|
| V2-21 | **Migração única do banco:** conta e "sem prazo" na caixinha, tabela de relatórios salvos. Ver §4 | Entrega 1 em uso | M | aberto |
| V2-22 | **Caixinhas**, motor e telas, computador e celular; campo Caixinhas no formulário e faixa no Início | V2-21 | G | aberto |
| V2-23 | **Relatórios**, motor, modelos e relatórios salvos | V2-21 | G | aberto |
| V2-24 | **Patrimônio** e série histórica | V2-14 | M | aberto |
| V2-25 | **Saúde** | V2-12 | M | aberto |
| V2-26 | **Simulações**, com horizonte variável no motor | V2-12 | G | aberto |
| V2-27 | **Configurações: cadastros** (contas, cartões, categorias, tags) | V2-12 | G | aberto |
| V2-28 | **Backup & Sync**, com retorno do login do Google para a v2 | V2-11 | G | aberto |
| V2-29 | **Cofre, preferências, modificações recentes, reportar problema**, e no celular o menu do perfil e "Melhor no computador" | V2-12 | M | aberto |

### Fase 3 — Entrada no app

| ID | Item | Depende de | Tam. | Status |
|---|---|---|---|---|
| V2-30 | **Onboarding, carregamento, cofre em outra aba e erros.** Rodam antes de `/v2` montar e hoje são da v1; precisam respeitar a preferência do `V2-04` | V2-04, V2-28 | G | aberto |

### Fase 4 — Assistente

| ID | Item | Depende de | Tam. | Status |
|---|---|---|---|---|
| V2-31 | **Teste de viabilidade, fora do produto.** Lista de perguntas reais em português com a resposta certa; medir acerto, tempo, memória e tamanho do download de modelos locais, no computador e no celular, contra uma API. Dados fictícios | Entrega 2 | M | aberto |
| V2-32 | **Decidir:** local, API, ambos ou nada. Abrir os itens de implementação, inclusive permissões de rede do app e reconciliação do `CLAUDE.md` e do `plan/v1/PRD.md` | V2-31 | P | aberto |

---

## 3. Como trabalhar com agentes

O gargalo é a revisão do mantenedor. O processo existe para que cada PR chegue pequeno, testado e
fácil de conferir.

### 3.1 Papéis

| Quem | Faz |
|---|---|
| **Mantenedor** | Decide produto, aprova o visual, faz o merge |
| **Agente de implementação** | Um item, uma worktree, um PR |
| **Agente de revisão** | Outro contexto, sem ver a conversa do primeiro. Confere o PR contra o PRD, o `design/v2/DESIGN.md` e as restrições do `CLAUDE.md` |

### 3.2 Ciclo de um item

1. O agente lê o item, a seção do PRD, o `design/v2/DESIGN.md` e o mockup da tela.
2. Lista as dúvidas. Decisão de produto para e pergunta; o resto segue.
3. Motor em `lib/` com teste primeiro; tela depois.
4. Roda a checagem completa do `CLAUDE.md` e o "Pronto para revisão" do design.
5. Abre o PR com capturas (claro e escuro, 390 e 1280 px, dados fictícios) e o que ficou de fora.
6. O agente de revisão comenta; o de implementação corrige; o mantenedor aprova.

**Limite: três PRs abertos.** Com três esperando revisão, nenhum agente começa item novo.

### 3.3 Arquivos disputados

Em paralelo, cada agente mexe só na pasta da própria tela, no próprio módulo de `lib/` e nos próprios
textos. Estes arquivos são compartilhados:

| Arquivo | Regra |
|---|---|
| `v2/ui/`, `v2/theme.css` | Congelados após a Fase 0. Mudança em PR próprio, que entra antes |
| `lib/utils.ts` | Não cresce mais. Motor novo em arquivo próprio (`lib/cards.ts`, `lib/budgets.ts`…) |
| `useDataStore.ts`, `schema.ts`, `worker.ts`, migrações | Um agente por vez |
| Rotas (`V2App.tsx`) | Todas criadas no `V2-12`, com tela provisória |
| Textos | Um arquivo por tela, fora do `pt-BR.json` da v1 |

### 3.4 Testes em worktrees

Cada worktree usa uma porta própria, calculada pelo caminho (`app/devPort.ts`), tanto no `npm run dev`
quanto no Playwright. O checkout principal continua na 5173. Assim, os testes de um agente nunca rodam
contra o código de outro.

- **Preparar:** `npm ci` em `app/` de cada worktree.
- **Porta ocupada:** o Playwright para com erro. Encerre o servidor daquela worktree ou defina
  `GIMBO_DEV_PORT`.
- **Login do Google:** só funciona na 5173, ou seja, no checkout principal.
- **Memória:** uma suíte E2E por vez na máquina, com `--workers=3`. Duas suítes completas ao mesmo
  tempo esgotam 16 GB, e o sistema encerra outros programas.
- **Specs da v2:** nomeie `e2e/v2*.spec.ts`. São os únicos que rodam no PR; os demais rodam no push
  para o `main`.
- **Dados:** `buildAnaSouza()` (`src/test/fixtures/anaSouza.ts`) nos testes unitários, com o relógio em
  `ANA_TODAY`; `openAnaSouza()` (`e2e/helpers/anaSouza.ts`) no Playwright.
- **Cobertura:** todo módulo de `lib/` precisa de 80% de linhas e funções, por arquivo.

### 3.5 Texto inicial para um agente

```text
Implemente o item V2-XX de plan/v2/BACKLOG.md.
Leia antes: CLAUDE.md, plan/v2/V2.md, a seção do item em plan/v2/PRD.md, design/v2/DESIGN.md e o
mockup da tela (IDs no design/v2/DESIGN.md §14; salve fora do repositório).
Mexa só em: <pastas do item>. Arquivos compartilhados: siga a §3.3 do backlog.
Se faltar uma decisão de produto, pare e pergunte. Não copie dados dos mockups.
Pronto = critérios de aceite do PRD + checagem completa verde + capturas no PR.
```

---

## 4. Notas técnicas

- **Migração (`V2-21`).** `budgets` ganha a conta e a marca "sem prazo". `kind` e `period` continuam
  obrigatórios para a v1: caixinha criada na v2 grava `kind: 'income'` e um período válido, que a v2
  ignora quando a marca está ligada. Atualizar junto `scripts/sync_gimbo.py`. A tabela nova precisa
  entrar no merge, nas partições de sync e nos hashes.
- **v1 e caixinhas.** A v1 soma os vínculos sem sinal, então uma caixinha com resgate mostra valor
  diferente nela. Exceção já prevista em `V2.md` §5.1.
- **Avisos.** `AppShellOverlays` usa componentes visuais da v1. O `V2-11` mantém `useAppShell()` e
  troca só a apresentação; ao concluir, ajustar a regra no `CLAUDE.md`.

---

## 5. Riscos

| Risco | Como reduzir |
|---|---|
| Telas de agentes diferentes parecem apps diferentes | Galeria aprovada antes das telas; `v2/ui/` congelado |
| Extrair regra da v1 muda um número em uso | Teste com o comportamento atual antes de mover |
| Revisão acumula | Limite de três PRs |
| v1 e v2 evoluem juntas e dobram o trabalho | v1 recebe só correções, `B-45` e `NW-11` inclusive |
| Assistente não atinge qualidade aceitável localmente | Nada nas entregas 1 a 3 depende dele |

---

## 6. Resolvidos

`V2-01`, `V2-02`, `V2-03`, `V2-05` e `V2-06`: ver `plan/v1/BACKLOG.md` → "Resolvidos".

| ID | Entregue |
|---|---|
| V2-07 | 2026-12-31. Porta por worktree, E2E da v2 no PR, cobertura por arquivo em `lib/` inteira e cofre fictício da Ana Souza. Ver §3.4 |

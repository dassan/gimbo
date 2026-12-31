# [PRD] Gimbo - App de Finanças Pessoais (Client-Side)

Este documento atua como a Fonte da Verdade para o desenvolvimento do Gimbo.

---

## 1. Resumo Executivo (TL;DR)
O Gimbo é um aplicativo web (PWA Client-side) de gestão de finanças pessoais focado em extrema privacidade, velocidade de uso diário e planejamento avançado. Ele combina uma UX simples e rápida — inspirada em ferramentas comerciais — com uma arquitetura local (100% de leitura de arquivo JSON) que isenta a dependência de servidores terceiros e devolve ao usuário a propriedade de seus dados, enquanto também provê ferramentas sofisticadas para análise e previsão de fluxo de caixa.

## 2. Visão Geral e Problema
**Declaração do Problema:** Usuários rigorosos com suas finanças sofrem com a falta de privacidade de ferramentas comuns (que armazenam dados em nuvens corporativas), além de esbarrarem na limitação analítica dessas plataformas, não conseguindo ter clareza de como seu fluxo de passivo/ativo se comportará num horizonte temporal de curto/médio prazo.
**Objetivo (Por que agora?):** Construir uma plataforma de uso estritamente local (JSON) com zero instalação exigida (basta abrir um link), que consiga unir entrada rápida de dados diários com poderosos painéis de análise de "3 meses para trás e 3 meses para frente".
**Público-alvo:** Usuários organizados da área de finanças e tech, que demandam UX premium mas não abrem mão de privacidade e análises detalhadas.

## 3. Metas e Métricas de Sucesso (KPIs)
* **Tempo de Inserção de Despesa:** Lançamentos em < 6 segundos e no máximo 2 cliques da tela principal.
* **Performance e Latência de Renderização:** Troca instantânea entre telas e abas do aplicativo (< 100ms) visto que não há chamadas a backends.
* **Latência de Salvamento:** O motor de armazenamento vai gravar as mutações no arquivo em disco (em background) em < 300ms, sem congelamentos na UI.
* **Qualidade de bugs reportados:** Com o Bug Report System (F-26), cada reporte inclui snapshot de contexto seguro — objetivo é reduzir ciclos de ida-e-volta para reprodução de bugs.

## 4. Histórias de Usuário
* **US-1:** "Como usuário zeloso com dados, quero guardar meu histórico em um arquivo JSON puramente local para que bancos ou empresas terceiras não acessem ou comercializem meu padrão de vida."
* **US-2:** "Como planejador, quero um gráfico no dashboard agrupado por semanas que me mostre meus ganhos e projeções negativas nos próximos três meses, utilizando transações não-pagas, para eu visualizar a viabilidade do meu caixa."
* **US-3:** "Como observador, quero analisar um gráfico de pizza filtrado por período para analisar as proporções de gastos nas minhas categorias (e subcategorias)."
* **US-4:** "Como usuário diário do sistema, quero adicionar despesas, vincular tags e categorias com rapidez e sem passos confusos para manter minha adoção do produto consistente."

## 5. Escopo e Funcionalidades

### Dentro do Escopo (Must-have)
* **F-1:** Criação simples de cofre local, identificado por um nome (sem e-mail nem qualquer outro dado pessoal — ver M-69).
* **F-2:** Sistema completo de Gestão de Contas com 8 tipos e flag `includeInBalance`. Saldo inicial editável no modal de criação/edição. Campo `issuerIcon` para contas CREDIT.
* **F-3:** Gestão de Categorias com suporte a hierarquia de Sub-categorias via "ParentId".
* **F-4:** Sistema de Tags personalizáveis e associáveis a múltiplas transações.
* **F-5:** CRUD rápido de Transações (Receitas, Despesas, Transferências).
* **F-6:** Dashboard do mês atual: receitas, despesas, saldo consolidado, card "Minhas Contas", seção "Meus Cartões" com barra de utilização, donut de despesas por categoria, últimos lançamentos (1ª parcela apenas para parcelados).
* **F-7:** Painel Analítico: Gráfico de linha/barra (Fluxo de Caixa ±3 Meses), com transações não-pagas.
* **F-8:** Painel Analítico: Gráfico de pizza de Despesas por Categoria.
* **F-9:** Motor de Armazenamento Local — SQLite via `wa-sqlite` (WASM) + OPFS, com export/import de um arquivo de backup `.db` portátil.
* **F-10:** Seletor de idioma (pt-BR / en-US).
* **F-11:** Onboarding: "Criar Novo Cofre" ou "Importar Backup Existente" (arquivo `.db`). Após a criação do cofre, exibir modal de boas-vindas (uma vez, com checkbox "não mostrar novamente" persistido em `localStorage`) explicando o app, sua proposta de privacidade local-first e o setup opcional de backup automático — com link interno para `/docs/why-browser-storage` e `/docs/backup-local`. Ver tarefa BK-06 em `plan/v1/BACKLOG.md`.
* **F-12:** Auto-save em SQLite (OPFS) via `replaceAll()` numa transação atômica, com debounce de ~300ms após cada mutação.
* **F-13:** Audit Log com retenção configurável (200 entradas, ou ilimitado opt-in).
* **F-14:** ~~Badge de sync na Navbar com contagem de mutações pendentes.~~ **Removido** — não há mais um arquivo externo para sincronizar; cada mutação já é persistida localmente (F-12).
* **F-15:** Aba "Histórico" em Configurações — Audit Log agrupado por data (CREATE/UPDATE/DELETE).
* **F-16:** ~~Cold Start Sync — FileHandle persistido no IDB, restaurado no startup.~~ **Removido** — substituído pelo armazenamento SQLite/OPFS, que não depende de seleção de arquivo. Backup automático em pasta local é F-28 Nível 1.
* **F-17:** Hydration — validação Zod completa ao importar um backup `.db` (`importBlob()` + `runMigrations()`).
* **F-18:** ~~Conflict Sync — detecção de modificação externa via `lastModified`, modal de conflito.~~ **Removido** — cada dispositivo mantém seu próprio banco SQLite local, sem merge automático. Sync multi-dispositivo é F-28 Nível 2 (planejado).
* **F-19:** ~~Lost File Sync — detecção de `NotFoundError`, ícone vermelho, re-pick.~~ **Removido** — não aplicável ao OPFS (não depende de um `FileHandle` externo).
* **F-20:** ~~Re-permissão do FileHandle — `queryPermission` no startup, fluxo de prompt/denied.~~ **Removido** do fluxo principal; aplicável apenas à pasta de backup opcional (F-28 Nível 1 — banner de reconexão `BK-04`, aberto).
* **F-21:** Gestão de Lifecycle de Cartões de Crédito — `creditMetadata`, motor de fatura virtual, saldo disponível, página `/credit-card/:accountId`, painel de pagamento dedicado.
* **F-22:** Parcelas — N transações com sufixo `" (X/N)"`, modal de exclusão "só esta / todas".
* **F-23:** Pagamento de Fatura — tipo `CREDIT_PAYMENT`, exclusão dos totais de receita/despesa.
* **F-24:** Patrimônio Líquido (Net Worth) — página dedicada na navbar (`/net-worth`) com stat cards, breakdown por conta e gráfico de evolução histórica mensal (AreaChart). Ativos = contas não-CREDIT com `includeInBalance` + valuations de STOCKS/CRYPTO/FOREX/ASSET; passivos = total parcelado em aberto de cada conta CREDIT + `getLoanLiability` de cada conta LOAN + parcelamentos abertos em conta comum, todos via `getDebtBreakdown` (mesmo motor de `/health`, M-85/M-86 — antes, cartão usava só a fatura atual via `getTotalCreditLiability`). Toggle `netWorthIncludeHidden` controla a inclusão de contas com `includeInBalance=false`. Ver épico `plan/v1/BACKLOG.md` (NW-01 a NW-08, M-85, M-86) e `plan/archive/NET_WORTH.md`.
* **F-25:** Demo Mode — versão pública do app com dados sintéticos pré-carregados (`assets/demo-data.json`) e persistência desabilitada (mutações no-op). Ativado via `VITE_DEMO_MODE=true`. Inclui banner de aviso e deploy estático (build via `npm run build`, hospedável em qualquer host estático). Ver épico `plan/v1/BACKLOG.md` (DM-01 a DM-05).

* **F-26:** Bug Report System — coleta local de eventos em ring buffer (sem transmissão automática), formulário de reporte opt-in com preview do snapshot seguro, envio via link GitHub Issues pré-preenchido. Ver épico completo em `plan/archive/METRICS.md`.

* **F-27:** Mobile PWA — versão responsiva do Gimbo instalável em dispositivos móveis. Mesma codebase, layout adaptativo (bottom nav, bottom sheets, `DatePicker` nativo em mobile); sem app nativo separado. Cobre Dashboard, Lançamentos (CRUD completo), Configurações e Patrimônio. **Pendente:** Analytics ainda exibe placeholder "em breve" em telas pequenas (`MB-08`, aberto — gráficos Recharts não são responsivos). Ver épico `MB` em `plan/v1/BACKLOG.md`.

* **F-28:** Backup & Sync — modelo em três níveis, cada um independente e opcional. O usuário escolhe o nível adequado ao seu perfil; níveis mais avançados só são implementados se houver demanda comprovada.

  | Nível | Mecanismo | Risco principal | Status |
  |-------|-----------|-----------------|--------|
  | 0 — Somente navegador | SQLite via `wa-sqlite` + OPFS | Browser limpa dados (`Clear site data`, troca de browser) | Implementado |
  | 1 — Pasta local | FSA `FileSystemDirectoryHandle` persistido via `idb`; escrita automática (`exportBlob()`) após cada mutação, debounced | Requer re-permissão por sessão (banner de reconexão); Chrome/Edge apenas; sem sync mobile | Implementado — ver épico `BK` em `plan/v1/BACKLOG.md` |
  | 2 — Cloud Sync | Google Drive via OAuth2 PKCE + client secret bundlado (Dropbox como 2º provider); merge aditivo por UUID | OAuth, conflitos multi-device, dependência de rede | Google Drive implementado e validado em produção (2026-07-25) — ver épico `CS` em `plan/v1/BACKLOG.md` (CS-01 a CS-09). Dropbox (CS-11/CS-12) planejado, demand-driven |

  **Nível 1 — nota de produto:** se a pasta configurada estiver dentro do Google Drive, Dropbox ou OneDrive, o sync para a nuvem ocorre automaticamente pelo cliente desktop — sem OAuth, sem código adicional. Cobre a maioria dos usuários desktop sem implementar o Nível 2.

  **Nível 2 — nota de produto:** necessário para sync mobile real (onde não há cliente desktop instalado) e para usuários que não usam um cliente de nuvem. Requer `updatedAt` nas entidades mutáveis (schema v3+). Política de conflito: último `updatedAt` vence em edições; transações duplicadas sobrevivem — usuário remove manualmente. Cenários em `plan/archive/SYNC_SCENARIOS.md` (S-08 a S-15).

  **UX de configuração:** Settings → aba "Backup & Sync" exibe as opções dos Níveis 1 e 2 com texto explicativo, timestamp do último backup e link para a doc page interna correspondente. As opções são apresentadas como backup (não sync) enquanto o Nível 2 não estiver implementado. Ver tarefas BK-02, BK-06, BK-07 em `plan/v1/BACKLOG.md`.

  **Doc pages:** rotas React estáticas dentro do app (funcionam offline), acessíveis a partir do modal de boas-vindas e da aba de Settings. Ver tarefa BK-07 em `plan/v1/BACKLOG.md`.

* **F-29:** Saúde Financeira — página dedicada na navbar (`/health`) focada em **dívida e seu peso no orçamento** (não em patrimônio — esse é a F-24). Mostra a **dívida total comprometida** (soma de tudo que ainda falta pagar em parcelas e contratos, não apenas a parcela do mês), o **peso no orçamento** (renda × comprometimento mensal, com % e horizonte), a **reserva de emergência** (saldo atual vs. recomendado = 6× custo mensal médio) e o **detalhamento expansível** das dívidas por cartão/empréstimo. Bens ilíquidos (imóvel, carro) estão fora de escopo (baixa liquidez). Card de dívida usa hero grafite (Bambu 900) — passivo não recebe a cor verde "positiva" da marca. **Estado atual: implementado** — motores reais ligados (`getTotalCommittedDebt`, `getMonthlyCommitment`, `getDebtHorizon`, `getDebtBreakdown`, `deriveMonthlyIncome`, `getReserveBalance`, `deriveMonthlyCost`, `getRecurringCommitment`), épico `HE-01` a `HE-16` completo (resolvido). **Decisões de produto (2026-06-21):** o primeiro corte funcional cobre **dívida + peso no orçamento**; a **Reserva de Emergência foi adiada** para um épico posterior; empréstimos/financiamentos não-cartão ganham uma **entidade de passivo de primeira classe (`LOAN`)** já no v1, que também passa a contribuir como passivo no Patrimônio (F-24). Decisões de produto e design em `plan/domain/FINANCIAL_HEALTH.md`; épico `HE` (entidade `LOAN` → motores → testes) em `plan/v1/BACKLOG.md`.

* **F-30:** Caixinhas — planejamento financeiro por meta declarada pelo usuário (rotas `/budgets` e `/budgets/:budgetId`), inspirado (sem fidelidade literal) no método "Dinheiro Sem Medo" de Eduardo Amuri. Diferença em relação a Relatórios/Saúde Financeira (que olham o passado consolidado): a caixinha é um objetivo *declarado* — uma viagem, uma reforma, um teto de gasto mensal — medido contra os lançamentos vinculados a ela (meta + período + progresso, tipo despesa/teto ou receita/piso). Vínculo caixinha↔lançamento é N:N, manual por padrão. **Receita "Quadrantes"**: módulo opt-in em Preferências (não vem habilitado por padrão) que gera automaticamente 4 caixinhas por mês, uma por intervalo fixo de dias (1–8/9–16/17–24/25–fim), associando lançamentos `EXPENSE` por data e arquivando o lote anterior a cada virada de mês. Caixinhas manuais são arquivadas só por ação explícita do usuário, nunca por data. **Estado atual: implementado** — entidade `Budget` real (N:N com `Transaction` via `budgetIds`), CRUD completo, motor de derivação, receita "Quadrantes" funcional (geração + associação automática + arquivamento), sync/merge multi-dispositivo e testes E2E (épico `BX-01` a `BX-11`, resolvido 2026-08-12). Decisões de produto/UX completas em `plan/domain/BUDGETS.md`; análise do método DSM em `plan/archive/FINANCIAL_PLAN.md` (roadmap `PL-XX` daquele documento não foi seguido literalmente — ver nota no topo daquele arquivo); histórico completo em `plan/v1/BACKLOG.md`.

### Fora do Escopo (Permanente)
* **X-1:** Criptografia do arquivo local.
* **X-2:** Sincronização via Open-Banking.
* **X-3:** App mobile nativo (iOS/Android separado) — a estratégia móvel é PWA responsiva (F-27).
* **X-4:** Login de servidor / modo multi-usuário partilhado.
* **X-5:** Audit Log em arquivo separado.
* **X-6:** Telemetria de uso automática (analytics de features) — incompatível com a proposta local-first enquanto não houver consentimento explícito e infraestrutura zero-servidor; decisão registrada em `plan/archive/METRICS.md`.

## 6. Modelo de Dados e Arquitetura

Documentação detalhada em `ARCHITECTURE.md`. Resumo:

1. **Config UI (`localStorage nexus_workspace`):** Tema, idioma, visualização padrão, ambient shadows, inclusão de contas ocultas no Patrimônio.
2. **Ledger Financeiro:** persistido em SQLite local (`wa-sqlite` + OPFS), representado em memória como `DataFile` (número de versão em `CURRENT_SCHEMA_VERSION`, `lib/storage/schema.ts` — não fixado aqui de propósito, evolui a cada feature). Entidades: `user`, `settings` (inclui `quadrantesEnabled`), `accounts` (com `creditMetadata?`, `issuerIcon?`, `archived?`, `loanMetadata?`/`reserveMetadata?` para os tipos `LOAN`/reserva de emergência — F-29), `categories`, `tags`, `transactions` (com `installment?`, `recurrence?`, `transferAccountId?`, `referenceMonth?`, `invoiceDueDate?`, `budgetIds?`), `budgets` (F-30), `valuations`, `auditLog`, `deletedIds`, `savedPeriods`. Estrutura completa e atualizada em `plan/ARCHITECTURE.md` (a interface `DataFile` deste PRD, abaixo, é ilustrativa e simplificada — não reproduz todos os campos, para não ficar obsoleta a cada bump de schema):

```json
{
  "schemaVersion": 0,
  "user": { "name": "", "createdAt": "", "updatedAt": "" },
  "settings": { "fileCreatedAt": "", "fileUpdatedAt": "", "auditLogRetentionLimit": 200, "quadrantesEnabled": false },
  "accounts": [{ "id": "", "name": "", "type": "RETAIL|SAVINGS|CREDIT|CRYPTO|FOREX|ASSET|STOCKS|LOAN|OTHER", "balance": 0, "includeInBalance": true, "creditMetadata?": { "limit": 0, "closingDay": 1, "dueDay": 1 }, "issuerIcon?": "", "archived?": false }],
  "categories": [{ "id": "", "parentId": null, "name": "", "icon": "", "color": "", "type": "INCOME|EXPENSE" }],
  "tags": [{ "id": "", "name": "", "color": "" }],
  "transactions": [{ "id": "", "accountId": "", "categoryId": "", "amount": 0, "type": "INCOME|EXPENSE|TRANSFER|CREDIT_PAYMENT", "date": "", "description": "", "isPaid": false, "tags": [], "budgetIds?": [], "installment?": { "parentId": "", "currentIndex": 1, "total": 2 }, "recurrence?": { "frequency": "monthly", "parentId": "", "endDate?": "" }, "transferAccountId?": "", "referenceMonth?": "YYYY-MM", "invoiceDueDate?": "YYYY-MM-DD" }],
  "budgets": [{ "id": "", "name": "", "emoji": "", "color": "", "kind": "expense|income", "target": 0, "period": { "mode": "date|range" }, "archivedAt?": "", "recipeSlug?": "quadrantes" }],
  "valuations": [{ "id": "", "accountId": "", "date": "", "marketValue": 0 }],
  "auditLog": [{ "id": "", "timestamp": "", "action": "", "entity": "", "entityId": "", "summary": "" }],
  "deletedIds": [],
  "savedPeriods": [{ "id": "", "name": "", "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" }]
}
```

Backup/restore: exportar/importar um arquivo `.db` (SQLite) ou configurar gravação automática numa pasta local via File System Access API (F-28 Nível 1).

## 7. Requisitos Não Funcionais (NFRs)
* **Arquitetura PWA/Static:** Sistema operando em Javascript puro sem servidor.
* **Internacionalização (i18n):** Multi-idiomas desde o dia 1 (pt-BR, en-US).
* **Performance Visual:** Renderizações sem spinners — In-Memory State tipado.
* **UI/UX Moderno:** Design responsivo mobile-first, paleta premium, toggle de ambient shadows.

## 8. Critérios de Aceitação (Gherkin Style)
* **Cenário:** Projeção correta do painel e fluxo de caixa de longo prazo.
  * *Dado que* o usuário acessa o Painel Avançado de ±3 meses.
  * *Quando* ele possuir títulos grandes de despesas não-pagas para os próximos 60 dias.
  * *Então* o gráfico de barras exibirá esses impactos negativos nas colunas de projeção corretamente.
* **Cenário:** Fechamento de fatura de crédito e salto inter-temporal de fluxo de caixa.
  * *Dado que* o cartão do usuário fecha no dia 10 e vence no dia 20.
  * *Quando* efetuar uma compra no dia 11.
  * *Então* a saída de caixa deve deslocar para o mês seguinte.

## 9. Riscos e Premissas
* **Risco (perda de dados no browser):** o cofre vive no OPFS do navegador; limpar dados do site
  (`Clear site data`) ou trocar de browser/dispositivo apaga o cofre local. Mitigado por export
  manual de backup `.db` e pelo backup automático em pasta local (F-28 Nível 1).
* **Risco (uso multi-dispositivo):** sem Cloud Sync (F-28 Nível 2, planejado), cada dispositivo
  tem seu próprio cofre — uso intercalado exige export/import manual ou uma pasta de backup
  compartilhada via cliente de nuvem (Drive/Dropbox/OneDrive) do sistema operacional.
* **Risco (File System Access API):** o backup automático em pasta local (F-28 Nível 1) é
  Chrome/Edge-only; em Firefox/Safari essa opção fica oculta e o usuário depende do export manual.

## 10. Perguntas em Aberto
*(Nenhuma pergunta pendente no momento)*

## 11. Status de Implementação (2026-08-18)

> Esta seção é um snapshot pontual e não é reatualizada a cada feature — `plan/v1/BACKLOG.md` é a
> fonte viva e sempre atual (bugs `B-XX`, melhorias `M-XX`, cartão `CC-XX`, relatórios `R-XX`,
> backup `BK-XX`, sync `CS-XX`, caixinhas `BX-XX`, mobile `MB-XX`). A seção "Estado Atual" do
> `CLAUDE.md` também é mantida em sincronia com o código a cada sessão relevante; se algum número
> aqui divergir dela, `CLAUDE.md`/`BACKLOG.md` são a referência.

### Features — todas implementadas (F-1 a F-30)

| Feature | Status |
|---------|--------|
| F-1 a F-20 | Perfil, contas, categorias, tags, transações, dashboard, analytics, persistência SQLite/OPFS, i18n, onboarding, audit log | ✅ |
| F-21 | Cartões de crédito — creditMetadata, motor de fatura virtual, saldo disponível, página dedicada, ícone de emissora, painel de pagamento | ✅ |
| F-22 | Parcelas — N transações com sufixo, modal de exclusão, selo "(X/N)" em Lançamentos e na fatura do cartão | ✅ |
| F-23 | Pagamento de fatura — CREDIT_PAYMENT, exclusão dos totais | ✅ |
| F-24 | Patrimônio Líquido — página dedicada, stat cards, breakdown por conta | ✅ (sem gráfico de evolução histórica ainda — `M-63b`, aberto) |
| F-25 | Demo Mode — dados sintéticos, banner, persistência no-op | ✅ |
| F-26 | Bug Report System — telemetria local + reporte opt-in via GitHub Issues | ✅ |
| F-27 | Mobile PWA — bottom nav (Dashboard/Lançamentos/Caixinhas/Relatórios; Configurações no menu do pill do cofre), layouts responsivos, bottom sheets, DatePicker nativo | ✅ (Analytics mobile só a aba Categorias — `MB-08` parcial) |
| F-28 Nível 0/1 | SQLite/OPFS local + backup automático em pasta local (FSA) | ✅ |
| F-28 Nível 2 | Cloud Sync — Google Drive (OAuth2 + client secret bundlado) | ✅ validado em produção 2026-07-25 (Dropbox, `CS-11`/`CS-12`, segue planejado) |
| F-29 | Saúde Financeira — dívida total comprometida, peso no orçamento, reserva de emergência, entidade `LOAN` (`HE-01` a `HE-16`) | ✅ |
| F-30 | Caixinhas — entidade `Budget`, CRUD, receita "Quadrantes" automática, sync/merge, E2E (`BX-01` a `BX-11`) | ✅ |

### Melhorias, relatórios e sync

Todas as melhorias `M-01` a `M-64` foram implementadas (destaques e histórico completo em
`plan/v1/BACKLOG.md`); `M-65` (WebDAV) registrado como futuro, demand-driven. Relatórios avançados
`R-01` a `R-18` concluídos (`plan/archive/REPORTS.md`). Sync multi-dispositivo: Fases 0 (motor de merge), 1
(pasta compartilhada) e 2 (Google Drive) resolvidas; Fase 3 (Dropbox) planejada — ver roadmap em
`CLAUDE.md`.

### Cobertura de testes

**841 testes unitários** (31 arquivos) + **59 testes E2E** (7 specs, perfis `chromium` e
`mobile-chrome`). Cobertura: ~96% statements.

### Features e melhorias em aberto

| ID | Descrição | Prioridade |
|----|-----------|-----------|
| MB-08 | Analytics responsivo para mobile — só a aba Categorias tem versão mobile (`MB-18`); CashFlow, Contas, Tags e Faturas seguem sem | média |
| BK-04 | Banner de re-permissão da pasta de backup no startup (hoje só ocorre ao tentar gravar) | média |
| M-63b | Gráfico de tendência (passado real + futuro projetado) no Patrimônio Líquido | baixa |
| M-65 | WebDAV como transporte de sync adicional | baixa, demand-driven |
| CS-11/CS-12 | Cloud Sync — Dropbox como segundo provider | demand-driven |

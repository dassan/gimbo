# Gimbo — CLAUDE.md

> Instruções permanentes para qualquer IA que trabalhe neste projeto.
> Leia este arquivo integralmente antes de propor ou implementar qualquer coisa.
> Em caso de conflito entre este arquivo e instruções verbais da sessão, questione antes de agir.

---

## Identidade do Projeto

**Gimbo** — app web de finanças pessoais **local-first**, instalável como PWA.
Toda a informação reside em um banco **SQLite** (`gimbo.db`, via `wa-sqlite` + OPFS) no próprio
browser do usuário, exportável como arquivo `.db` que ele controla — sem servidor, sem nuvem.
Workflow de desenvolvimento IA + humano definido em `plan/RULES.md`.

> A camada `data.json` + File System Access API foi **substituída** por SQLite/OPFS em
> 2026-05-26 (ver `plan/archive/STORAGE.md`). Referências a `data.json` em documentos antigos são
> históricas — o formato canônico atual é o `.db`.

---

## Documentação Técnica

**Documentos vivos** — base do trabalho do dia a dia. O que é de uma interface fica em `v1/` ou `v2/`;
o que vale para as duas (arquitetura, workflow, `plan/domain/`) fica na raiz de `plan/`:

| Documento | Caminho | Conteúdo |
|-----------|---------|---------|
| Arquitetura | `plan/ARCHITECTURE.md` | Stack, estrutura de diretórios, modelo de dados, APIs, fluxos de persistência, testes |
| Requisitos de produto (v1) | `plan/v1/PRD.md` | Features F-1 a F-30, critérios de aceite |
| Backlog (v1 e base comum) | `plan/v1/BACKLOG.md` | Só itens em aberto, por área (inclui sync, segurança e motores usados pelas duas interfaces), e o próximo ID livre de cada prefixo |
| Workflow | `plan/RULES.md` | SDLC, cerimônias, divisão de responsabilidades |
| Sistema de design (v1) | `design/v1/DESIGN.md` | Cores, tipografia, espaçamento, sombras, componentes da v1 |
| Sistema de design (v2) | `design/v2/DESIGN.md` | Tokens, componentes, gráficos, voz e armadilhas de implementação da v2 |
| Filosofia da v2 | `plan/v2/V2.md` | Filosofia, critérios de tela e decisões de produto — ler antes de qualquer tela da v2 |
| Requisitos da v2 | `plan/v2/PRD.md` | Regras de cálculo e critérios de aceite por tela da v2 |
| Plano e backlog da v2 | `plan/v2/BACKLOG.md` | Fases, itens `V2-XX`, próximo ID e trabalho com agentes em paralelo |

**Regras de domínio** (`plan/domain/`) — decisões de produto que o código ainda implementa e cita
em comentários; consultar quando a tarefa tocar o módulo:

| Documento | Caminho | Conteúdo |
|-----------|---------|---------|
| Cartão de crédito | `plan/domain/CREDIT_CARD.md` | Decisões de produto e desafios técnicos do módulo CC |
| Saúde Financeira | `plan/domain/FINANCIAL_HEALTH.md` | Decisões de produto/design da tela `/health` (F-29), conceitos, fórmulas e pontos em aberto |
| Caixinhas (budgets) | `plan/domain/BUDGETS.md` | Decisões de produto/UX de `/budgets` (F-30, implementada — BX-01 a BX-11) |
| Monitoramento e métricas | `plan/domain/MONITORING.md` | Instrumentação dev-only (`lib/perfMonitor.ts`, `PerfPanel`), métricas sempre ativas de boot/sync, benchmark `?bench` |

**Arquivo** (`plan/archive/`) — especificações, brainstorms e propostas que já cumpriram sua função
(SPEC, STORAGE, sync, hidratação, telemetria, Patrimônio, relatórios, planejamento financeiro,
mockups de `design/`), além do BACKLOG completo até 2026-12 (`BACKLOG-ate-2026-12.md` — onde
estão os itens resolvidos citados em commits e comentários de código) e do diário de estado do
projeto (`HISTORY.md`). Índice em `plan/archive/README.md`. **Histórico, não normativo: não ler
salvo pedido explícito do humano** ou quando uma tarefa precisar reconstruir o porquê de uma
decisão antiga — e, nesse caso, o código e os documentos vivos prevalecem sobre o que estiver lá.

---

## Padrões Críticos

### Parsing de datas — `parseDateLocal()`
Toda comparação de `tx.date` com mês/ano deve usar `parseDateLocal()` de `@/lib/utils`.
Nunca `new Date(tx.date)` para `.getMonth()`/`.getFullYear()` — causa bugs de fuso UTC.

### Saldo de conta — derivado de transações
O campo `Account.balance` representa o **saldo inicial** (editável no modal). O saldo exibido é
`balance + INCOME − EXPENSE − TRANSFER − CREDIT_PAYMENT` (o pagamento debita a conta pagadora via
`transferAccountId`), calculado **sempre** por `computeAccountBalances()` (`lib/utils.ts`, motor
único desde o `HY-14` — Dashboard, Settings, Lançamentos, Patrimônio e Saúde Financeira). Contas CREDIT
exibem **limite disponível** = `creditMetadata.limit − getOpenCreditBalance()`. Nunca exibir `acc.balance` diretamente.

### Motor de fatura virtual (B-16, Opção 2)
Funções puras em `lib/utils.ts`: `getInvoicePeriod`, `getInvoiceDueDate`, `getEffectiveCashFlowDate`,
`getInvoiceTotal` (charges − créditos do período), `getInvoicePaid` (Σ `CREDIT_PAYMENT` com
`referenceMonth` == período), `getInvoiceStatus` (aberta/parcial/paga), `getOpenCreditBalance`
(**fatura atual em aberto** = total do período corrente − pagamentos do período; base do limite
disponível), `getCurrentInvoiceBalance` (fatura corrente, líquida), `isCardCredit` (estorno = INCOME
em conta CREDIT). Regras: `getEffectiveCashFlowDate` em toda agregação de fluxo de caixa (gráfico,
`getMonthlyNetFlow`, Simulações — `B-39`); categorias usam `tx.date`; `CREDIT_PAYMENT` excluído de Receitas×Despesas;
estornos abatem despesas (nunca contam como receita de caixa). **Escopo do passivo/limite = fatura atual**
(passado tratado como quitado; futuro excluído) — robusto a históricos longos e a snapshots com meses
de lançamentos futuros, onde "atual+futuras" estourava o limite. **Exceção:** em `/net-worth` e
`/health`, a dívida total de cartão (inclui parcelas futuras) vem de `getDebtBreakdown` (`M-86`,
`HE-15`) — o limite disponível e a "Fatura atual" continuam em `getOpenCreditBalance`.

### Tradução de tipos de conta
Sempre `t(\`accounts.${type.toLowerCase()}\`)`. Nunca exibir enum bruto.

### Interfaces v1 e v2 (desde 2026-12-10)

A v2 é outra forma de **consumir** os mesmos dados — mesmo modelo, mesmo cofre — e roda em
`/v2/*` (`src/v2/`, carregada por `React.lazy`) em paralelo à v1, sem mexer nela. Detalhes em
`ARCHITECTURE.md` → "Interfaces v1 e v2"; filosofia de produto e critérios de tela em `plan/v2/V2.md`
(o que não estiver respondido ali é pergunta ao mantenedor — não presumir); visual em
`design/v2/DESIGN.md`, sem misturar com o `design/v1/DESIGN.md`; itens `V2-XX` em `plan/v2/BACKLOG.md`.
- `src/v2/` importa de `store/`, `lib/`, `services/`, `types/`, `hooks/` e `shell/` — **nunca** de
  `pages/` nem dos componentes visuais da v1 (exceção: `ErrorBoundary`).
- Regra de negócio que a v2 precisar e hoje vive numa página da v1 é **extraída para `lib/`**, não
  reimplementada.
- Banners de backup/sync, toasts e telemetria vivem em `shell/` (`V2-01`) — todo layout novo usa
  `useAppShell()`, senão perde esses avisos sem dar erro. A apresentação é de cada interface: a v1
  usa `<AppShellOverlays>`; a v2 tem a sua em `v2/app/` (`V2-11`), e aviso novo no `shell/` precisa
  aparecer nas duas.
- **Schema só aditivo** enquanto a v1 existir: as duas interfaces abrem o mesmo banco.
- **Regras que diferem da v1** (`V2.md` §5.1) — os trechos deste arquivo sobre limite de cartão,
  Caixinhas e Quadrantes descrevem a v1:
  - limite disponível desconta a fatura fechada a pagar, a atual **e todo lançamento futuro** no
    cartão, e pode ficar negativo;
  - caixinha não tem tipo e pertence a uma conta (aportes − resgates nela; `plan/v2/PRD.md` §2.5); as
    dos Quadrantes não são listadas.
- Antes do primeiro componente, ler `design/v2/DESIGN.md` §12.3 (`cn()` descarta as classes de
  tipografia; `dark:` segue o sistema operacional, não o tema do app).

### Caminhos de persistência (SQLite/OPFS)

> Persistência é **por diff** (`M-73`): `delta` = diff de transações (`lib/storage/transactionDiff.ts`)
> entre a última escrita bem-sucedida (`_lastPersisted`) e o estado atual; só as linhas que mudaram
> viram `INSERT`/`UPDATE`/`DELETE`, em lotes multi-linha. `replaceAll()` (reescrita total) ainda
> existe, mas é só fallback — reescrever ~25 mil transações custava até ~1 minuto por salvamento.

| Caminho | Função | Quando |
|---------|--------|--------|
| Mutação normal | `storage.applyMutation(data, delta)` | Toda mutação, via `debouncedApplyMutation()` (300ms) dentro de `mutate()` — só as transações que mudaram (M-73); tabelas pequenas continuam reescritas por inteiro |
| Import de backup | `storage.importBlob(blob)` | Onboarding/Settings — **replace total**: fecha o DB, escreve os bytes no OPFS, reabre e roda `runMigrations()` |
| Export / backup | `storage.exportBlob()` | Botão "Exportar" e backup automático em pasta (WAL checkpoint antes de ler) |
| Backup em pasta | `writeBackupToDir(handle, blob)` | Após `applyMutation()`/`replaceAll()`, se houver pasta configurada (`lib/backupDir.ts`) |
| Merge de sync | `storage.applyMutation(merged, delta)` | `lib/cloudSync/{driveTreeSyncService,folderSyncService}.ts` e a reconciliação de `runPeerSync` em `useDataStore.ts` — direto, fora de `mutate()`, com `delta = diffTransactions(baseline, merged.transactions)` e o baseline lido fresco do disco (`CS-30`; até então o merge usava `replaceAll()`) |

**Nunca misturar os caminhos:** `importBlob()` é replace destrutivo e nunca deve ser usado num
fluxo recorrente; `replaceAll()`/`applyMutation()` nunca devem ser chamados fora de
`mutate()`/`debouncedApplyMutation()`, com a única exceção reconhecida do merge de sync acima.
Falha de backup em pasta jamais interrompe o fluxo principal.

---

## Convenções de Código

### TypeScript
- **Strict mode**: `noUnusedLocals`, `noUnusedParameters`, `noImplicitAny`
- Type imports: `import type { DataFile } from '@/types'`
- Alias `@/` para `src/`
- Enums como union types de string

### Formatação
- Prettier: 100 chars, sem ponto-e-vírgula, aspas simples, trailing commas, 2 espaços

### Componentes
- Funcionais com hooks, `useMemo` para dados derivados pesados
- Interface de props exportada acima do componente

### Nomenclatura
- Componentes: PascalCase | Páginas: `index.tsx` em pasta | Stores: `use` + PascalCase
- Testes: `*.test.ts` (unit), `*.spec.ts` (E2E) | Constantes: UPPER_SNAKE_CASE
- Handlers: `handle` prefix | Privados de módulo: `_` prefix

---

## Git

```
<tipo>: <descrição imperativa em minúsculas>
```

Tipos: `feat:` | `fix:` | `test:` | `style:` | `refactor:` | `docs:` | `chore:`
Referência obrigatória ao ID (M-XX, B-XX, CC-XX, R-XX, BK-XX, HE-XX, CS-XX, MB-XX, SEC-XX) quando aplicável.
CI verde obrigatório. Nenhum `TODO` no código.

### Branch por tópico (revisado em 2026-08-19)

**Uma branch por tópico**, não por feature — `dassan/<tópico>` (ex.: `dassan/security-audit`,
`dassan/landing-page`, `dassan/sync-mobile`). Um tópico agrupa todo um esforço relacionado e pode
acumular vários itens do backlog antes de virar PR; a branch só fecha quando o tópico fecha.

**Exceção — itens `V2-XX`** (decidida em 2027-01-01): cada item da v2 é um PR próprio, em sua branch
`dassan/v2-<assunto>` (`plan/v2/BACKLOG.md` §3). PRs pequenos facilitam a revisão.

**Um item por commit continua valendo.** É o commit que carrega o ID (`SEC-03`, `MB-08`…) e o
"porquê" — a granularidade que dá rollback e leitura de histórico. O que mudou foi só o escopo da
branch, não o do commit.

> A regra anterior era "uma feature por commit/PR". Foi revisada porque, nesta fase de construção
> da aplicação, features isoladas raramente descrevem bem o trabalho real: um tópico como segurança
> ou responsividade mobile rende uma série de itens pequenos e interdependentes, que revisar juntos
> é mais barato do que abrir uma PR por item. Reavaliar quando o app estabilizar e as mudanças
> passarem a ser majoritariamente incrementais.

### Notas de release (definido em 2026-09-09)

**Notas de release (commit `chore: prepara release vX.Y.Z` e o corpo publicado via
`gh release create`) são sempre em português do Brasil.** `v0.6.0` e `v0.5.1` saíram em inglês por
descuido — não é o padrão a seguir. Mesmo formato de sempre (título `# vX.Y.Z`, seções com emoji,
bullets), só o idioma muda.

---

## Scripts de Qualidade

```bash
cd app && npm run format:check
cd app && npm run lint
cd app && npx tsc -b --noEmit
cd app && npx vitest run --coverage
cd app && npx playwright test      # opcional local, obrigatório no CI
```

---

## Restrições — O Que NUNCA Fazer

### Código
- **Nunca** usar `as SomeType` para contornar validação Zod
- **Nunca** mutar estado Zustand diretamente — sempre via `mutate()`
- **Nunca** chamar `storage.replaceAll()`/`storage.applyMutation()` fora de `mutate()`/`debouncedApplyMutation()` — exceção reconhecida: o merge de sync (`lib/cloudSync/{driveTreeSyncService,folderSyncService}.ts` e `runPeerSync`) chama `applyMutation()` direto (`CS-30`)
- **Nunca** chamar `storage.importBlob()` em fluxo recorrente — é replace destrutivo (só import/onboarding)
- **Nunca** exibir `acc.balance` diretamente — o saldo é derivado das transações
- **Nunca** usar `new Date(tx.date)` para extrair mês/ano — sempre `parseDateLocal()`
- **Nunca** deixar falha de backup em pasta interromper o fluxo principal
- **Nunca** adicionar `TODO` no código — vai para o `BACKLOG.md` da interface
- **Nunca** usar `console.log` em produção
- **Nunca** importar de `pages/` ou dos componentes visuais da v1 dentro de `src/v2/`
- **Nunca** abrir um banco com `sqlite3.open_v2()` direto — usar `openDbExclusive()`
  (`services/storage/worker.ts`). O cofre é gravado em formato WAL desde o `HY-20`, e esta VFS não
  abre um arquivo WAL em modo de bloqueio normal (sem `xShmMap`/`xShmLock`, o SQLite recusa). O
  `locking_mode=EXCLUSIVE` tem que vir **antes de qualquer leitura**: um único `PRAGMA user_version`
  disparado antes dele derruba a abertura inteira — foi o que quebrou `readForeignDataFile` quando o
  WAL entrou. Exceção: o harness de benchmark (`withScratchDb`), que controla o modo de propósito e
  normaliza cada cópia para rollback antes de medir.
- **Nunca** disparar mais de uma chamada `wa-sqlite` concorrente (`Promise.all`/afins) contra o mesmo `dbPtr` direto dentro do worker (`services/storage/worker.ts`), fora da fila `enqueue()` — o build usado (`wa-sqlite-async`) é Asyncify e só suporta **uma chamada em voo por vez**; duas em paralelo corrompem o módulo WASM inteiro (`RuntimeError: unreachable executed`, irrecuperável sem reload). `StorageService.ts` pode usar `Promise.all` porque cada chamada passa por `postMessage`/`enqueue()` e é serializada antes de chegar no wasm; código que já roda **dentro** de uma task do worker (ex.: `readDataFileFromDb`) tem que ser sequencial (`await` um de cada vez). Causou o `CS-28` (2026-08-25) — crash real ao importar, introduzido pelo próprio `CS-26`.

### Testes
- **Nunca** substituir mock de FSA dos testes E2E por mocks em memória
- **Nunca** pular testes com `skip` sem registrar no BACKLOG

### Git/CI
- **Nunca** merge com CI vermelho
- **Nunca** `--no-verify` para pular hooks
- **Nunca** commits genéricos (`fix`, `ajuste`, `wip`)

### Dependências
- Não adicionar sem justificativa explícita
- Verificar `npm audit` a cada 3–5 features

---

## Início de Sessão — Checklist

1. Ler este arquivo (`CLAUDE.md`) integralmente
2. Ler `plan/v1/BACKLOG.md` para estado atual de bugs e melhorias
3. Ler `plan/v1/PRD.md` se a tarefa envolver produto/features novas
4. Ler `plan/ARCHITECTURE.md` se a tarefa envolver arquitetura/persistência/sync
5. Se a tarefa for da **interface v2**: ler `plan/v2/V2.md`, o item em `plan/v2/BACKLOG.md`, a seção
   dele em `plan/v2/PRD.md` e, se houver tela, `design/v2/DESIGN.md`
6. Se a tarefa tocar cartão, Saúde Financeira, Caixinhas ou métricas: ler o documento
   correspondente em `plan/domain/`. Se for do épico **CS (sync multi-dispositivo)**: as decisões
   já foram tomadas (ver "Roadmap de Sync" abaixo e `ARCHITECTURE.md`), não reabrir o leque de
   alternativas sem motivo novo — o raciocínio completo está em `plan/archive/` só se for preciso
7. Ler os arquivos-fonte relevantes **antes** de propor mudanças
8. Confirmar escopo da sessão com o humano (1–3 itens, no máximo)

---

## Princípios do Workflow

1. **O CI é o árbitro** — se passa no pipeline, está pronto
2. **IA propõe, humano decide** — nunca o contrário
3. **Documentação ativa** — `BACKLOG.md` e `PRD.md` atualizados a cada ciclo
4. **CI falhou? Sessão para.** Não acumula dívida de pipeline
5. **Fim de sessão:** commit descritivo → `BACKLOG.md` atualizado → push

---

## Estado Atual (2026-12-10)

**App v0.6.3** | **Schema em memória v22** (`CURRENT_SCHEMA_VERSION`, `lib/storage/schema.ts`) |
**Schema físico SQLite v19** (`migrations/v1..v19.sql`, `MAX_KNOWN_DB_VERSION` em `worker.ts`)

> Os dois números de schema são independentes e **não coincidem**: o primeiro versiona o `DataFile`
> em memória, o segundo (`PRAGMA user_version`) o DDL físico. Bump de campo opcional não exige DDL
> novo — por isso o schema em memória fica à frente.

Todas as features do PRD (F-1 a F-30) estão implementadas, incluindo sync multi-dispositivo por
pasta compartilhada e por Google Drive particionado (ver roadmap abaixo). **Itens em aberto: só em
`plan/v1/BACKLOG.md`** — este arquivo não mantém lista própria, para não divergir. O diário detalhado
de como se chegou aqui está em `plan/archive/HISTORY.md`.

Infraestrutura que qualquer sessão deve conhecer:
- **Deploy:** Cloudflare Pages (`app/wrangler.jsonc`), produção em `https://gimbo.com.br`, publicado
  via `npm run deploy` — headers de segurança (`app/public/_headers`, CSP) só valem no build
  publicado. A migração de Vercel não foi propagada para configs externas e já causou um
  `redirect_uri_mismatch` no OAuth do Google: qualquer allowlist amarrada ao domínio (OAuth, CORS,
  CSP `connect-src`, webhooks) merece checagem antes de assumir que aponta para o lugar certo.
- **Repositório:** `dassan/gimbo` (público) desde 2026-08-18, criado do zero com histórico reescrito
  para remover dados financeiros pessoais. `dassan/gimbo-app` está **aposentado e deve permanecer
  privado para sempre** (uma PR antiga ainda expõe extratos reais via `refs/pull/1/head`) — não
  reabrir, não tornar público, não apontar deploy/CI para lá, não tentar reconciliar o histórico
  divergente entre os dois. O nome do projeto de deploy (`gimbo-app`) pode divergir do repo sem erro.
- **Cofre de aba única** (`HY-21`): o cofre abre em `locking_mode=EXCLUSIVE`; uma segunda aba vê
  `VaultBusyScreen` ("Usar aqui"/"Cancelar") via `lib/vaultOwnership.ts`.
- **Métricas sempre ativas em produção** — exceção deliberada ao padrão dev-only de
  `lib/perfMonitor.ts`: `lib/cloudSync/syncMetrics.ts` e `lib/bootMetrics.ts`, consumidas via Bug
  Report (F-26), sem UI própria. Ver `plan/domain/MONITORING.md`.

### Armadilhas conhecidas

Lições pagas caro, condensadas do histórico. Valem para qualquer trabalho novo:

- **Nunca passar o `DataFile` inteiro** (ou qualquer array em escala de `transactions`) como prop
  para componente renderizado em lista — resolver `Map`s pequenos no pai (`M-75`).
- **Medir performance em build de produção** (`npm run build && npm run preview`), nunca em
  `npm run dev`: o React 19 em dev faz deep-diff de props e o `<StrictMode>` duplica efeitos. Em
  máquina carregada a mesma consulta varia 2x — comparar com rodadas intercaladas e mediana
  (`M-75`, `M-87`, `M-91`). Métrica de tempo total não enxerga ganho de percepção (`M-90`).
- **`date LIKE '2026%'` não usa índice** (colação BINARY × `LIKE` case-insensitive) — usar
  `date >= ? AND date < ?` (`yearRange()` em `worker.ts`, `CS-51`). Antes de otimizar acima de uma
  query, confirmar com `EXPLAIN QUERY PLAN` que ela usa o índice.
- **Em wa-sqlite sobre OPFS, materializar linha é o custo**, não ler o arquivo nem cruzar a
  fronteira JS↔WASM; `GROUP BY`/`GROUP_CONCAT` custam caro — preferir queries simples + join em JS
  (`M-72`, `CS-26`, `M-91`).
- **Sync: sempre comparar contra o estado *agora*, nunca contra um snapshot pré-pull**, e detectar
  edição concorrente por `settings.fileUpdatedAt` (só `mutate()` o avança), nunca por identidade
  de objeto (`CS-24`, `CS-29`, `CS-35`).
- **`table_hashes` é mantida incrementalmente** — todo caminho novo que abre, importa ou substitui
  um banco precisa garantir o backfill (`ensureTableHashesCurrent()` em `worker.ts`), senão o
  hash-skip do sync deixa de pular partições sem dar erro (`CS-34`, `B-37`).
- **Agregação de fluxo de caixa** (gráfico de Fluxo de Caixa, `getMonthlyNetFlow`, Simulações) usa
  `getEffectiveCashFlowDate`; agregação por categoria usa `tx.date` (`CC-16`, `B-39`).
- **Saldo de conta tem um motor único:** `computeAccountBalances()` em `lib/utils.ts` (`HY-14`,
  que unificou cinco cópias divergentes). Nunca reimplementar a regra localmente.
- **wa-sqlite/OPFS real não roda no `vitest`** — comportamento de persistência e sync se cobre com
  E2E Playwright (ex.: `e2e/selectivePeerRead.spec.ts`, `e2e/syncApplyMutation.spec.ts`).
- **Teste de data:** nunca misturar extração UTC com a convenção local, e nunca depender de "hoje"
  sem fixar o relógio — já deixou o CI vermelho conforme a hora do dia ou a data (`B-33`, `B-42`).

### Roadmap de Sync Multi-Dispositivo (F-28 Nível 2) — decidido em 2026-07-24

Princípio central: **motor de merge único, transporte plugável.** Análise completa das
alternativas em `plan/archive/FABLE-BRAINSTORM.md`; cenários em `SYNC_SCENARIOS.md`; spec técnica na
Fase 16 de `SPEC.md`.

| Fase | Transporte | Entrega | Itens |
|------|-----------|---------|-------|
| **0** ✅ | — | Motor de merge (`updatedAt` + `merge.ts` + testes) — **resolvido 2026-07-24** | CS-19, CS-04, CS-05, CS-10a |
| **1** ✅ | Pasta compartilhada, **um `.db` por dispositivo** | Multi-desktop, sem OAuth — **resolvido 2026-07-24** | CS-13 a CS-17 |
| **2** ✅ | Google Drive API (OAuth2 + client secret bundlado — PKCE puro não é suportado pelo Google para clientes Web) | **Desbloqueia mobile** — **resolvido e validado em produção 2026-07-25** | CS-01..03, CS-06..09, CS-10b |
| **3** ✅ | Google Drive **particionado** (manifesto + partições `.json.gz` por dispositivo) — **resolvido 2026-08-27** | Push por salvamento de ~14MB → 137 KB; sync incremental 12,3s → 7,5-8,3s | CS-37..CS-51 |
| **4** | Dropbox | 3º provider | CS-11, CS-12 |
| — | Transversal | Cifragem opcional, telemetria de sync | CS-18, CS-20 |

Decisões que qualquer IA deve respeitar ao implementar:
- **Um escritor por arquivo** (Fase 1): cada dispositivo grava só o seu `device-<uuid>.db`. É o
  que elimina a cópia-em-conflito do Nível 1 **por construção** — nunca escrever no arquivo alheio.
- **Merge idempotente** é requisito, não detalhe: é o que torna seguro pular um arquivo ilegível
  e retentar no boot seguinte.
- **Falha de peer é sempre não-fatal** — nunca bloquear o boot; o app hidrata do OPFS local primeiro.
- `deviceId` no **OPFS** (não `localStorage`); snapshot `.db` completo (não oplog); cifragem
  client-side **opcional e off por padrão**.
- **Verificação OAuth do Google (CS-01):** `drive.file` é escopo **não-sensível** → não exige a
  revisão completa. O necessário é publicar em *publishing status* "Production" (a premissa
  anterior, de que a verificação era um bloqueio duro, foi revisada em 2026-07-24).

Decisões arquiteturais (2026-05-27, mantidas):
- Estratégia mobile = PWA responsiva (não app nativo). X-3 do PRD atualizado.
- Política de conflito = merge aditivo por UUID + LWW por `updatedAt`; duplicatas offline sobrevivem, usuário remove manualmente; deleções protegidas por `deletedIds`.
- Nenhum servidor Gimbo em nenhuma fase — a camada de sync é sempre infraestrutura do próprio usuário.

Ferramentas de desenvolvimento:
- **Sync Organizze → Gimbo** (`scripts/sync_gimbo.py` — versionado desde 2026-08-10, antes vivia só em `data/`, gitignored): script de benchmark que lê a API do Organizze por demanda e gera um `gimbo.db` (mesmo `PRAGMA user_version` do schema físico do app) para importar. IDs determinísticos (`uuid5`), saldos iniciais zerados (preenchidos à mão), janela `--start`/`--end` (com `--end` futuro para lançamentos não pagos). **Dois modos**: snapshot (`--start`, replace total, `--base` preserva só saldos) e incremental (`--window-months N`, busca só os últimos N meses e funde transações por id no `--base` — para run 1x/dia, ~7 chamadas de API). A saída (`gimbo.db`) continua em `data/` por padrão (default de `--out`), mesmo o script morando em `scripts/`. Documentação completa em `ARCHITECTURE.md` → "Ferramenta de Benchmark: Sync Organizze → Gimbo".

> **Armadilha recorrente:** todo bump de schema físico do app exige atualizar o `SCHEMA_DDL` e o
> `PRAGMA user_version` do `sync_gimbo.py` **junto**. Senão o `runMigrations()` do app pula o
> `ALTER TABLE` ao importar o `.db` gerado. Já aconteceu em M-51 e M-64 — e vai voltar no CS-04.

> **Limitação conhecida (2026-08-12, F-30):** Caixinhas e a receita Quadrantes não têm equivalente
> no Organizze, então `sync_gimbo.py` nunca as popula — `budgets`/`transaction_budgets` saem
> sempre vazias e `settings.quadrantes_enabled` sai sempre `0` (o `DEFAULT` da coluna), **mesmo
> em modo incremental com `--base`** — `read_base_data()` não lê a tabela `settings`, então o
> toggle e as caixinhas do `--base` nunca são carregados de volta. Mesmo padrão que
> `audit_log_retention_limit` já tinha (sempre hardcoded, nunca preservado do `--base`), não é
> regressão da F-30. Como a importação em Configurações → Dados é **replace total**, rodar este
> script e importar o `.db` resultante **apaga qualquer caixinha criada manualmente no app e
> desliga a receita Quadrantes se estiver ligada**. Se algum dia isso virar problema real (ex.:
> sync incremental 1x/dia rodando junto de uso ativo de Caixinhas), a correção é estender
> `read_base_data`/`write_db` para preservar `budgets` e `quadrantes_enabled` do `--base`, no
> mesmo espírito de como `balance`/`include_in_balance`/`archived` já são preservados por id —
> ainda não implementado, decisão de produto em aberto.

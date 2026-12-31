# Arquivo de documentos

> **Histórico, não normativo.** Os documentos desta pasta cumpriram sua função: especificações de
> fases já entregues, brainstorms cujas decisões já foram tomadas, propostas implementadas ou
> descartadas. Eles explicam **por que** algo foi decidido, mas não descrevem necessariamente o
> estado atual. Em qualquer divergência, valem o código, `CLAUDE.md` e os documentos vivos de
> `plan/` e `plan/domain/`.
>
> Arquivados em 2026-12-10. Os links internos entre documentos daqui foram mantidos como estavam
> e podem apontar para caminhos antigos (ex.: `plan/SPEC.md` em vez de `plan/archive/SPEC.md`).
> Em 2026-12-31, `plan/PRD.md` e `plan/BACKLOG.md` foram para `plan/v1/`, e `design/DESIGN.md` para
> `design/v1/`; os documentos daqui ainda citam os caminhos antigos.

| Documento | O que era | Período | Situação / o que substituiu |
|-----------|-----------|---------|-----------------------------|
| `SPEC.md` | Especificação técnica: tasks de implementação por fase (TASK-XX), incluindo a Fase 16 (sync multi-dispositivo) | 2026-04 a 2026-08 | Todas as fases relevantes foram entregues. Estado atual em `ARCHITECTURE.md` e no código |
| `STORAGE.md` | Decisão e plano da migração `data.json`/File System Access → SQLite/OPFS | 2026-04 a 2026-05 | Migração concluída em 2026-05-26. Arquitetura atual em `ARCHITECTURE.md` |
| `FABLE-BRAINSTORM.md` | Análise das 7 alternativas de sync multi-dispositivo, matriz de trade-offs e roadmap faseado | 2026-07 | Decisões tomadas e implementadas (Fases 0 a 3). Resumo em `CLAUDE.md` → "Roadmap de Sync" |
| `SYNC_SCENARIOS.md` | 20 cenários de sync e recuperação (S-01 a S-20); a Parte 4 é o diário da sessão de otimização `CS-24` a `CS-36` | 2026-05 a 2026-08 | Cenários cobertos pela implementação. Itens no `BACKLOG.md` (CS-XX) |
| `SYNC_PARTITIONED_TRANSPORT.md` | Proposta do transporte particionado no Google Drive (manifesto + partições por dispositivo) | 2026-08 | Implementada em `CS-37` a `CS-51` com dois desvios: manifesto na raiz e payload JSON gzipado |
| `BOOT_HYDRATION.md` | Desenho do épico `HY`: agregação em SQL + hidratação em duas ondas | 2026-08 | **Não implementado, e não deve ser**: o gargalo real era o modo de bloqueio do OPFS, corrigido no `HY-20` |
| `METRICS.md` | Privacidade e arquitetura do Bug Report System (F-26), tasks TASK-BR-01 a BR-08 | 2026-05 | Implementado. Métricas atuais em `plan/domain/MONITORING.md` |
| `NET_WORTH.md` | Handoff de implementação da tela de Patrimônio Líquido (F-24) | 2026-05 a 2026-08 | Implementado (NW-01 a NW-07; M-85/M-86 depois) |
| `REPORTS.md` | Épico do módulo analítico avançado (5 views de Relatórios) | 2026-05 a 2026-08 | Implementado (R-01 a R-18) |
| `FINANCIAL_PLAN.md` | Análise do método "Dinheiro Sem Medo" decomposta em possíveis features de planejamento | 2026-08 | Não priorizado. Ponto de partida caso o épico de planejamento seja retomado |
| `VIDEO_SCRIPT.md` | Roteiro do vídeo institucional (~60s) | 2026-05 | Material de divulgação, fora do desenvolvimento |
| `BACKLOG-ate-2026-12.md` | Cópia integral do `plan/BACKLOG.md` em 2026-12-10: todos os itens (B, M, CC, R, MB, BK, CS, HY, HE, BX, NW, SEC…), notas de decisão e diários de épico | até 2026-12 | O `BACKLOG.md` ativo mantém só os itens em aberto. Status de HY-01..12, M-88 e BK-09 ficaram desatualizados aqui (ver nota abaixo) |
| `HISTORY.md` | Seção "Estado Atual" do `CLAUDE.md`: diário de features e investigações | até 2026-12 | Lições condensadas em `CLAUDE.md` → "Armadilhas conhecidas" |
| `design/*.png` | Mockups originais das telas (dashboard, lançamentos, onboarding, cartão, Saúde Financeira…) | 2026-04 a 2026-06 | O app evoluiu além deles. Fonte atual do design: `design/v1/DESIGN.md` e o próprio app |

> **Status desatualizados no BACKLOG arquivado**, deixados como estavam para preservar a cópia
> integral: `HY-01` a `HY-12` constam como "aberto", mas o próprio épico registrou que nenhum deve
> começar (o gargalo real foi resolvido pelo `HY-20`); `M-88` consta como "aberto", mas foi
> resolvido pelo épico HY; `BK-09` consta como "aberto", mas foi absorvido pelo `CS-17`.

# Plano incremental de implementação

Estado atual de cada fase em `STATUS.md`. Referências `Dnn` apontam para `docs/product/DECISIONS.md`. Cada fase só começa com as decisões indicadas resolvidas.

| Fase | Tema | Estado | Decisões necessárias |
|---|---|---|---|
| 0 | Alinhamento | Concluída (pendências listadas em `DECISIONS.md`) | — |
| 1 | Fundação | Concluída | — |
| 2 | Identidade e convites | Concluída | — |
| 2b | Contas e qualidade | Concluída | D28, D29, D36, D37 |
| 3 | Conteúdo e trilhas (CRUD) | Concluída (3a a 3e em produção; 3f local) | D27, D31, D33, D38–D40, D43–D45, D49, D50, D52–D63 |
| 4 | Progresso e autodeclaração | Planejada | D27, D31, D40, D41, D53, D56 |
| 5 | Submissões e revisão | Planejada | D3, D4, D19, D25 |
| 6 | Competências, XP, títulos e ranking | Planejada | D2, D12, D16, D20, D41, D42, D53, D54; D13 e D14 (decididas) |
| 7 | Painel gerencial | Planejada | D48, D49, D59 |
| 8 | Endurecimento e lançamento | Planejada | D30, D34 |

## Fase 1 — Fundação (concluída)
Projeto, lint, typecheck, testes, estrutura de features, ambientes, conexão com banco, primeira migração, README e `.env.example`.

## Fase 2 — Identidade e convites (concluída)
Login/logout, criação, consumo, expiração e revogação de convites, perfis e papéis, autorização no servidor e RLS, confirmação de e-mail.

## Fase 2b — Contas e qualidade (concluída)
Implementar:
- etapa obrigatória de nome de exibição após ativação e edição posterior (D28);
- recuperação de senha (D8);
- alteração de papel, desativação e reativação pela gerência, com registro de eventos (D9, D21, D29);
- suíte de integração de RLS/RPC executável por comando documentado, migrando os scripts E2E atuais;
- senha mínima de 8 caracteres (D36);
- CI no GitHub Actions (D37).

Aceitação:
- AC-41 a AC-46 e AC-53 passam;
- usuário não altera o próprio papel; último gerente protegido;
- conta desativada perde acesso imediatamente.

## Fase 3 — Conteúdo e trilhas (CRUD) (concluída)
Especificação: `docs/product/LEARNING_PATHS.md`.

Implementar:
- vínculo trainee/efetivado nas contas e nos convites (D44);
- esquema de trilhas (com vínculos de acesso), pré-requisitos, blocos, itens e competências;
- **edição completa depois de criado**, inclusive em conteúdo publicado: textos, links de vídeo,
  critérios, títulos de bloco, vínculos de acesso, pré-requisitos e ordem (pedido do responsável
  do produto; D26: edição altera o mesmo registro e preserva o histórico);
- CRUD completo para responsáveis técnicos e gerência: trilhas, blocos, itens, título de cada
  bloco, entrega geral, público e pré-requisitos, com rascunho/publicação/arquivamento;
- catálogo e página da trilha com blocos, itens e indicação de bloqueio;
- eventos de trilha no CRUD: nome, período e membros designados (D49);
- prazos no evento de trilha, com prazo opcional por bloco e sinalização de atraso (D31, D50);
- seed apenas com dados fictícios no banco local, para desenvolvimento e testes. Nenhuma
  trilha é criada em produção por script (D43).

Etapas:
| Etapa | Conteúdo | Estado |
|---|---|---|
| 3a | Vínculo trainee/efetivado (D44, D51, depois D58 e D61) | Em produção |
| 3b | Esquema de conteúdo: trilhas, pré-requisitos, blocos com competência, módulos, itens (D52–D55) | Em produção |
| 3c | Área Conteúdo (`/content`): CRUD completo, ordem, status (D57) e publicação em hierarquia (D63) | Em produção |
| 3d | Eventos de acompanhamento, designação e prazos por bloco (D49, D50, D59, D60) | Em produção |
| 3e | Área do membro (`/paths`): catálogo, trilha, bloco e atividade, player do YouTube (D62) | Em produção |
| 3f | Cenário de demonstração local, `npm run seed:demo` (D65) | Concluída |

Ficaram para outras fases, por dependerem de progresso, envio ou métricas: selo de atraso
(Fase 4), envio de entregas (Fase 5), taxa de conclusão por evento e métricas de D59 (Fase 7).

Aceitação:
- AC-06 a AC-10, AC-47 (bloqueio exibido; recusa de iniciar na Fase 4), AC-48 (tipos; modos
  de conclusão nas Fases 4 e 5), AC-54, AC-57 a AC-60 (atraso na Fase 4), AC-64 a AC-69;
- membro vê apenas conteúdo publicado do seu público e não edita conteúdo;
- conteúdo pode ser atualizado sem apagar histórico.

## Fase 4 — Progresso e autodeclaração
Implementar:
- progresso individual;
- iniciar/concluir atividade de conteúdo (vídeo marcado como concluído na página do vídeo);
- bloqueio por pré-requisito no servidor;
- livro de XP e concessão idempotente para atividades elegíveis, com a tabela de D13;
- estados vazio, carregamento e erro.

Herdado da Fase 3:
- `is_path_completed` real: hoje retorna sempre falso, então todo pré-requisito aplicável
  bloqueia (D27). Ao implementar, a trilha concluída libera as dependentes;
- recusar no servidor iniciar atividades de trilha bloqueada (AC-47);
- selo "em atraso" a partir dos prazos do evento da pessoa (`my_current_events`), sem bloquear
  envio nem reduzir XP (D31, D50, AC-59);
- competência do bloco "em desenvolvimento" ao concluir o primeiro item (D53);
- andamento de cada módulo, derivado dos vídeos concluídos (D56);
- progresso nas telas de `/paths` (os componentes `ProgressChevrons` e `StepList` já existem);
- mudar um prazo ou editar conteúdo não altera progresso nem XP (D26, AC-10).

Aceitação:
- AC-11, AC-12, AC-13, AC-28, AC-29, AC-30, AC-51;
- membro não altera progresso alheio.

## Fase 5 — Submissões e revisão compartilhada
Implementar:
- envio de evidências (URL/texto) e versões;
- fila compartilhada;
- assumir, liberar e reatribuir revisão;
- aprovação/solicitação de ajustes com feedback e histórico;
- bloqueio de autoavaliação;
- formulário de envio na página da atividade em `/paths` (hoje mostra enunciado, critérios e um aviso).

Aceitação:
- AC-14 a AC-22, AC-34, AC-49.

## Fase 6 — Competências e gamificação
Implementar:
- estados e evidências de competência;
- correções de competência e de XP;
- regras de níveis;
- perfil individual;
- tabela de XP por tipo (D41, D13), níveis (D14) e títulos por bloco (D42), exibidos no perfil, no ranking e nos painéis;
- ranking geral, com ocultação de perfis pela gerência (D35);
- `user_competencies` com cópia do nome da competência na conquista (D54) e título escolhido no perfil (D42).

Aceitação:
- AC-23 a AC-27, AC-31 a AC-33, AC-50, AC-52, AC-55, AC-56.

## Fase 7 — Painel gerencial
Implementar:
- progresso agregado por trilha;
- competências demonstradas;
- fila e idade das submissões;
- métricas de acompanhamento por membro (nível, títulos, atividades entregues, andamento nas trilhas) e taxa de conclusão por evento de trilha, nos dashboards da gerência e dos responsáveis técnicos e no painel de usuários (D48, RB-09);
- taxa de conclusão geral por trilha entre quem iniciou, e quem concluiu ou iniciou em evento e por conta própria (D59, AC-68);
- filtros mínimos.

Aceitação:
- AC-35, AC-36, AC-62, AC-63;
- indicadores usam definições documentadas (`PRD.md` §10);
- consultas não revelam dados além do necessário.

## Fase 8 — Endurecimento e lançamento
Implementar/verificar:
- testes E2E dos fluxos principais;
- testes de autorização para todos os papéis;
- acessibilidade e responsividade;
- erros e logs;
- exclusão de conta (D30) e aceite versionado dos termos e do aviso de privacidade (D34, AC-61), com texto revisado pelo jurídico;
- seed de demonstração sem dados pessoais;
- procedimento de backup e rollback.

Aceitação:
- todos os critérios Must Have passam;
- checklist de `SECURITY.md` completo;
- limitações e riscos conhecidos documentados em `STATUS.md`.

## Definition of Done para cada tarefa
- Critérios de aceitação satisfeitos.
- Testes relevantes criados e executados.
- Autorização verificada para sucesso e falha.
- `STATUS.md` atualizado; `DECISIONS.md` atualizado se uma decisão ou suposição foi tomada.
- Documentação de arquitetura atualizada quando o comportamento mudar.
- Sem segredos ou dados reais em commits.
- Resumo de mudanças, testes, pressupostos e riscos entregue.

# Estado da implementação — NPCP Academy

Documento vivo: atualizar ao concluir cada etapa. Serve para retomar o trabalho sem depender do histórico de conversa com o agente. Não contém segredos.

- **Atualizado em:** 2026-11-29.
- **Em andamento:** Fase 3 (conteúdo e trilhas). Em produção desde 2026-11-29 (`main` em `e6761e6`, CI verde): 3a (vínculo), 3b (esquema), 3c (CRUD em `/content`), 3d (eventos de acompanhamento), 3e (área do membro em `/paths`), D58, D61, D63 e a correção do esqueleto. Todas as 14 migrações estão aplicadas na nuvem e conferidas por consulta. Falta a 3f (dados fictícios no banco local). Próximos passos na seção de mesmo nome.
- **Fases concluídas:** 1 (fundação), 2 (identidade e convites) e 2b (contas e qualidade, em produção). Ver `IMPLEMENTATION_PLAN.md`.

## Ambientes
| Item | Estado |
|---|---|
| Produção | Vercel com domínio próprio (D17) |
| Supabase | Projeto em nuvem `npcp-academy` (ref `vzkhvbygaodtrmhsputz`), região São Paulo |
| E-mail de Auth | SMTP Resend configurado; confirmação de e-mail ativa; redirects na allowlist |
| Primeiro gerente | Criado via `seed:manager` |
| Migrações | 14 no repositório, todas aplicadas na nuvem e conferidas por consulta (2026-11-29). Aplicadas pelo SQL Editor e registradas em `schema_migrations`, porque a rede local bloqueia a porta do Postgres (`db push` trava). Procedimento no README |

## O que está implementado

### Rotas
| Rota | Descrição |
|---|---|
| `/` | Redireciona para `/dashboard` |
| `/login` | Login por e-mail/senha; consome convite pendente após login (fallback) |
| `/invite/[token]` | Mostra estado do convite; cadastro; se autenticado, consome o convite |
| `/auth/confirm` | Confirmação de e-mail e de recuperação de senha (PKCE `code` ou `token_hash`); `next` só aceita destinos da lista em `src/lib/auth/redirect.ts` |
| `/forgot-password` | Pedido de link de recuperação (resposta genérica) |
| `/reset-password` | Nova senha (sessão do link de recuperação ou usuário logado) |
| `/welcome` | Nome de exibição obrigatório no primeiro acesso |
| `/profile` | Meu perfil: editar nome, ver e-mail, papel e vínculo, alterar senha |
| `/dashboard` | Boas-vindas, primeiros passos (com atalho para Trilhas) e, para a gerência, visão geral de contas e convites |
| `/admin/invitations` | Gerência cria (link copiável) e revoga convites |
| `/admin/users` | Gerência lista usuários, altera papel e vínculo (efetivação), desativa e reativa contas (com confirmação). Responsáveis técnicos listam e alteram só o vínculo de membros (D61) |
| `/content` | Responsável técnico e gerência: lista e ordem das trilhas; criar trilha (`/content/new`) |
| `/content/paths/[id]` | Dados e vínculos da trilha, status, blocos, entrega geral e pré-requisitos |
| `/content/blocks/[id]` | Bloco e competência; sequência de módulos e entregas |
| `/content/modules/[id]` | Módulo de vídeos e seus vídeos |
| `/content/items/[id]` | Vídeo ou entrega: título, enunciado, links e critérios |
| `/paths` | Catálogo do membro: trilhas publicadas do vínculo, bloqueio com o motivo, evento e prazo da pessoa |
| `/paths/[id]` | Trilha: blocos com a competência e o prazo, entrega geral; trilha bloqueada explica o que falta |
| `/paths/[id]/blocks/[id]` | Bloco: competência, módulos com vídeos e entregas na sequência, prazo |
| `/paths/[id]/items/[id]` | Atividade: vídeo do YouTube na página (D62) ou enunciado, material de apoio e critérios |
| `/content/events/[id]` | Evento de acompanhamento: pessoas designadas, prazos por bloco, dados, encerrar, reabrir e apagar (antes do início) |

Menu por papel em `src/lib/navigation.ts`: Dashboard e Trilhas para todos; Conteúdo e Usuários para responsáveis técnicos e gerência; Convites só para a gerência; Competências e Revisões aparecem como "em breve".

Esqueleto de carregamento: `loading.tsx` em `(app)` e em cada seção com sub-rotas (`admin`, `content`, `paths` e `paths/[pathId]`). Um único arquivo na raiz não cobre trocas dentro da seção; `src/app/loading-coverage.test.ts` cobra o arquivo em seções novas. Conferido em Chrome com build de produção local (2026-11-29): o esqueleto apareceu nas 9 trocas testadas.

Área de conteúdo (`src/features/content/`): server actions com validação zod e o cliente da sessão, deixando RLS e gatilhos decidirem; tudo editável depois de publicado; publicar, arquivar, republicar e apagar só rascunho; ordem por subir e descer (D57); publicação em hierarquia com aviso de rascunhos e "Publicar tudo" (D63). Área do membro (`src/features/learning/`): só conteúdo publicado para todos os papéis, player do YouTube por `youtube-nocookie` (D62). Eventos (`src/features/events/`): datas em dias no horário de Brasília (`todayInSaoPaulo` e `today_sao_paulo()`).

### Banco
Ver seção "Implementado" de `docs/architecture/DATA_MODEL.md`.

| Migração | Conteúdo |
|---|---|
| `20261017190000_profiles_invitations` | Enum de papéis, `profiles`, `invitations`, triggers |
| `20261017190100_functions` | Funções de autorização, `consume_invitation`, `revoke_invitation` |
| `20261017190200_rls_policies` | RLS e grants |
| `20261017190300_get_invitation_info` | RPC pública de estado do convite |
| `20261017200000_fix_invitations_used_consistency` | CHECK de uso compatível com exclusão de usuário |
| `20261018090000_admin_list_users` | RPC `list_users_for_admin` |
| `20261103120000_account_management` | `account_events`, `set_display_name`, `get_my_account_status`, `change_user_role`, `set_user_disabled` |
| `20261119120000_membership` | Vínculo trainee/efetivado em perfis e convites, `set_user_membership`, consumo de convite e lista de usuários com vínculo |
| `20261127120000_content` | Trilhas, pré-requisitos, blocos (com competência), módulos de vídeos, itens, regra de acesso, catálogo e RLS |
| `20261129120000_membership_member_only` | Responsável técnico e gerência sempre efetivados: correção dos dados, gatilho e CHECK; `change_user_role` e `set_user_membership` ajustadas (D58) |
| `20261129130000_reviewer_memberships` | Responsáveis técnicos listam usuários e alteram o vínculo de membros (D61) |
| `20261129140000_path_events` | Eventos de acompanhamento, designados e prazos por bloco, com regras de datas, sobreposição e elegibilidade; `list_event_people` (D49, D50, D59, D60) |
| `20261129150000_member_events` | `my_current_events()`: evento e prazos da própria pessoa (3e) |
| `20261129160000_publish_content` | `content_drafts_under` e `publish_content`: publicação em hierarquia (D63) |

### UI
Design system (base neutra, cor com função, progresso em chevrons, superfícies em camadas, ícones Lucide, estados de página, diálogo de confirmação). Ver `docs/design/DESIGN_SYSTEM.md`. O dashboard mostra só dados reais: primeiros passos para todos e, para a gerência, contas por status e papel e convites em aberto.

Revisão de UI/UX em 2026-11-03: foco visível em superfícies escuras, bordas de campo e texto secundário com contraste AA, `<nav>` e link "pular para o conteúdo", sidebar fixa, títulos por página, mensagem de erro de confirmação no login, `loading`/`error`/`not-found`, confirmação ao revogar convite, botão de copiar link, mostrar/ocultar senha e datas nas listas administrativas.

## Testes
| Tipo | Conteúdo | Como rodar |
|---|---|---|
| Unitários/componente (Vitest) | 133 testes: resumo de rascunhos, área do membro (links do YouTube, prazos), eventos (dia de Brasília, situação, validação, mensagens), cobertura do esqueleto de carregamento, conteúdo (validação dos formulários, mensagens de erro, ordenação), identidade visual (manifest e arquivos da marca), papéis, token, navegação, contraste dos tokens, datas, componentes interativos, progresso em chevrons, resumo do dashboard, validação de nome e senha, mensagens de erro, redirecionamento seguro | `npm test` |
| Integração (Vitest + Supabase local) | 104 testes, incluindo publicação em hierarquia (por nível, arquivados intactos, membro negado), eventos vistos pelo membro (só os próprios, em andamento antes do próximo, encerrado, concluído, removido e conta desativada fora), eventos (permissões, datas, elegibilidade, sobreposição inclusive concorrente, apagar e encerrar, prazos por bloco, acesso inalterado), responsável técnico na tela de Usuários (D61), vínculo por papel (D58), conteúdo (permissões por papel, autoria pela sessão, edição, status, exclusão só de rascunho, módulos de vídeos, regras dos itens, ciclos de pré-requisito, acesso por vínculo e pré-requisito, competência do bloco): alteração de papel (permitido/negado, próprio papel, conta não ativada, **concorrência entre dois gerentes**), desativação com sessão válida, reativação, histórico de eventos, nome de exibição, perfil alheio, RLS e consumo de convites (válido, reuso, e-mail divergente, expirado, em nome de outro) | `npm run test:integration` |
| Manual — e-mail | 9 verificações do convite com Mailpit | `node --env-file-if-exists=.env.development.local scripts/e2e-invite-email.mjs` |
| CI | Os dois primeiros, mais lint, typecheck e build, a cada push/PR | `.github/workflows/ci.yml` |

Última execução (2026-11-29, local): lint OK; typecheck OK; `npm test` 133/133; `npm run test:integration` 104/104; `npm run build` OK. CI do GitHub verde no push `e6761e6`. Conferido em Chrome com build de produção contra o Supabase local, com dados fictícios temporários: esqueleto em 9 trocas de página; eventos (criar, designar, prazo recusado e aceito, apagar); área do membro (catálogo, bloqueio com motivo, rascunhos ocultos, 404 por endereço direto, celular); publicação em hierarquia. **Não executado:** vídeo tocando em navegador real (no Chrome automatizado o YouTube mostra "vídeo indisponível"); tela de Usuários vista por responsável técnico no navegador (não há conta local desse papel); recuperação de senha com e-mail real em produção.

### Cobertura de critérios de aceitação
| AC | Estado |
|---|---|
| AC-01, AC-02 | Integração (RLS + consumo) e script de e-mail |
| AC-03 | Implementado; redirecionamentos conferidos manualmente |
| AC-04 | Implementado; testes negativos de integração para convites, papéis e status |
| AC-41 | Implementado (`/welcome`); validação coberta por integração |
| AC-42, AC-43, AC-45 | Cobertos por integração |
| AC-44 | Coberto por integração (RLS com sessão válida); login informa conta desativada |
| AC-46 | Implementado; falta teste com e-mail real |
| AC-53 | Implementado na aplicação e no Supabase local; falta o painel da nuvem |
| AC-07, AC-54, AC-65, AC-66 | Implementados em `/content`; permissões, status, exclusão de rascunho e competência cobertos por integração (RLS); interface sem teste automatizado |
| AC-58, AC-67 | Cobertos por integração e unitários; telas conferidas só por lint, tipos e build |
| AC-59 (prazos), AC-64, AC-68 | Implementados em `/content/events`; regras cobertas por integração; telas conferidas em Chrome com build de produção local. Selo de atraso na Fase 4 e métricas na Fase 7 |
| AC-06, AC-08, AC-09, AC-57, AC-60 | Regra no banco coberta por integração; telas do membro em `/paths` conferidas em Chrome com build de produção local (rascunho oculto também para quem edita, 404 por endereço direto, trainee bloqueado com o motivo) |
| AC-69 | Coberto por integração e unitários; aviso, confirmação e Publicar tudo conferidos em Chrome |
| AC-47 | Bloqueio e motivo exibidos; "rejeitar iniciar atividades" depende do progresso (Fase 4) |
| AC-05 | Implementado (`server-only`, sem `NEXT_PUBLIC_` em segredos); sem verificação automatizada do bundle |
| AC-37 | Parcial: telas de conteúdo, eventos e área do membro conferidas em 390 px no Chrome; sem teste automatizado |
| AC-38 | Parcial (estados vazio, carregando, erro e 404 existem; sem cobertura automatizada de página) |
| AC-40 | README atualizado |
| Demais | Não implementados |

## Lacunas conhecidas
1. Confirmar a senha mínima de 8 no painel do Supabase em nuvem.
2. Recuperação de senha depende do link ser aberto no mesmo navegador (PKCE); confirmar com e-mail real em produção.
3. Não há visualização do histórico `account_events` na interface (só no banco).
4. `seed.sql` vazio: os dados fictícios da trilha piloto são a etapa 3f.
5. RLS de `profiles` só permite ler o próprio perfil (ou tudo, para gerência); fila e ranking exigirão leitura restrita de nomes (ver `DATA_MODEL.md`).
6. Região das funções no Vercel não conferida (ver Riscos).
7. **Pré-requisitos bloqueiam sempre até a Fase 4:** `is_path_completed` retorna falso enquanto não houver progresso. Em produção, não cadastrar pré-requisitos para trainees antes da Fase 4 se eles precisarem acessar as trilhas dependentes.
8. Selo "em atraso" (D31) ainda não existe: os prazos são gravados e exibidos, mas o atraso depende de progresso (Fase 4).
9. Métricas de evento e de quem faz por conta própria (D59, AC-63, AC-68) ficam para o painel (Fase 7).
10. Entregas mostram enunciado e critérios, mas o envio só existe na Fase 5; vídeos ainda não são marcados como concluídos (Fase 4).
11. Vídeo tocando dentro da página não foi conferido em navegador real.
12. Não há conta local de responsável técnico em `scripts/seed-local-test-accounts.mjs` (só gerência e membro), o que dificulta conferir as telas desse papel.
13. Reordenar faz várias gravações sem transação, e duas pessoas editando o mesmo item ao mesmo tempo resultam em "última gravação vale" (D57).
14. O membro vê o próprio evento só na trilha; não há página "meus eventos".

## Riscos
- **Troca de página lenta no primeiro acesso (relato de 2 a 2,5 s):** em investigação, retomada adiada pelo responsável do produto. Cada navegação faz de 2 a 7 chamadas ao Supabase, com `auth.getUser` e `profiles` em sequência antes dos dados; falta conferir a região das funções no Vercel (cabeçalho `x-vercel-id` ou Settings → Functions). Opções levantadas: região `gru1`, `getClaims` no lugar de `getUser` (decisão de segurança), juntar consultas, `staleTimes` e indicador de navegação. Nenhuma otimização aplicada.
- **Next.js:** atualizado de 16.4.1 para 16.4.6 (2026-11-27), que corrige os 7 avisos de segurança do `npm audit` (0 vulnerabilidades depois). O erro de build alternado (`SecurityFatalError`) não ocorreu em 4 execuções seguidas.
- **Desenvolvimento contra produção:** sem Supabase local rodando, `npm run dev` usa `.env.local`, que aponta para o projeto em nuvem de produção. Testes manuais e scripts podem criar dados reais. Mitigação: usar o Supabase local para desenvolvimento ou criar um projeto separado de dev.
- `SUPABASE_SERVICE_ROLE_KEY` não é usada pela aplicação em execução; se estiver configurada no Vercel, pode ser removida.
- Migração sempre antes do push na `main`: o Vercel publica a `main`, e código que depende de função ainda inexistente na nuvem quebra em produção.
- Planos gratuitos: Supabase pode pausar por inatividade; limites de e-mail do Resend.

## Armadilhas operacionais
- Arquivos `.env*` devem ser UTF-8 **sem BOM**; BOM quebrou o Supabase CLI.
- Localmente, usar `http://127.0.0.1:3000`, não `localhost` (`site_url` e allowlist do Supabase local); `allowedDevOrigins` em `next.config.ts` já inclui `127.0.0.1`.
- Não rodar `next build` com `next dev` ativo.
- Nunca `db reset --linked`; `db push` só após `supabase link` com alvo confirmado.
- `cacheComponents`/PPR estão desativados (área autenticada dinâmica).
- Não usar o tipo gerado `LayoutProps<"/">` no layout raiz (quebra `typecheck` em clone limpo).
- Após mudar o esquema, regenerar `src/types/database.ts` (`npx supabase gen types typescript --local`). A versão local do gerador sai sem formatação e sem o bloco `__InternalSupabase: {` (o nome aparece em outros tipos do arquivo; confira o bloco, não o nome): formatar com `npx prettier@3.3.3 --no-semi --write src/types/database.ts` e manter o bloco.
- Rode os testes a partir de `C:\dev\npcp-academy` (drive em maiúscula). Com o terminal em `c:\...`, o Vitest carrega o `setup.ts` duas vezes e todos os arquivos falham com "failed to find the current suite".
- `next start` carrega `.env.local` (produção), não `.env.development.local`. Para testar um build de produção contra o Supabase local, rode `next build` e `next start -p 3100` passando as variáveis de `.env.development.local` no ambiente do processo (elas têm precedência sobre os arquivos `.env`) e conferindo antes que a URL é local.
- Com `loading.tsx`, uma página inexistente responde HTTP 200 (a resposta já começou a ser enviada); testes de navegador devem conferir o texto "Página não encontrada", não o código.
- As contas locais de teste podem ter papel ou vínculo alterados em testes manuais (ex.: `membro@npcp.test` ficou efetivado). Confira no banco antes de concluir que uma regra falhou.
- A área Trilhas mostra só conteúdo publicado, também para quem edita; rascunho se confere em Conteúdo.
- Ordem de entrega: aplicar as migrações novas na nuvem (SQL Editor, na ordem do nome), registrar cada uma em `schema_migrations`, conferir com uma consulta e só então dar push na `main`.
- `next dev` insere um bloco de instruções do Next.js no fim do `AGENTS.md`.

## Próximos passos
1. **3f:** dados fictícios no banco local (`supabase/seed.sql`) com trilha, blocos, módulos, vídeos, entregas, evento e contas de cada papel, incluindo um responsável técnico; nunca em produção (D43).
2. **Fase 4 (progresso):** ver a lista "Herdado da Fase 3" em `IMPLEMENTATION_PLAN.md`.
3. **Desempenho:** conferir a região do Vercel e decidir entre as opções levantadas em Riscos.
4. **Confirmar suposições** listadas em `DECISIONS.md`, seção "Pendências priorizadas".
5. **Conferências manuais pendentes:** vídeo tocando em navegador real; Usuários como responsável técnico; recuperação de senha com e-mail real; senha mínima 8 no painel do Supabase.

## Histórico
| Data | Marco |
|---|---|
| 2026-10-15 | Especificação inicial e projeto Next.js |
| 2026-10-17 | Migrações base, auth e convites |
| 2026-10-18 | Confirmação PKCE, fallback local/nuvem, design system, lista de usuários, fallback de consumo no login |
| 2026-11-03 | Deploy no Vercel com domínio e Resend; revisão da documentação e registro de decisões D17–D34 |
| 2026-11-03 | Revisão de UI/UX (acessibilidade, estados de página, confirmação de ações) |
| 2026-11-05 | Fase 2b em produção: nome obrigatório, Meu perfil, recuperação de senha, gestão de papéis/status, senha mínima 8, suíte de integração e CI; decisões D35–D37 |
| 2026-11-05 | Redesign Modern Learning SaaS em todas as telas |
| 2026-11-15 | Logo oficial, favicon, ícones Apple/Android e manifest |
| 2026-11-18 | Especificação de trilhas, blocos, vínculo trainee/efetivado, XP e títulos (`LEARNING_PATHS.md`, D38–D45) |
| 2026-11-19 | Decididos: blocos livres, prazos no CRUD, XP ×10, níveis por fórmula (limites pela metade, 125 × n × (n − 1)); termos e privacidade em fase de testes (`TERMS_AND_PRIVACY.md`); finalidade dos dados (D47) e métricas de acompanhamento dos membros (D48, RB-09); eventos de trilha (D49); prazos no evento (D50) |
| 2026-11-27 | Fase 3b: esquema de conteúdo (trilhas, blocos com competência, módulos de vídeos, itens, pré-requisitos); D52–D55 |
| 2026-11-29 | Fase 3c: CRUD de conteúdo em `/content`; D56, D57; em produção |
| 2026-11-29 | D58: só o papel membro tem vínculo a escolher; responsável técnico e gerência sempre efetivados; em produção, CI verde |
| 2026-11-29 | D59, D60 (eventos de acompanhamento); D61: responsáveis técnicos na tela de Usuários |
| 2026-11-29 | Fase 3d: eventos de acompanhamento, designação e prazos por bloco |
| 2026-11-29 | Fase 3e: área do membro em `/paths`, com player do YouTube na página (D62) |
| 2026-11-29 | D63: publicação em hierarquia, aviso de rascunhos e Publicar tudo |
| 2026-11-29 | 3d, 3e, D61 e D63 em produção (`e6761e6`, CI verde; migrações conferidas); revisão geral da documentação e das pendências |

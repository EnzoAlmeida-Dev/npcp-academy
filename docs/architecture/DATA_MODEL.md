# Modelo de dados — NPCP Academy

Referências `Dnn` apontam para `docs/product/DECISIONS.md`. A seção "Implementado" reflete as migrações em `supabase/migrations/`; em caso de divergência, a migração prevalece e este documento deve ser corrigido. A seção "Planejado" é conceitual: nomes e tipos finais são fixados na migração da fase correspondente.

## Implementado

### `membership` (enum)
`trainee`, `efetivado` — vínculo da pessoa, que define o acesso às trilhas (D44). Só o papel `member` pode ser `trainee` (D58).

### `user_role` (enum)
`member`, `reviewer`, `manager` — hierarquia via `role_rank()` (D1).

### `profiles`
| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`, `on delete cascade` |
| `display_name` | text null | Obrigatório pela aplicação antes do uso (D28); nulo até ser definido |
| `role` | `user_role` | default `member`; definido pelo convite |
| `membership` | `membership` | default `trainee`; definido pelo convite e alterado só pela gerência, em contas `member` (D44). CHECK `profiles_membership_by_role` e gatilho: outros papéis são `efetivado` (D58). Contas anteriores a 2026-11-19 viraram `efetivado` |
| `activated_at` | timestamptz null | Preenchido ao consumir o convite |
| `disabled_at` | timestamptz null | Conta desativada quando preenchido (D9) |
| `created_at`, `updated_at` | timestamptz | `updated_at` por trigger |

- Criado inativo pelo trigger `handle_new_user` no cadastro em `auth.users`.
- Usuário é **ativo** quando `activated_at is not null and disabled_at is null`.
- Não armazena senha nem segredos. O e-mail fica apenas em `auth.users`.

### `invitations`
| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | |
| `email_normalized` | text | CHECK: minúsculo e sem espaços |
| `token_hash` | text unique | SHA-256 do token; o token bruto não é armazenado |
| `role` | `user_role` | Papel concedido no consumo (D5) |
| `membership` | `membership` | Vínculo concedido no consumo (D44); default `trainee`; CHECK `invitations_membership_by_role` e gatilho: papéis diferentes de `member` gravam `efetivado` (D58) |
| `expires_at` | timestamptz | CHECK: posterior a `created_at` |
| `used_at`, `used_by` | timestamptz, uuid → profiles | CHECK: `used_by` exige `used_at` (`used_by` vira nulo se o usuário for excluído) |
| `revoked_at` | timestamptz null | |
| `created_by` | uuid → profiles | |
| `created_at` | timestamptz | |

Índices: e-mail de convites ativos; `created_by`.

### Funções (todas `security definer`, `search_path = ''`)
| Função | Uso |
|---|---|
| `role_rank`, `current_profile_role`, `has_role_at_least`, `is_user_active` | Autorização em RLS e RPCs; usuários inativos têm papel nulo |
| `consume_invitation(token_hash, user_id)` | Consumo atômico (`FOR UPDATE`), exige `user_id = auth.uid()`, e-mail igual e confirmado; idempotente só para o mesmo usuário |
| `revoke_invitation(id)` | Gerência; só convites não usados |
| `get_invitation_info(token_hash)` | `anon`/`authenticated`; e-mail, papel e estado do convite |
| `list_users_for_admin()` | Responsável técnico e gerência (D61); perfis (com papel e vínculo) + e-mail de `auth.users` |
| `set_display_name(name)` | Próprio usuário ativo (`auth.uid()`); 2–60 caracteres, sem espaços nas pontas (D28) |
| `get_my_account_status()` | Próprio usuário, inclusive inativo/desativado: `activated`, `disabled` |
| `change_user_role(user_id, role)` | Gerência; não altera o próprio papel nem conta não ativada; protege o último gerente (D29); registra evento; ao promover um trainee, efetiva e registra `membership_changed` (D58) |
| `set_user_disabled(user_id, disabled)` | Gerência; não altera a própria conta; protege o último gerente; registra evento (D9) |
| `set_user_membership(user_id, membership)` | Responsável técnico e gerência (D61); só contas com papel `member` (`membership_only_for_members`); não altera o próprio vínculo nem conta não ativada; registra evento `membership_changed` (D44, D58) |
| `lock_managers_and_authorize()`, `other_active_managers(id)` | Internas: bloqueiam as linhas de gerentes e revalidam o chamador, para que operações concorrentes não deixem o sistema sem gerente |
| `handle_new_user`, `set_updated_at`, `enforce_membership_by_role` | Triggers; o último força `efetivado` em perfis e convites de papéis diferentes de `member` (D58) |

### `account_events`
| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid → profiles | `on delete cascade` |
| `event_type` | text | CHECK: `role_changed`, `disabled`, `reactivated`, `membership_changed` |
| `old_value`, `new_value` | text null | Valores anterior e novo em `role_changed` e `membership_changed` |
| `actor_id` | uuid → profiles | `on delete set null` |
| `created_at` | timestamptz | |

Escrita apenas pelas funções `change_user_role` e `set_user_disabled`; sem UPDATE/DELETE.

### RLS
- `profiles`: SELECT do próprio perfil (se ativo) ou de todos pela gerência. Sem INSERT/UPDATE/DELETE pelo cliente.
- `invitations`: SELECT e INSERT apenas pela gerência ativa; INSERT exige `created_by = auth.uid()`.
- `account_events`: SELECT apenas pela gerência ativa; sem escrita pelo cliente.
- `anon` não tem acesso a tabelas.

### Conteúdo (Fase 3b, migração `20261127120000_content`)
Enums: `content_status` (`draft`, `published`, `archived`) e `item_type` (`video`,
`open_question`, `link_submission`, `block_final`, `path_final`).

| Tabela | Colunas principais | Regras no banco |
|---|---|---|
| `learning_paths` | `title`, `slug` (único), `description`, `allowed_memberships` (`membership[]`, padrão os dois), `status`, `sort_order`, `published_at` | título 2–120; slug `a-z0-9` com hífens, até 80; descrição até 4.000; ao menos um vínculo |
| `learning_path_prerequisites` | (`learning_path_id`, `required_path_id`, `applies_to`) PK | sem autorreferência; ciclos rejeitados por gatilho, com bloqueio da tabela contra concorrência |
| `blocks` | `learning_path_id`, `title`, `description`, `competency_title`, `competency_description`, `status`, `sort_order`, `published_at` | título 2–120; `competency_title` obrigatório, 2–60 (a competência do bloco, que é o título de perfil, D42, D53); `competency_description` até 2.000; não muda de trilha |
| `modules` | `block_id`, `title`, `description`, `status`, `sort_order`, `published_at` | título 2–120; não muda de bloco (D55) |
| `items` | `block_id` (+ `module_id` para vídeo) **ou** `learning_path_id`, `item_type`, `title`, `instructions`, `url`, `approval_criteria`, `status`, `sort_order`, `published_at` | `path_final` só na trilha; vídeo sempre em um módulo do mesmo bloco; demais entregas direto no bloco, sem módulo; `sort_order` das entregas compartilha a sequência do bloco com os módulos; vídeo exige `url`; `url` só `http(s)`; entregas exigem `approval_criteria`; uma `block_final` ativa por bloco e uma `path_final` ativa por trilha; não muda de bloco nem de módulo; tipo fixo após a primeira publicação |

Todas as tabelas de conteúdo têm `created_by`, `updated_by`, `created_at` e `updated_at`,
preenchidos por gatilho a partir da sessão (`auth.uid()`), ignorando o que o cliente enviar.

**Status (gatilho `content_status_guard`):** transições permitidas `draft → published`,
`draft → archived`, `published → archived` e `archived → published`. Publicado nunca volta
para rascunho. `published_at` guarda a primeira publicação.

**Funções de acesso:**

| Função | Uso |
|---|---|
| `current_membership()` | Vínculo do usuário ativo da sessão |
| `is_content_editor()` | `reviewer` ou superior (D23) |
| `is_path_completed(user, path)` | Interna. **Retorna sempre `false` até a Fase 4**, quando existir progresso; por isso todo pré-requisito aplicável bloqueia por enquanto |
| `user_can_access_path(user, path)` | Interna: trilha publicada, conta ativa, vínculo em `allowed_memberships` e pré-requisitos do vínculo concluídos |
| `can_access_path(path)` | A mesma regra para a sessão; usada nas políticas |
| `item_parent_visible(block, module, path)` | Bloco publicado, módulo publicado (vídeos) e trilha acessível; ou só a trilha, para a entrega geral |
| `list_catalog()` | Catálogo do membro: trilhas publicadas do seu vínculo, `accessible` e pré-requisitos que faltam |
| `content_drafts_under(kind, id)` | Rascunhos dentro de uma trilha, bloco ou módulo, sem passar por conteúdo arquivado (D63). `security invoker`: membro não vê rascunhos |
| `publish_content(kind, id)` | Publica ou republica o alvo e os rascunhos de dentro em uma transação; só responsável técnico e gerência; `security invoker`, então RLS e gatilhos valem (D63) |

**RLS:**
- Responsáveis técnicos e gerência leem e escrevem todo o conteúdo; apagam só rascunho (D54).
- Membros leem trilhas publicadas abertas ao seu vínculo (mesmo bloqueadas, para o catálogo
  explicar o motivo) e, de trilhas acessíveis, só blocos, módulos e itens publicados.

### Eventos de acompanhamento (Fase 3d, migração `20261129140000_path_events`)
O evento só acompanha: não libera nem bloqueia a trilha (D59). Datas são dias; "hoje" é
`today_sao_paulo()` (horário de Brasília, D60).

| Tabela | Colunas principais | Regras no banco |
|---|---|---|
| `path_events` | `learning_path_id`, `name`, `starts_on`, `ends_on` (prazo da trilha para os designados, D50), `closed_on`, autoria | nome 2–120; `ends_on > starts_on`; criado só em trilha publicada; não muda de trilha; `closed_on` sempre gravado como hoje, só depois do início; evento iniciado não tem o início adiado para depois de hoje |
| `path_event_members` | (`event_id`, `user_id`) PK, `added_by`, `added_at`, `removed_by`, `removed_at` | autoria e datas pelo gatilho; designa só conta ativa com vínculo aberto na trilha, de qualquer papel, sem exigir pré-requisitos; ninguém fica em dois eventos simultâneos da mesma trilha (inclusive ao mudar datas, encerrar ou reabrir); remoção é registro, não exclusão |
| `path_event_blocks` | (`event_id`, `block_id`) PK, `due_on`, `updated_by`, `updated_at` | bloco da mesma trilha; prazo entre `starts_on` e `ends_on`; encurtar o evento para antes de um prazo é recusado |

- **Simultâneo** = períodos que se cruzam, de `starts_on` até `ends_on` ou `closed_on` (o que
  vier antes). As escritas que afetam isso são serializadas por um bloqueio por trilha
  (`lock_path_events`), para que designações concorrentes não furem a regra.
- **RLS:** só responsáveis técnicos e gerência leem e escrevem. Apagar evento só antes do
  início (`starts_on > today_sao_paulo()`). Membros não leem as tabelas de eventos.
- **`my_current_events()`** (3e, migração `20261129150000_member_events`): para a pessoa da
  sessão, um evento por trilha, o em andamento ou o próximo, só onde ela está designada e
  ativa, com `block_dues` (`{ block_id: due_on }`). Não expõe quem mais está no evento.
- **`list_event_people(event)`:** responsável técnico e gerência; contas ativas e quem já
  passou pelo evento, com nome, e-mail (D61), papel, vínculo, se pode ser designado e o nome
  de outro evento simultâneo em que já está.
- Atraso não é gravado: será derivado (hoje > prazo e item não concluído) quando existir
  progresso (Fase 4).

## Planejado

### Contas (pendências)
- **Ocultar do ranking** (D35, Fase 6): coluna em `profiles` alterável só pela gerência, com evento em `account_events`.
- **Aceite dos termos** (D34, Fase 8): `terms_acceptances` (`user_id`, `terms_version`,
  `privacy_version`, `accepted_at`), imutável, gravada por função do banco com a versão vigente
  (o cliente não escolhe a versão); apagada com a conta (D30).
- **Leitura pública de nome**: fila de revisão e ranking precisam do nome de exibição de outras pessoas; expor por view/RPC que retorne apenas `id` e `display_name`, sem e-mail.
- **Exclusão de conta** (D30, Fase 8): apaga perfil, credenciais e dados próprios (progresso, submissões, XP, competências) via `on delete cascade`; revisões feitas pela pessoa são mantidas com `reviewer_id` nulo e a cópia `reviewer_name`. Toda nova FK para `profiles` deve declarar esse comportamento.

### Progresso e revisão (Fases 4–5)
- **`item_progress`**: `id`, `user_id`, `item_id`, `status` (`in_progress`, `completed`), `started_at`, `completed_at`, `updated_at`. Unique (`user_id`, `item_id`). Ausência de linha = não iniciada. Estados de revisão **não** são duplicados aqui (D3).
- **`submissions`**: `id`, `user_id`, `item_id`, `version` int, `evidence_url` (CHECK `http`/`https`), `evidence_text`, CHECK de ao menos um dos dois (D25), `status` (`pending`, `claimed`, `approved`, `changes_requested`, `withdrawn`), `claimed_by`, `claimed_at`, `submitted_at`, `updated_at`.
  - Unique (`user_id`, `item_id`, `version`); no máximo uma submissão aberta (`pending`/`claimed`) por usuário e item (índice único parcial).
  - Reenvio cria nova linha com `version + 1` (D4). Após aprovação, não há novo envio (suposição).
  - CHECK `claimed_by <> user_id`.
- **`reviews`**: `id`, `submission_id`, `reviewer_id` (`on delete set null`), `reviewer_name` (cópia do nome no momento da revisão, mantida se a conta for excluída, D30), `decision` (`approved`, `changes_requested`), `feedback`, `created_at`. Imutável (sem UPDATE/DELETE), uma linha por decisão.
- **`submission_events`** (suposição): assumir, liberar e reatribuir (D19), com autor e data.

### Competências e gamificação (Fase 6)
- **`user_competencies`** (D2, D42, D53, D54): (`user_id`, `block_id`) PK, `state`
  (`in_development`, `demonstrated`), `competency_title_snapshot` (nome no momento da conquista),
  `demonstrated_at`, `updated_at`. Ausência de linha = não demonstrada. Substitui uma tabela
  separada de títulos: a competência conquistada é o título; `profiles.featured_block_id` indica
  qual exibir.
- **`competency_evidence`** (D2, D53): `id`, `user_id`, `block_id`, `event_type` (`started`, `approved`, `correction`), `resulting_state`, `reason` (obrigatório em correção), `created_by`, `created_at`. Imutável.
- **`xp_rules`** (D41): `item_type` PK (inclui `path_completion`), `xp` int ≥ 0,
  `updated_by`, `updated_at`; mantida pela gerência; mudanças não alteram XP já concedido. Valores iniciais (D13):
  `video` 100, `open_question` 300, `link_submission` 600, `block_final` 1.500,
  `path_completion` 5.000. Sem teto de XP por pessoa.
- **`xp_transactions`**: `id`, `user_id`, `amount` (≠ 0), `event_type` (`item_completed`, `submission_approved`, `path_completed`, `correction`), `source_type`, `source_id`, `idempotency_key` unique, `reason` (obrigatório em correção), `created_by`, `created_at`. Imutável. Chave idempotente: `item:<item_id>:user:<user_id>` para itens, `path:<path_id>:user:<user_id>` para conclusão de trilha (uma por pessoa, D41).
- **`level_rules`** (D14): `level` PK, `minimum_xp` unique crescente; nível 1 com `minimum_xp = 0`.
  Valores iniciais pela fórmula 125 × n × (n − 1), do nível 1 ao 20 (0; 250; 750; 1.500; 2.500; ...;
  47.500). O nível de uma pessoa é o maior com `minimum_xp` ≤ seu XP total; acima do último
  nível cadastrado vale o último, e a gerência pode acrescentar níveis. Calculado, não gravado.

### Métricas de acompanhamento (Fase 7, D48)
- Sem tabela própria: as métricas de RB-09 são calculadas a partir de `item_progress`,
  `submissions`, `reviews`, `xp_transactions`, `user_competencies`, `path_event_members` e `profiles`.
- Expostas por funções do banco que verificam o papel (`reviewer` ou superior para métricas de
  outras pessoas; o próprio usuário para os seus valores) e retornam só os campos das métricas,
  nunca o e-mail.
- A taxa de conclusão por evento usa como denominador os designados ativos de
  `path_event_members` (sem `removed_at`). A taxa geral da trilha usa quem iniciou ao menos
  um item, e o painel separa quem está em evento de quem faz por conta própria (D59).
- Se o cálculo ficar lento, uma view materializada pode ser criada depois, mantendo as mesmas
  definições.

## Integridade
- Foreign keys em todas as relações, com comportamento de exclusão explícito.
- CHECKs para status, tipos e valores permitidos.
- Unique constraints para idempotência de recompensa e progresso por usuário/item.
- Transições de estado validadas em funções SQL transacionais (aprovar, assumir, conceder XP, corrigir).
- Tabelas de histórico (`reviews`, `competency_evidence`, `xp_transactions`, eventos) sem UPDATE/DELETE para clientes.
- Índices para fila pendente, submissões por usuário, itens por bloco e XP por usuário.
- RLS habilitada e testada em toda tabela acessível ao cliente.

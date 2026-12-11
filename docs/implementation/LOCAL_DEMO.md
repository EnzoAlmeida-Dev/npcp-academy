# Banco local de demonstração

Guia para rodar a plataforma na sua máquina com contas e trilhas de exemplo, sem tocar em produção (D65).

## Como funciona

- O Supabase local roda em **Docker**, na sua máquina. É um banco separado do da nuvem: nada do que você faz nele aparece em produção.
- Os dados **ficam salvos** entre uma sessão e outra. Abrir o Docker não recria nada.
- O exemplo é carregado por um script, `npm run seed:demo`. Você só precisa rodá-lo quando quiser criar o cenário ou devolvê-lo ao estado original.

## Primeira vez

Requisitos: Node.js 22 ou superior e Docker Desktop aberto.

```powershell
npm install
npx supabase start
# gera o .env.development.local apontando para o banco local
npx supabase status -o env | node scripts/write-local-env.mjs
npx supabase migration up
npm run seed:demo
npm run dev
```

Acesse `http://127.0.0.1:3000` (use `127.0.0.1`, não `localhost`).

## No dia a dia

```powershell
# com o Docker Desktop aberto
npx supabase start
npm run dev
```

Confira a primeira linha do `npm run dev`:

- `[dev] alvo: local`: está no banco de demonstração.
- `[dev] alvo: nuvem`: o Supabase local não respondeu e você está usando **dados de produção**. Pare o servidor, suba o Docker e o Supabase, e rode de novo.

Ao terminar, `npx supabase stop` desliga os contêineres e mantém os dados.

Depois de atualizar o repositório, rode `npx supabase migration up` para aplicar as migrações novas ao banco local.

## Contas

Senha para todas: `npcp-teste-123`. Só existem no banco local.

| E-mail | Papel | Vínculo | Para testar |
|---|---|---|---|
| `manager@npcp.test` | Gerência | Efetivado | Convites, papéis, desativação de contas, conteúdo e eventos |
| `revisor@npcp.test` | Responsável técnico | Efetivado | Conteúdo, eventos e vínculo de membros; sem convites nem desativação |
| `trainee@npcp.test` | Membro | Trainee | Visão de trainee, com a Trilha Geral bloqueada |
| `membro@npcp.test` | Membro | Efetivado | Visão de efetivado, com acesso direto à Trilha Geral |

Para usar duas contas ao mesmo tempo, abra uma delas em uma janela anônima.

## O que o cenário cria

**Trilhas**

| Trilha | Conteúdo |
|---|---|
| Trilha Trainee (exemplo) | Bloco "Git e GitHub": 2 módulos, 4 vídeos, questão aberta, envio de link e entrega final do bloco. Também um vídeo em rascunho, uma questão arquivada, o bloco "HTML e CSS" em rascunho e a entrega geral da trilha |
| Trilha Geral (exemplo) | Bloco "Boas práticas no GitHub": um vídeo e um envio de link. Exige a Trilha Trainee para trainees |
| Trilha em rascunho (exemplo) | Só aparece na área Conteúdo |

**Eventos** (datas calculadas a partir do dia em que o script roda)

| Evento | Período | Designados |
|---|---|---|
| Turma de exemplo (concluída) | de 70 a 35 dias atrás | trainee |
| Turma de exemplo (em andamento) | de 10 dias atrás a 30 dias à frente, com prazo do bloco "Git e GitHub" em 10 dias | trainee e membro |
| Turma de exemplo (próxima) | de 45 a 90 dias à frente | ninguém |
| Capacitação para projeto (exemplo) | de 5 dias atrás a 20 dias à frente, na Trilha Geral | membro |

Como as datas são relativas, depois de algumas semanas os eventos mudam de situação. Rode o `seed:demo` de novo para reposicioná-los.

## Restaurar o exemplo

```powershell
npm run seed:demo
```

| O que acontece | Itens |
|---|---|
| **Apagado e recriado** | As três trilhas de exemplo e **tudo o que estiver dentro delas**, inclusive blocos, itens e eventos que você tenha criado ali |
| **Restaurado** | Senha, nome, papel e vínculo das quatro contas; conta desativada volta a ficar ativa |
| **Preservado** | Trilhas que você criou (com seus blocos, itens e eventos) e as outras contas |

- Se uma trilha sua exigir uma trilha de exemplo como pré-requisito, esse pré-requisito é removido ao restaurar.
- Para manter o que você está testando, crie em uma **trilha sua**, não nas de exemplo.
- O script recusa qualquer endereço que não seja local.

## Zerar o banco local

```powershell
npx supabase db reset
npm run seed:demo
```

Apaga **todos** os dados locais, inclusive o que você cadastrou, e reaplica as migrações. Use apenas assim, sem opções. **Nunca** com `--linked`, que atinge o banco da nuvem.

## E-mails e banco

- E-mails (convite, recuperação de senha) não são enviados de verdade: aparecem no Mailpit, em `http://127.0.0.1:55425`.
- Para ver as tabelas, abra o Studio em `http://127.0.0.1:55424`.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| `Faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY` | Gere o `.env.development.local` (comando em "Primeira vez") |
| O script ou o login não conecta | Confira se o Docker está aberto e rode `npx supabase start`. `npm run check:supabase` mostra o que responde |
| Erro citando tabela ou função inexistente | `npx supabase migration up` |
| Vídeo "indisponível" | Confira o link e a privacidade do vídeo no YouTube (precisa ser público ou não listado e permitir incorporação) |
| `AGENTS.md` aparece alterado depois do `npm run dev` | O Next acrescenta um bloco ao arquivo; descarte com `git checkout -- AGENTS.md`. Isso desfaz também outras edições não commitadas nele |

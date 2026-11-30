# Critérios de aceitação — NPCP Academy

Cada critério deve ser validado por teste automatizado, teste manual documentado ou ambos. O estado de cobertura de cada critério fica em `docs/implementation/STATUS.md`. Referências `Dnn` apontam para `DECISIONS.md`.

## Autenticação, convites e contas
- AC-01: Dado um convite válido e não utilizado, o usuário consegue criar conta, confirmar o e-mail e o convite fica consumido.
- AC-02: Um convite expirado, revogado ou utilizado não pode criar ou ativar outra conta.
- AC-03: Usuário sem sessão não acessa páginas privadas nem APIs privadas.
- AC-04: Um membro não consegue executar ações administrativas alterando URLs ou chamadas HTTP.
- AC-05: Segredos privilegiados não aparecem no bundle do cliente, logs públicos ou repositório.
- AC-41: Usuário ativo sem nome de exibição é direcionado a defini-lo antes de acessar o restante da plataforma (D28).
- AC-42: Apenas a gerência altera papéis; ninguém altera o próprio papel (D29).
- AC-43: Não é possível rebaixar ou desativar o último gerente ativo (D29).
- AC-44: Conta desativada não acessa páginas nem dados, mesmo com sessão ainda válida; reativada, volta a acessar com os dados preservados (D9).
- AC-45: Mudanças de papel e de status de conta registram autor e data.
- AC-46: O usuário recupera a senha por e-mail sem que a resposta revele se o e-mail tem conta (D8).
- AC-53: Senhas novas ou redefinidas exigem ao menos 8 caracteres; contas existentes continuam entrando com a senha atual (D36).

## Trilhas e conteúdo
- AC-06: Um membro vê apenas trilhas publicadas.
- AC-07: Um responsável técnico ou gerente consegue criar, editar, salvar como rascunho e publicar uma trilha; um membro não consegue (D23).
- AC-08: Uma trilha contém blocos ordenados; cada bloco contém módulos de vídeos e entregas numa sequência ordenada; cada módulo contém vídeos ordenados; a trilha tem uma entrega geral (D38, D55).
- AC-09: Uma atividade exibe instruções, tipo, critérios e links externos; o bloco exibe a sua competência (D53).
- AC-10: Alterar uma atividade não apaga o histórico de progresso e submissões já existentes (D26).
- AC-47: Uma trilha com pré-requisito não concluído aparece bloqueada, com o motivo, e o servidor rejeita iniciar suas atividades (D27).
- AC-48: O modo de conclusão segue o tipo: vídeo é autodeclarado; questão aberta, entrega por link, entrega final do bloco e entrega geral da trilha exigem revisão (D40).
- AC-54: Responsável técnico ou gerente cria, edita, ordena e arquiva trilhas, blocos e itens, define o título de cada bloco e o público da trilha; membro não acessa o CRUD (D43).

## Progresso e submissões
- AC-11: Cada usuário mantém progresso independente por atividade.
- AC-12: Atividade de conteúdo pode ser concluída por autodeclaração, sem revisão manual.
- AC-13: Atividade que exige revisão não é concluída por autodeclaração.
- AC-14: O membro pode enviar evidência (URL `http`/`https` e/ou texto) e consultar seu estado e feedback (D25).
- AC-15: Reenvios criam nova versão, mantêm o histórico e não duplicam o registro de progresso (D4).
- AC-16: O usuário A não consegue consultar ou alterar submissões privadas do usuário B.

## Fila de revisão
- AC-17: Submissão pendente aparece na fila compartilhada de revisores elegíveis.
- AC-18: Dois revisores tentando assumir a mesma submissão simultaneamente resultam em apenas uma atribuição válida.
- AC-19: Revisor pode aprovar ou solicitar ajustes, registrando feedback.
- AC-20: O autor não pode revisar a própria entrega.
- AC-21: Revisão guarda revisor, data, decisão e feedback.
- AC-22: Ações não autorizadas ou transições inválidas são rejeitadas pelo servidor.
- AC-49: O revisor libera a submissão que assumiu; a gerência libera ou reatribui qualquer submissão assumida; ambos os eventos ficam registrados (D19).

## Competências
- AC-23: Competência pode estar em um dos três estados definidos.
- AC-24: A competência do bloco fica "em desenvolvimento" quando a pessoa conclui ou envia o primeiro item do bloco (D53).
- AC-25: A competência só passa para "demonstrada" quando a pessoa conclui o bloco; concluir ou ter aprovado um item isolado não basta (D53).
- AC-26: A origem da evidência que fundamentou uma competência demonstrada pode ser consultada por usuários autorizados.
- AC-27: Arquivar um bloco ou uma trilha, ou renomear a competência de um bloco, não retira competências nem XP já conquistados (D54).
- AC-50: Correção de estado de competência exige motivo, registra autor e não pode ser feita sobre o próprio usuário (D12).

## XP, níveis e ranking
- AC-28: Recompensa elegível é registrada no histórico de XP.
- AC-29: Repetir a mesma requisição não duplica a recompensa.
- AC-30: O cliente não pode determinar livremente valor, usuário destinatário ou evento de XP.
- AC-31: Correção de pontuação gera transação corretiva com motivo e autor autorizado, que não pode ser o próprio destinatário (D16).
- AC-32: Nível é calculado a partir do XP total pela tabela de limites documentada (D14); não há nível máximo nem teto de XP.
- AC-33: Ranking é ordenado por XP, empates compartilham a posição e só exibe nome de exibição, nível e XP (D20).
- AC-34: Recompensa de aprovação ocorre somente após a aprovação persistida com sucesso.
- AC-51: O XP concedido por um item é o valor do seu tipo na tabela de XP do servidor, nunca um valor enviado pelo cliente (D41).
- AC-57: Trainee não acessa trilhas que tenham a trilha trainee como pré-requisito até concluí-la; efetivado acessa todas as trilhas abertas ao seu vínculo; a regra é aplicada no servidor (D44).
- AC-59: O evento de trilha aceita prazo (data de conclusão) e prazo próprio opcional por bloco, definidos e alterados no CRUD; o que está em atraso aparece sinalizado e continua aceitando envio; trilha sem evento não tem prazo; mudar um prazo não altera XP nem progresso (D31, D50).
- AC-60: Todos os blocos publicados de uma trilha acessível à pessoa estão disponíveis desde o início, em qualquer ordem (D33).
- AC-61: O primeiro acesso exige aceite da versão vigente dos termos e do aviso de privacidade, registrado com versão e data; uma nova versão exige novo aceite; ninguém registra aceite em nome de outra pessoa (D34).
- AC-65: Todo bloco é criado com a sua competência (nome obrigatório); a competência pode ser editada depois, inclusive com o bloco publicado; membro não altera competência (D53).
- AC-66: Trilha, bloco, módulo ou item publicado só pode ser arquivado; apenas rascunho pode ser apagado; membro não arquiva nem apaga conteúdo (D54).
- AC-58: Apenas a gerência e os responsáveis técnicos alteram o vínculo de uma conta de membro (D61); responsável técnico não altera papel, não desativa nem reativa contas; a efetivação fica registrada e preserva progresso, XP e títulos (D44, D58).
- AC-67: Responsável técnico e gerência são sempre efetivados: o convite para esses papéis é gravado e consumido como efetivado, a promoção de um trainee o efetiva e fica registrada, a tela de Usuários não oferece o vínculo deles e o banco recusa defini-lo como trainee (D58).
- AC-68: Evento de acompanhamento: não altera o acesso à trilha; aceita designar qualquer pessoa com acesso; recusa a mesma pessoa em dois eventos simultâneos da mesma trilha; só pode ser apagado antes do início e depois é encerrado; o painel mostra a taxa geral entre quem iniciou e separa quem está em evento de quem faz por conta própria (D59, D60).
- AC-69: Publicar uma trilha, bloco ou módulo publica junto os rascunhos de dentro; a confirmação lista exatamente o que será publicado; arquivados e níveis acima não mudam; em nível publicado há "Publicar tudo"; o editor avisa quantos rascunhos os membros não veem; membro não publica (D63).
- AC-55: Concluir um bloco concede o título do bloco uma única vez; repetir a requisição não duplica o título (D42).
- AC-56: O ranking e o perfil exibem o título escolhido pela pessoa entre os que ela conquistou (D42).
- AC-52: A gerência oculta um perfil do ranking; o perfil some do ranking para todos, a ação fica registrada e apenas a gerência pode desfazê-la (D35).

## Painel e implantação
- AC-35: Gerência autorizada consegue consultar progresso agregado por trilha.
- AC-62: Gerência e responsáveis técnicos veem, por membro, nível, títulos ganhos, atividades entregues por situação e andamento em cada trilha, conforme as definições de RB-09; membros não veem as métricas de outras pessoas (D48).
- AC-63: Gerência e responsáveis técnicos veem, por evento de trilha, a taxa de conclusão (designados que concluíram ÷ designados), quantos concluíram no período e quantos iniciaram; contas ocultas do ranking ficam fora do cálculo (D48, D49).
- AC-64: Responsável técnico ou gerente cria um evento de trilha com nome, data de início, data de conclusão posterior à de início e membros designados; só membros com acesso à trilha podem ser designados; membro comum não cria nem altera eventos (D49).
- AC-36: Responsáveis conseguem ver a fila de revisão sem acessar dados além das permissões concedidas.
- AC-37: Interface principal funciona em desktop e celular.
- AC-38: Estados de carregamento, erro, vazio e sucesso são apresentados de forma compreensível.
- AC-39: Build, lint, checagem de tipos e testes relevantes passam na CI ou no procedimento documentado.
- AC-40: Um README explica configuração, variáveis de ambiente, migrações, seeds e implantação.

## Testes negativos obrigatórios
- Membro tenta publicar uma trilha.
- Membro tenta aprovar submissão.
- Revisor tenta aprovar a própria entrega.
- Usuário tenta ler submissão de outra pessoa por ID direto.
- Cliente tenta alterar papel, XP ou estado de competência.
- Usuário tenta alterar o próprio papel; gerente tenta rebaixar o último gerente.
- Responsável técnico tenta corrigir o próprio XP ou competência.
- Membro tenta iniciar atividade de trilha bloqueada.
- Trainee tenta abrir, por URL direta, uma trilha restrita a efetivados.
- Membro tenta alterar o próprio vínculo.
- Gerência tenta definir como trainee um responsável técnico ou outro gerente.
- Membro tenta consultar as métricas de acompanhamento de outra pessoa.
- Conta desativada tenta acessar com sessão ainda válida.
- Duas requisições concorrentes tentam assumir a mesma revisão.
- Uma requisição de recompensa é repetida.
- Um convite expirado ou já usado é reapresentado.

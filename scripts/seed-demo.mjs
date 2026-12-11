// Cenario de demonstracao LOCAL (etapa 3f): contas de cada papel e trilhas de
// exemplo para testar as telas sem cadastrar tudo a mao.
//
// Uso: npm run seed:demo
//
// - So roda contra o Supabase local (127.0.0.1/localhost); recusa qualquer outro host.
// - Rodar de novo devolve o exemplo ao estado original: as trilhas de exemplo
//   (identificadores fixos 5eed...) sao apagadas e recriadas. Nada criado por
//   voce na area Conteudo e tocado, e nenhuma conta e apagada.
// - Dados ficticios (e-mails @npcp.test). Nunca usar em producao (D43).

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY (.env.development.local).",
  );
  process.exit(1);
}
if (!/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(url)) {
  console.error(`Recusando executar contra host nao-local: ${url}`);
  process.exit(1);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const PASSWORD = "npcp-teste-123";

// Responsavel tecnico e gerencia sao sempre efetivados (D58).
const ACCOUNTS = [
  {
    key: "manager",
    email: "manager@npcp.test",
    role: "manager",
    membership: "efetivado",
    name: "Gerência Teste",
  },
  {
    key: "reviewer",
    email: "revisor@npcp.test",
    role: "reviewer",
    membership: "efetivado",
    name: "Responsável Técnico Teste",
  },
  {
    key: "trainee",
    email: "trainee@npcp.test",
    role: "member",
    membership: "trainee",
    name: "Trainee Teste",
  },
  {
    key: "member",
    email: "membro@npcp.test",
    role: "member",
    membership: "efetivado",
    name: "Membro Teste",
  },
];

/** Identificador fixo do exemplo: 5eed0000-0000-4000-8000-<sufixo de 12 digitos>. */
const id = (suffix) =>
  `5eed0000-0000-4000-8000-${String(suffix).padStart(12, "0")}`;

const PATHS = { trainee: id(1), general: id(2), draft: id(3) };

/** Dia AAAA-MM-DD relativo a hoje, no horario de Brasilia (D60). */
function day(offset) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function must(label, promise) {
  const { data, error } = await promise;
  if (error) {
    console.error(`Falha em ${label}: ${error.message}`);
    process.exit(1);
  }
  return data;
}

/**
 * Insere uma linha por vez: em lote, o PostgREST grava nulo nas colunas que
 * faltam em alguma linha, em vez do valor padrao da tabela.
 */
async function insertEach(label, table, rows) {
  for (const row of rows) {
    await must(
      `${label} (${row.title ?? row.name ?? row.id ?? ""})`,
      admin.from(table).insert(row),
    );
  }
}

// ---------------------------------------------------------------------------
// Contas: cria se faltar; se existir, so ajusta papel, vinculo e senha.
// ---------------------------------------------------------------------------

const { data: listed } = await admin.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
const users = {};
for (const account of ACCOUNTS) {
  let user = (listed?.users ?? []).find(
    (u) => (u.email ?? "").toLowerCase() === account.email,
  );
  if (user) {
    await must(
      `senha de ${account.email}`,
      admin.auth.admin.updateUserById(user.id, { password: PASSWORD }),
    );
  } else {
    const created = await must(
      `conta ${account.email}`,
      admin.auth.admin.createUser({
        email: account.email,
        password: PASSWORD,
        email_confirm: true,
      }),
    );
    user = created.user;
  }
  // Mantem a data de ativacao de quem ja existia.
  const current = await must(
    `perfil atual ${account.email}`,
    admin
      .from("profiles")
      .select("activated_at")
      .eq("id", user.id)
      .maybeSingle(),
  );
  await must(
    `perfil ${account.email}`,
    admin.from("profiles").upsert({
      id: user.id,
      role: account.role,
      membership: account.membership,
      display_name: account.name,
      activated_at: current?.activated_at ?? new Date().toISOString(),
      disabled_at: null,
    }),
  );
  users[account.key] = user.id;
}

// ---------------------------------------------------------------------------
// Conteudo: apaga e recria so as trilhas do exemplo (cascata leva blocos,
// modulos, itens, pre-requisitos e eventos delas).
// ---------------------------------------------------------------------------

await must(
  "limpeza do exemplo",
  admin.from("learning_paths").delete().in("id", Object.values(PATHS)),
);

await insertEach("trilhas", "learning_paths", [
  {
    id: PATHS.trainee,
    title: "Trilha Trainee (exemplo)",
    slug: "exemplo-trilha-trainee",
    description:
      "Trilha de demonstração para o banco local: fundamentos de Git e GitHub e primeiros passos em HTML.",
    allowed_memberships: ["trainee", "efetivado"],
    status: "published",
    sort_order: 1000,
  },
  {
    id: PATHS.general,
    title: "Trilha Geral (exemplo)",
    slug: "exemplo-trilha-geral",
    description:
      "Trilha de demonstração que exige a Trilha Trainee para trainees. Efetivados acessam direto.",
    allowed_memberships: ["trainee", "efetivado"],
    status: "published",
    sort_order: 1010,
  },
  {
    id: PATHS.draft,
    title: "Trilha em rascunho (exemplo)",
    slug: "exemplo-trilha-rascunho",
    description: "Só aparece na área Conteúdo, até ser publicada.",
    allowed_memberships: ["efetivado"],
    status: "draft",
    sort_order: 1020,
  },
]);

// Trainee precisa concluir a Trilha Trainee (D27, D44). Ate a Fase 4 nenhuma
// trilha conta como concluida, entao o trainee ve a geral bloqueada.
await must(
  "pre-requisito",
  admin.from("learning_path_prerequisites").insert({
    learning_path_id: PATHS.general,
    required_path_id: PATHS.trainee,
    applies_to: "trainee",
  }),
);

const B = {
  git: id(101),
  html: id(102),
  practices: id(103),
  draftPathBlock: id(104),
};
await insertEach("blocos", "blocks", [
  {
    id: B.git,
    learning_path_id: PATHS.trainee,
    title: "Git e GitHub",
    description: "Versionamento de código do zero até o primeiro repositório.",
    competency_title: "Versionamento com Git",
    competency_description:
      "Cria repositórios, faz commits com boas mensagens e publica no GitHub.",
    status: "published",
    sort_order: 10,
  },
  {
    id: B.html,
    learning_path_id: PATHS.trainee,
    title: "HTML e CSS",
    description: "Bloco ainda em montagem: aparece só na área Conteúdo.",
    competency_title: "Páginas web estáticas",
    status: "draft",
    sort_order: 20,
  },
  {
    id: B.practices,
    learning_path_id: PATHS.general,
    title: "Boas práticas no GitHub",
    competency_title: "Colaboração no GitHub",
    competency_description: "Organiza repositórios em times e organizações.",
    status: "published",
    sort_order: 10,
  },
  {
    id: B.draftPathBlock,
    learning_path_id: PATHS.draft,
    title: "Bloco de exemplo",
    competency_title: "Competência de exemplo",
    status: "draft",
    sort_order: 10,
  },
]);

const M = {
  intro: id(201),
  firstSteps: id(202),
  htmlBasics: id(203),
  orgs: id(204),
};
await insertEach("modulos", "modules", [
  {
    id: M.intro,
    block_id: B.git,
    title: "Introdução ao versionamento de código",
    status: "published",
    sort_order: 10,
  },
  {
    id: M.firstSteps,
    block_id: B.git,
    title: "Primeiros passos",
    status: "published",
    sort_order: 30,
  },
  {
    id: M.htmlBasics,
    block_id: B.html,
    title: "Fundamentos de HTML",
    status: "draft",
    sort_order: 10,
  },
  {
    id: M.orgs,
    block_id: B.practices,
    title: "Times e organizações",
    status: "published",
    sort_order: 10,
  },
]);

// Links de video cadastrados pelo responsavel do produto no banco local.
const VIDEOS = {
  versioning: "https://www.youtube.com/watch?v=8MsYOAnU1eY",
  gitGithub: "https://www.youtube.com/watch?v=F5UVBO8HWd4",
  organizations: "https://www.youtube.com/watch?v=sKitpnyNtcg",
  vscode: "https://www.youtube.com/watch?v=igALAiE5ZB8",
};

const video = (n, block, mod, title, link, sort, status = "published") => ({
  id: id(n),
  block_id: block,
  module_id: mod,
  item_type: "video",
  title,
  url: link,
  status,
  sort_order: sort,
});
const delivery = (
  n,
  block,
  type,
  title,
  instructions,
  criteria,
  sort,
  extra = {},
) => ({
  id: id(n),
  block_id: block,
  item_type: type,
  title,
  instructions,
  approval_criteria: criteria,
  status: "published",
  sort_order: sort,
  ...extra,
});

await insertEach("itens", "items", [
  video(
    301,
    B.git,
    M.intro,
    "O que é versionamento de código",
    VIDEOS.versioning,
    10,
  ),
  video(302, B.git, M.intro, "Introdução a Git e GitHub", VIDEOS.gitGithub, 20),
  video(303, B.git, M.intro, "GitHub Organizations", VIDEOS.organizations, 30),
  video(
    304,
    B.git,
    M.firstSteps,
    "Instalando e configurando o Git no VS Code",
    VIDEOS.vscode,
    10,
  ),
  video(
    305,
    B.git,
    M.firstSteps,
    "Vídeo em rascunho (exemplo)",
    VIDEOS.gitGithub,
    20,
    "draft",
  ),
  delivery(
    401,
    B.git,
    "open_question",
    "O que é um commit?",
    "Explique com suas palavras o que é um commit e por que a mensagem importa.\nDê um exemplo de boa mensagem.",
    "Define commit como registro de uma mudança; traz um exemplo de mensagem clara.",
    20,
  ),
  delivery(
    402,
    B.git,
    "link_submission",
    "Repositório com o primeiro commit",
    "Crie um repositório público no GitHub com um README e pelo menos dois commits. Envie o link.",
    "Repositório público, README presente e histórico com mais de um commit.",
    40,
    {
      url: "https://docs.github.com/pt/get-started/start-your-journey/hello-world",
    },
  ),
  delivery(
    403,
    B.git,
    "block_final",
    "Entrega final: perfil do GitHub",
    "Monte o README do seu perfil no GitHub apresentando você e seus projetos.",
    "README de perfil publicado, com apresentação e pelo menos um projeto fixado.",
    50,
  ),
  {
    ...delivery(
      404,
      B.git,
      "open_question",
      "Questão antiga (arquivada)",
      "Substituída pela questão sobre commits.",
      "Não se aplica.",
      60,
    ),
    status: "archived",
  },
  {
    ...delivery(
      405,
      B.html,
      "open_question",
      "Estrutura de uma página",
      "Descreva as partes de um documento HTML.",
      "Cita head, body e a função de cada um.",
      20,
    ),
    status: "draft",
  },
  video(
    306,
    B.practices,
    M.orgs,
    "GitHub Organizations",
    VIDEOS.organizations,
    10,
  ),
  delivery(
    406,
    B.practices,
    "link_submission",
    "Organização de exemplo",
    "Crie uma organização no GitHub e um repositório dentro dela. Envie o link.",
    "Organização criada, com ao menos um repositório.",
    20,
  ),
  {
    id: id(501),
    learning_path_id: PATHS.trainee,
    item_type: "path_final",
    title: "Projeto final: portfólio no GitHub Pages",
    instructions:
      "Publique um portfólio simples no GitHub Pages, feito ao longo da trilha.",
    approval_criteria:
      "Site publicado, repositório público e histórico de commits ao longo da trilha.",
    status: "published",
  },
]);

// ---------------------------------------------------------------------------
// Eventos de acompanhamento (D49, D59, D60), com datas relativas a hoje.
// ---------------------------------------------------------------------------

const E = {
  past: id(601),
  current: id(602),
  next: id(603),
  capacitation: id(604),
};
await insertEach("eventos", "path_events", [
  {
    id: E.past,
    learning_path_id: PATHS.trainee,
    name: "Turma de exemplo (concluída)",
    starts_on: day(-70),
    ends_on: day(-35),
  },
  {
    id: E.current,
    learning_path_id: PATHS.trainee,
    name: "Turma de exemplo (em andamento)",
    starts_on: day(-10),
    ends_on: day(30),
  },
  {
    id: E.next,
    learning_path_id: PATHS.trainee,
    name: "Turma de exemplo (próxima)",
    starts_on: day(45),
    ends_on: day(90),
  },
  {
    id: E.capacitation,
    learning_path_id: PATHS.general,
    name: "Capacitação para projeto (exemplo)",
    starts_on: day(-5),
    ends_on: day(20),
  },
]);
await insertEach("designados", "path_event_members", [
  { event_id: E.past, user_id: users.trainee },
  { event_id: E.current, user_id: users.trainee },
  { event_id: E.current, user_id: users.member },
  { event_id: E.capacitation, user_id: users.member },
]);
await must(
  "prazo do bloco",
  admin
    .from("path_event_blocks")
    .insert({ event_id: E.current, block_id: B.git, due_on: day(10) }),
);

console.log("Cenário de demonstração pronto (apenas local).");
console.log("Contas (senha para todas: npcp-teste-123):");
for (const account of ACCOUNTS) {
  console.log(
    `  ${account.email.padEnd(20)} ${account.role}, ${account.membership}`,
  );
}
console.log(
  "Trilhas de exemplo: Trilha Trainee, Trilha Geral (bloqueada para trainee) e uma em rascunho.",
);

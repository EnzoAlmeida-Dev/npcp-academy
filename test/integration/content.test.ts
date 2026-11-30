import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import type { Database } from "@/types/database";

import {
  admin,
  createUser,
  deleteCreatedUsers,
  type TestUser,
} from "./helpers";

type PathInsert = Database["public"]["Tables"]["learning_paths"]["Insert"];
type ItemInsert = Database["public"]["Tables"]["items"]["Insert"];
type Status = Database["public"]["Enums"]["content_status"];

const createdPaths: string[] = [];

afterAll(async () => {
  // Trilhas publicadas nao podem ser apagadas pela API; limpa com a chave de servico.
  if (createdPaths.length > 0) {
    await admin.from("learning_paths").delete().in("id", createdPaths);
  }
  await deleteCreatedUsers();
});

const slug = () => `trilha-${randomUUID().slice(0, 8)}`;

async function createPath(editor: TestUser, values: Partial<PathInsert> = {}) {
  const { data, error } = await editor.client
    .from("learning_paths")
    .insert({ title: "Trilha de teste", slug: slug(), ...values })
    .select()
    .single();
  if (error || !data) {
    throw new Error(`trilha: ${error?.message}`);
  }
  createdPaths.push(data.id);
  return data;
}

async function createBlock(
  editor: TestUser,
  pathId: string,
  status: Status = "published",
) {
  const { data, error } = await editor.client
    .from("blocks")
    .insert({
      learning_path_id: pathId,
      title: "Git e GitHub",
      competency_title: "Fundamentos de Git",
      status,
    })
    .select()
    .single();
  if (error || !data) {
    throw new Error(`bloco: ${error?.message}`);
  }
  return data;
}

async function createModule(
  editor: TestUser,
  blockId: string,
  status: Status = "published",
) {
  const { data, error } = await editor.client
    .from("modules")
    .insert({ block_id: blockId, title: "Módulo 1: primeiros passos", status })
    .select()
    .single();
  if (error || !data) {
    throw new Error(`modulo: ${error?.message}`);
  }
  return data;
}

async function createItem(editor: TestUser, values: ItemInsert) {
  return editor.client.from("items").insert(values).select().single();
}

const videoIn = (
  blockId: string,
  moduleId: string,
  status: Status = "published",
): ItemInsert => ({
  block_id: blockId,
  module_id: moduleId,
  item_type: "video",
  title: "Aula 1",
  url: "https://www.youtube.com/watch?v=exemplo",
  status,
});

/** Trilha publicada com bloco, modulo e video publicados. */
async function publishedPathWithContent(
  editor: TestUser,
  values: Partial<PathInsert> = {},
) {
  const path = await createPath(editor, { status: "published", ...values });
  const block = await createBlock(editor, path.id);
  const mod = await createModule(editor, block.id);
  const { data: video, error } = await createItem(
    editor,
    videoIn(block.id, mod.id),
  );
  if (error || !video) {
    throw new Error(`video: ${error?.message}`);
  }
  return { path, block, mod, video };
}

describe("permissao de escrita (D23)", () => {
  it("membro nao cria trilha; responsavel tecnico e gerencia criam", async () => {
    const member = await createUser("member");
    const denied = await member.client
      .from("learning_paths")
      .insert({ title: "Tentativa", slug: slug() });
    expect(denied.error).not.toBeNull();

    for (const role of ["reviewer", "manager"] as const) {
      const editor = await createUser(role);
      const path = await createPath(editor);
      expect(path.status).toBe("draft");
    }
  });

  it("autoria vem da sessao, nao do cliente", async () => {
    const reviewer = await createUser("reviewer");
    const other = await createUser("manager");
    const path = await createPath(reviewer, {
      created_by: other.id,
      updated_by: other.id,
    });
    expect(path.created_by).toBe(reviewer.id);
    expect(path.updated_by).toBe(reviewer.id);
  });

  it("edicao de textos e links em conteudo publicado registra quem alterou (D26)", async () => {
    const author = await createUser("reviewer");
    const editor = await createUser("manager");
    const { path, video } = await publishedPathWithContent(author);

    const updatedPath = await editor.client
      .from("learning_paths")
      .update({ title: "Trilha renomeada", description: "Nova descrição" })
      .eq("id", path.id)
      .select()
      .single();
    expect(updatedPath.error).toBeNull();
    expect(updatedPath.data).toMatchObject({
      title: "Trilha renomeada",
      created_by: author.id,
      updated_by: editor.id,
    });

    const updatedVideo = await editor.client
      .from("items")
      .update({ url: "https://youtu.be/outro", title: "Aula 1 revisada" })
      .eq("id", video.id)
      .select()
      .single();
    expect(updatedVideo.error).toBeNull();
    expect(updatedVideo.data?.url).toBe("https://youtu.be/outro");
  });

  it("membro nao edita nem apaga conteudo", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const { path } = await publishedPathWithContent(editor);
    await member.client
      .from("learning_paths")
      .update({ title: "Alterado" })
      .eq("id", path.id);
    await member.client.from("learning_paths").delete().eq("id", path.id);
    const { data } = await admin
      .from("learning_paths")
      .select("title")
      .eq("id", path.id);
    expect(data).toEqual([{ title: "Trilha de teste" }]);
  });
});

describe("validacao da trilha", () => {
  it("rejeita slug fora do formato e slug repetido", async () => {
    const editor = await createUser("reviewer");
    const bad = await editor.client
      .from("learning_paths")
      .insert({ title: "Trilha", slug: "Com Espaço" });
    expect(bad.error).not.toBeNull();

    const path = await createPath(editor);
    const dup = await editor.client
      .from("learning_paths")
      .insert({ title: "Outra", slug: path.slug });
    expect(dup.error).not.toBeNull();
  });

  it("exige ao menos um vinculo com acesso", async () => {
    const editor = await createUser("reviewer");
    const { error } = await editor.client
      .from("learning_paths")
      .insert({ title: "Sem público", slug: slug(), allowed_memberships: [] });
    expect(error).not.toBeNull();
  });
});

describe("status e exclusao (D26, D54)", () => {
  it("publicado nao volta para rascunho; pode ser arquivado e republicado", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor, { status: "published" });
    expect(path.published_at).not.toBeNull();

    const back = await editor.client
      .from("learning_paths")
      .update({ status: "draft" })
      .eq("id", path.id);
    expect(back.error?.message).toContain("invalid_status_transition");

    const archived = await editor.client
      .from("learning_paths")
      .update({ status: "archived" })
      .eq("id", path.id)
      .select()
      .single();
    expect(archived.data?.status).toBe("archived");

    const republished = await editor.client
      .from("learning_paths")
      .update({ status: "published" })
      .eq("id", path.id)
      .select()
      .single();
    expect(republished.data?.status).toBe("published");
    expect(republished.data?.published_at).toBe(path.published_at);
  });

  it("so rascunho pode ser apagado; publicado e arquivado permanecem", async () => {
    const editor = await createUser("reviewer");
    const draft = await createPath(editor);
    const {
      path: published,
      block,
      mod,
      video,
    } = await publishedPathWithContent(editor);
    const archived = await createPath(editor, { status: "published" });
    await editor.client
      .from("learning_paths")
      .update({ status: "archived" })
      .eq("id", archived.id);

    for (const table of ["items", "modules", "blocks"] as const) {
      const id = { items: video.id, modules: mod.id, blocks: block.id }[table];
      await editor.client.from(table).delete().eq("id", id);
      const { data } = await admin.from(table).select("id").eq("id", id);
      expect(data, `${table} publicado nao pode ser apagado`).toHaveLength(1);
    }

    for (const id of [draft.id, published.id, archived.id]) {
      await editor.client.from("learning_paths").delete().eq("id", id);
    }
    const { data } = await admin
      .from("learning_paths")
      .select("id")
      .in("id", [draft.id, published.id, archived.id]);
    expect(data?.map((p) => p.id).sort()).toEqual(
      [published.id, archived.id].sort(),
    );
  });

  it("tipo do item fica fixo depois de publicado e o item nao troca de modulo", async () => {
    const editor = await createUser("reviewer");
    const { block, video } = await publishedPathWithContent(editor);
    const otherModule = await createModule(editor, block.id);

    const typeChange = await editor.client
      .from("items")
      .update({
        item_type: "open_question",
        approval_criteria: "Resposta completa",
      })
      .eq("id", video.id);
    expect(typeChange.error?.message).toContain("item_type_locked");

    const move = await editor.client
      .from("items")
      .update({ module_id: otherModule.id })
      .eq("id", video.id);
    expect(move.error?.message).toContain("item_parent_immutable");
  });
});

describe("modulos de videos (D55)", () => {
  it("video exige modulo; entrega fica direto no bloco, sem modulo", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");
    const mod = await createModule(editor, block.id, "draft");

    const videoWithoutModule = await createItem(editor, {
      block_id: block.id,
      item_type: "video",
      title: "Sem módulo",
      url: "https://youtu.be/x",
    });
    expect(videoWithoutModule.error).not.toBeNull();

    const questionInModule = await createItem(editor, {
      block_id: block.id,
      module_id: mod.id,
      item_type: "open_question",
      title: "Questão",
      approval_criteria: "Resposta completa",
    });
    expect(questionInModule.error).not.toBeNull();

    const question = await createItem(editor, {
      block_id: block.id,
      item_type: "open_question",
      title: "Questão",
      approval_criteria: "Resposta completa",
    });
    expect(question.error).toBeNull();
  });

  it("video nao entra em modulo de outro bloco", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const blockA = await createBlock(editor, path.id, "draft");
    const blockB = await createBlock(editor, path.id, "draft");
    const moduleOfB = await createModule(editor, blockB.id, "draft");

    const { error } = await createItem(
      editor,
      videoIn(blockA.id, moduleOfB.id, "draft"),
    );
    expect(error?.message).toContain("module_not_in_block");
  });

  it("modulo nao muda de bloco", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const blockA = await createBlock(editor, path.id, "draft");
    const blockB = await createBlock(editor, path.id, "draft");
    const mod = await createModule(editor, blockA.id, "draft");
    const { error } = await editor.client
      .from("modules")
      .update({ block_id: blockB.id })
      .eq("id", mod.id);
    expect(error?.message).toContain("module_parent_immutable");
  });

  it("video publicado em modulo rascunho fica oculto para o membro", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const path = await createPath(editor, { status: "published" });
    const block = await createBlock(editor, path.id);
    const draftModule = await createModule(editor, block.id, "draft");
    const { data: video } = await createItem(
      editor,
      videoIn(block.id, draftModule.id),
    );

    const modules = await member.client
      .from("modules")
      .select("id")
      .eq("id", draftModule.id);
    expect(modules.data).toHaveLength(0);
    const items = await member.client
      .from("items")
      .select("id")
      .eq("id", video!.id);
    expect(items.data).toHaveLength(0);
  });
});

describe("regras dos itens (D38, D40, D45)", () => {
  it("video exige link http(s)", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");
    const mod = await createModule(editor, block.id, "draft");

    const noUrl = await createItem(editor, {
      ...videoIn(block.id, mod.id, "draft"),
      url: null,
    });
    expect(noUrl.error).not.toBeNull();

    const badScheme = await createItem(editor, {
      ...videoIn(block.id, mod.id, "draft"),
      url: "javascript:alert(1)",
    });
    expect(badScheme.error).not.toBeNull();
  });

  it("entregas exigem criterio de aprovacao", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");
    const { error } = await createItem(editor, {
      block_id: block.id,
      item_type: "open_question",
      title: "Questão",
    });
    expect(error).not.toBeNull();
  });

  it("entrega geral pertence a trilha e as demais a um bloco", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");

    const finalInBlock = await createItem(editor, {
      block_id: block.id,
      item_type: "path_final",
      title: "Projeto",
      approval_criteria: "Projeto funcionando",
    });
    expect(finalInBlock.error).not.toBeNull();

    const questionInPath = await createItem(editor, {
      learning_path_id: path.id,
      item_type: "open_question",
      title: "Questão",
      approval_criteria: "Resposta completa",
    });
    expect(questionInPath.error).not.toBeNull();
  });

  it("uma entrega final ativa por bloco e uma entrega geral ativa por trilha", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");
    const finalItem = {
      block_id: block.id,
      item_type: "block_final" as const,
      title: "README",
      approval_criteria: "README completo",
    };
    expect((await createItem(editor, finalItem)).error).toBeNull();
    expect((await createItem(editor, finalItem)).error).not.toBeNull();

    const pathFinal = {
      learning_path_id: path.id,
      item_type: "path_final" as const,
      title: "Projeto",
      approval_criteria: "Projeto funcionando",
    };
    expect((await createItem(editor, pathFinal)).error).toBeNull();
    expect((await createItem(editor, pathFinal)).error).not.toBeNull();
  });
});

describe("competencia do bloco (D53)", () => {
  it("bloco e criado com a sua competencia, que e obrigatoria", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor);
    const without = await editor.client
      .from("blocks")
      .insert({
        learning_path_id: path.id,
        title: "Bloco sem competência",
      } as never);
    expect(without.error).not.toBeNull();

    const tooShort = await editor.client
      .from("blocks")
      .insert({
        learning_path_id: path.id,
        title: "Bloco",
        competency_title: "X",
      });
    expect(tooShort.error).not.toBeNull();
  });

  it("competencia de um bloco publicado pode ser editada, registrando quem alterou", async () => {
    const author = await createUser("reviewer");
    const editor = await createUser("manager");
    const { block } = await publishedPathWithContent(author);

    const { data, error } = await editor.client
      .from("blocks")
      .update({
        competency_title: "Versionamento com Git",
        competency_description: "Cria commits claros e organiza o histórico.",
      })
      .eq("id", block.id)
      .select()
      .single();
    expect(error).toBeNull();
    expect(data).toMatchObject({
      competency_title: "Versionamento com Git",
      updated_by: editor.id,
    });
  });

  it("membro nao altera a competencia de um bloco", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const { block } = await publishedPathWithContent(editor);
    await member.client
      .from("blocks")
      .update({ competency_title: "Alterada por membro" })
      .eq("id", block.id);
    const { data } = await admin
      .from("blocks")
      .select("competency_title")
      .eq("id", block.id)
      .single();
    expect(data?.competency_title).toBe("Fundamentos de Git");
  });
});

describe("pre-requisitos (D27)", () => {
  it("rejeita ciclo direto e indireto", async () => {
    const editor = await createUser("reviewer");
    const a = await createPath(editor);
    const b = await createPath(editor);
    const c = await createPath(editor);
    const link = (from: string, to: string) =>
      editor.client
        .from("learning_path_prerequisites")
        .insert({ learning_path_id: from, required_path_id: to });

    expect((await link(a.id, a.id)).error).not.toBeNull();
    expect((await link(a.id, b.id)).error).toBeNull();
    expect((await link(b.id, c.id)).error).toBeNull();
    expect((await link(c.id, a.id)).error?.message).toContain(
      "prerequisite_cycle",
    );
  });
});

describe("acesso de membros (D33, D44)", () => {
  it("membro nao ve rascunho nem trilha de outro vinculo", async () => {
    const editor = await createUser("reviewer");
    const trainee = await createUser("member", { membership: "trainee" });
    const draft = await createPath(editor);
    const onlyEfetivados = await createPath(editor, {
      status: "published",
      allowed_memberships: ["efetivado"],
    });

    const { data } = await trainee.client
      .from("learning_paths")
      .select("id")
      .in("id", [draft.id, onlyEfetivados.id]);
    expect(data).toHaveLength(0);

    const catalog = await trainee.client.rpc("list_catalog");
    const ids = (catalog.data ?? []).map((p) => p.id);
    expect(ids).not.toContain(draft.id);
    expect(ids).not.toContain(onlyEfetivados.id);
  });

  it("trainee nao le blocos, modulos nem itens de trilha restrita a efetivados, mesmo pelo id (AC-57)", async () => {
    const editor = await createUser("reviewer");
    const trainee = await createUser("member", { membership: "trainee" });
    const { path, block, mod, video } = await publishedPathWithContent(editor, {
      allowed_memberships: ["efetivado"],
    });

    expect(
      (await trainee.client.from("blocks").select("id").eq("id", block.id))
        .data,
    ).toHaveLength(0);
    expect(
      (await trainee.client.from("modules").select("id").eq("id", mod.id)).data,
    ).toHaveLength(0);
    expect(
      (await trainee.client.from("items").select("id").eq("id", video.id)).data,
    ).toHaveLength(0);
    const access = await trainee.client.rpc("can_access_path", {
      p_path_id: path.id,
    });
    expect(access.data).toBe(false);
  });

  it("membro ve todos os blocos e modulos publicados de uma trilha acessivel, e nada em rascunho", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const { path, block, mod, video } = await publishedPathWithContent(editor);
    const draftBlock = await createBlock(editor, path.id, "draft");
    const second = await createBlock(editor, path.id);

    const blocks = await member.client
      .from("blocks")
      .select("id")
      .eq("learning_path_id", path.id);
    expect(blocks.data?.map((b) => b.id).sort()).toEqual(
      [block.id, second.id].sort(),
    );
    expect(blocks.data?.map((b) => b.id)).not.toContain(draftBlock.id);

    const modules = await member.client
      .from("modules")
      .select("id")
      .eq("block_id", block.id);
    expect(modules.data?.map((m) => m.id)).toEqual([mod.id]);
    const items = await member.client
      .from("items")
      .select("id")
      .eq("module_id", mod.id);
    expect(items.data?.map((i) => i.id)).toEqual([video.id]);
  });

  it("trainee ve a trilha bloqueada no catalogo, com o motivo, mas nao o conteudo; efetivado acessa", async () => {
    const editor = await createUser("reviewer");
    const trainee = await createUser("member", { membership: "trainee" });
    const efetivado = await createUser("member", { membership: "efetivado" });

    const traineePath = await createPath(editor, {
      title: "Trilha trainee",
      status: "published",
      allowed_memberships: ["trainee", "efetivado"],
    });
    const { path: general, block } = await publishedPathWithContent(editor, {
      title: "Trilha geral",
      allowed_memberships: ["trainee", "efetivado"],
    });
    await editor.client.from("learning_path_prerequisites").insert({
      learning_path_id: general.id,
      required_path_id: traineePath.id,
      applies_to: "trainee",
    });

    const traineeCatalog = await trainee.client.rpc("list_catalog");
    expect(traineeCatalog.data?.find((p) => p.id === general.id)).toMatchObject(
      {
        accessible: false,
        missing_prerequisites: ["Trilha trainee"],
      },
    );
    const hidden = await trainee.client
      .from("blocks")
      .select("id")
      .eq("learning_path_id", general.id);
    expect(hidden.data).toHaveLength(0);

    const efetivadoCatalog = await efetivado.client.rpc("list_catalog");
    expect(
      efetivadoCatalog.data?.find((p) => p.id === general.id),
    ).toMatchObject({
      accessible: true,
      missing_prerequisites: [],
    });
    const visible = await efetivado.client
      .from("blocks")
      .select("id")
      .eq("learning_path_id", general.id);
    expect(visible.data?.map((b) => b.id)).toEqual([block.id]);
  });

  it("conta desativada nao ve conteudo", async () => {
    const editor = await createUser("reviewer");
    const manager = await createUser("manager");
    const member = await createUser("member", { membership: "efetivado" });
    const { path } = await publishedPathWithContent(editor);
    await manager.client.rpc("set_user_disabled", {
      p_user_id: member.id,
      p_disabled: true,
    });

    const { data } = await member.client
      .from("learning_paths")
      .select("id")
      .eq("id", path.id);
    expect(data).toHaveLength(0);
    const catalog = await member.client.rpc("list_catalog");
    expect(catalog.data ?? []).toHaveLength(0);
  });
});

describe("publicar por hierarquia (D63)", () => {
  const statusOf = async (
    table: "learning_paths" | "blocks" | "modules" | "items",
    id: string,
  ) =>
    (await admin.from(table).select("status").eq("id", id).single()).data
      ?.status;

  const delivery = (blockId: string, status: Status = "draft"): ItemInsert => ({
    block_id: blockId,
    item_type: "open_question",
    title: "Questão",
    approval_criteria: "Clareza",
    status,
  });

  async function draftTree(editor: TestUser) {
    const path = await createPath(editor);
    const block = await createBlock(editor, path.id, "draft");
    const mod = await createModule(editor, block.id, "draft");
    const video = (await createItem(editor, videoIn(block.id, mod.id, "draft")))
      .data!;
    const question = (await createItem(editor, delivery(block.id))).data!;
    const final = (
      await createItem(editor, {
        learning_path_id: path.id,
        item_type: "path_final",
        title: "Projeto final",
        approval_criteria: "Site no ar",
      })
    ).data!;
    return { path, block, mod, video, question, final };
  }

  const publish = (editor: TestUser, kind: string, id: string) =>
    editor.client.rpc("publish_content", { p_kind: kind, p_id: id });

  it("publicar o modulo publica os videos em rascunho, e nada acima dele", async () => {
    const editor = await createUser("reviewer");
    const t = await draftTree(editor);
    const { data, error } = await publish(editor, "module", t.mod.id);
    expect(error).toBeNull();
    expect(data).toBe(2);
    expect(await statusOf("modules", t.mod.id)).toBe("published");
    expect(await statusOf("items", t.video.id)).toBe("published");
    expect(await statusOf("items", t.question.id)).toBe("draft");
    expect(await statusOf("blocks", t.block.id)).toBe("draft");
    expect(await statusOf("learning_paths", t.path.id)).toBe("draft");
  });

  it("publicar o bloco publica modulos, videos e entregas dele", async () => {
    const editor = await createUser("reviewer");
    const t = await draftTree(editor);
    const other = await createBlock(editor, t.path.id, "draft");
    expect((await publish(editor, "block", t.block.id)).data).toBe(4);
    for (const [table, id] of [
      ["blocks", t.block.id],
      ["modules", t.mod.id],
      ["items", t.video.id],
      ["items", t.question.id],
    ] as const) {
      expect(await statusOf(table, id)).toBe("published");
    }
    expect(await statusOf("blocks", other.id)).toBe("draft");
    expect(await statusOf("items", t.final.id)).toBe("draft");
  });

  it("publicar a trilha publica tudo e o membro passa a ver", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const t = await draftTree(editor);
    const listed = await editor.client.rpc("content_drafts_under", {
      p_kind: "path",
      p_id: t.path.id,
    });
    expect(listed.data?.map((d) => d.id).sort()).toEqual(
      [t.block.id, t.mod.id, t.video.id, t.question.id, t.final.id].sort(),
    );

    expect((await publish(editor, "path", t.path.id)).data).toBe(6);
    const items = await member.client
      .from("items")
      .select("id")
      .in("id", [t.video.id, t.question.id, t.final.id]);
    expect(items.data).toHaveLength(3);
    const left = await editor.client.rpc("content_drafts_under", {
      p_kind: "path",
      p_id: t.path.id,
    });
    expect(left.data).toEqual([]);
  });

  it("nao republica arquivados nem mexe no que esta dentro deles", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor, { status: "published" });
    const block = await createBlock(editor, path.id);
    const archived = await createModule(editor, block.id, "published");
    const inside = (
      await createItem(editor, videoIn(block.id, archived.id, "draft"))
    ).data!;
    await editor.client
      .from("modules")
      .update({ status: "archived" })
      .eq("id", archived.id);
    const open = await createModule(editor, block.id, "published");
    const archivedVideo = (
      await createItem(editor, videoIn(block.id, open.id, "published"))
    ).data!;
    await editor.client
      .from("items")
      .update({ status: "archived" })
      .eq("id", archivedVideo.id);

    expect((await publish(editor, "path", path.id)).data).toBe(0);
    expect(await statusOf("modules", archived.id)).toBe("archived");
    expect(await statusOf("items", inside.id)).toBe("draft");
    expect(await statusOf("items", archivedVideo.id)).toBe("archived");
  });

  it("publicar tudo em um nivel ja publicado publica so os rascunhos de dentro", async () => {
    const editor = await createUser("reviewer");
    const { block, mod } = await publishedPathWithContent(editor);
    const late = (await createItem(editor, videoIn(block.id, mod.id, "draft")))
      .data!;
    expect((await publish(editor, "block", block.id)).data).toBe(1);
    expect(await statusOf("items", late.id)).toBe("published");
  });

  it("republicar o modulo arquivado publica tambem os rascunhos dele", async () => {
    const editor = await createUser("reviewer");
    const path = await createPath(editor, { status: "published" });
    const block = await createBlock(editor, path.id);
    const mod = await createModule(editor, block.id, "published");
    await editor.client
      .from("modules")
      .update({ status: "archived" })
      .eq("id", mod.id);
    const video = (await createItem(editor, videoIn(block.id, mod.id, "draft")))
      .data!;
    expect((await publish(editor, "module", mod.id)).data).toBe(2);
    expect(await statusOf("items", video.id)).toBe("published");
  });

  it("membro nao publica; alvo inexistente ou tipo invalido sao recusados", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member", { membership: "efetivado" });
    const t = await draftTree(editor);
    const denied = await publish(member, "path", t.path.id);
    expect(denied.error?.message).toContain("not_authorized");
    expect(await statusOf("learning_paths", t.path.id)).toBe("draft");
    const seen = await member.client.rpc("content_drafts_under", {
      p_kind: "path",
      p_id: t.path.id,
    });
    expect(seen.data).toEqual([]);

    const missing = await publish(editor, "module", randomUUID());
    expect(missing.error?.message).toContain("not_found");
    const invalid = await publish(editor, "tudo", t.path.id);
    expect(invalid.error?.message).toContain("invalid_input");
  });
});

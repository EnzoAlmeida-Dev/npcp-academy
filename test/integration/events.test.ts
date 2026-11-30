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

const createdPaths: string[] = [];

afterAll(async () => {
  if (createdPaths.length > 0) {
    await admin.from("learning_paths").delete().in("id", createdPaths);
  }
  await deleteCreatedUsers();
});

/** "Hoje" em Brasilia, no mesmo formato do banco (AAAA-MM-DD). */
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );

function day(offset: number) {
  const date = new Date(`${today()}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function publishedPath(
  editor: TestUser,
  values: Partial<PathInsert> = {},
) {
  const { data, error } = await editor.client
    .from("learning_paths")
    .insert({
      title: "Trilha com evento",
      slug: `evento-${randomUUID().slice(0, 8)}`,
      status: "published",
      ...values,
    })
    .select()
    .single();
  if (error || !data) {
    throw new Error(`trilha: ${error?.message}`);
  }
  createdPaths.push(data.id);
  return data;
}

async function createEvent(
  editor: TestUser,
  pathId: string,
  starts = -5,
  ends = 30,
  name = "Turma de teste",
) {
  const { data, error } = await editor.client
    .from("path_events")
    .insert({
      learning_path_id: pathId,
      name,
      starts_on: day(starts),
      ends_on: day(ends),
    })
    .select()
    .single();
  if (error || !data) {
    throw new Error(`evento: ${error?.message}`);
  }
  return data;
}

const designate = (editor: TestUser, eventId: string, userId: string) =>
  editor.client
    .from("path_event_members")
    .insert({ event_id: eventId, user_id: userId })
    .select()
    .single();

describe("eventos: permissoes (D49)", () => {
  it("responsavel tecnico cria evento; autoria vem da sessao", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);
    expect(event.created_by).toBe(editor.id);
    expect(event.closed_on).toBeNull();
  });

  it("membro nao cria, nao le e nao altera eventos", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);

    const insert = await member.client.from("path_events").insert({
      learning_path_id: path.id,
      name: "Invasora",
      starts_on: day(1),
      ends_on: day(10),
    });
    expect(insert.error).not.toBeNull();

    const read = await member.client
      .from("path_events")
      .select("id")
      .eq("id", event.id);
    expect(read.data).toHaveLength(0);

    await member.client
      .from("path_events")
      .update({ name: "Alterado" })
      .eq("id", event.id);
    const designation = await designate(member, event.id, member.id);
    expect(designation.error).not.toBeNull();
    const people = await member.client.rpc("list_event_people", {
      p_event_id: event.id,
    });
    expect(people.error?.message).toContain("not_authorized");

    const { data } = await admin
      .from("path_events")
      .select("name")
      .eq("id", event.id)
      .single();
    expect(data?.name).toBe("Turma de teste");
  });

  it("evento so em trilha publicada", async () => {
    const editor = await createUser("reviewer");
    const draft = await publishedPath(editor, { status: "draft" });
    const { error } = await editor.client.from("path_events").insert({
      learning_path_id: draft.id,
      name: "Turma",
      starts_on: day(1),
      ends_on: day(10),
    });
    expect(error?.message).toContain("event_path_not_published");
  });

  it("conclusao precisa ser posterior ao inicio", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    for (const [starts, ends] of [
      [5, 5],
      [5, 4],
    ]) {
      const { error } = await editor.client.from("path_events").insert({
        learning_path_id: path.id,
        name: "Turma",
        starts_on: day(starts),
        ends_on: day(ends),
      });
      expect(error?.message).toContain("path_events_dates");
    }
  });
});

describe("eventos: designacao (D59, D60)", () => {
  it("designa qualquer papel com acesso e registra quem designou", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);
    for (const role of ["member", "reviewer", "manager"] as const) {
      const person = await createUser(role);
      const { data, error } = await designate(editor, event.id, person.id);
      expect(error).toBeNull();
      expect(data?.added_by).toBe(editor.id);
    }
  });

  it("recusa quem nao tem acesso pelo vinculo ou esta com a conta desativada", async () => {
    const editor = await createUser("reviewer");
    const onlyEfetivados = await publishedPath(editor, {
      allowed_memberships: ["efetivado"],
    });
    const event = await createEvent(editor, onlyEfetivados.id);

    const trainee = await createUser("member", { membership: "trainee" });
    const refused = await designate(editor, event.id, trainee.id);
    expect(refused.error?.message).toContain("event_member_not_eligible");

    const disabled = await createUser("member", { membership: "efetivado" });
    await admin
      .from("profiles")
      .update({ disabled_at: new Date().toISOString() })
      .eq("id", disabled.id);
    const refusedDisabled = await designate(editor, event.id, disabled.id);
    expect(refusedDisabled.error?.message).toContain(
      "event_member_not_eligible",
    );
  });

  it("nao exige pre-requisitos concluidos", async () => {
    const editor = await createUser("reviewer");
    const base = await publishedPath(editor);
    const advanced = await publishedPath(editor);
    await editor.client.from("learning_path_prerequisites").insert({
      learning_path_id: advanced.id,
      required_path_id: base.id,
      applies_to: "trainee",
    });
    const event = await createEvent(editor, advanced.id);
    const trainee = await createUser("member", { membership: "trainee" });
    const { error } = await designate(editor, event.id, trainee.id);
    expect(error).toBeNull();
  });

  it("recusa a mesma pessoa em dois eventos simultaneos da trilha", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const first = await createEvent(editor, path.id, -5, 30, "Turma A");
    const overlapping = await createEvent(editor, path.id, 20, 60, "Turma B");
    const later = await createEvent(editor, path.id, 31, 60, "Turma C");
    const person = await createUser("member");

    expect((await designate(editor, first.id, person.id)).error).toBeNull();
    const refused = await designate(editor, overlapping.id, person.id);
    expect(refused.error?.message).toContain("event_member_overlap");
    expect((await designate(editor, later.id, person.id)).error).toBeNull();

    // Outra trilha nao conta.
    const otherPath = await publishedPath(editor);
    const other = await createEvent(editor, otherPath.id);
    expect((await designate(editor, other.id, person.id)).error).toBeNull();
  });

  it("duas designacoes simultaneas em eventos sobrepostos: so uma entra", async () => {
    const editor = await createUser("reviewer");
    const manager = await createUser("manager");
    const path = await publishedPath(editor);
    const a = await createEvent(editor, path.id, -5, 30, "Turma A");
    const b = await createEvent(editor, path.id, 0, 40, "Turma B");
    const person = await createUser("member");

    const results = await Promise.all([
      designate(editor, a.id, person.id),
      designate(manager, b.id, person.id),
    ]);
    expect(results.filter((r) => r.error === null)).toHaveLength(1);
    expect(results.find((r) => r.error)?.error?.message).toContain(
      "event_member_overlap",
    );
  });

  it("mudar as datas para sobrepor outro evento da pessoa e recusado", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const first = await createEvent(editor, path.id, -5, 10, "Turma A");
    const second = await createEvent(editor, path.id, 20, 40, "Turma B");
    const person = await createUser("member");
    await designate(editor, first.id, person.id);
    await designate(editor, second.id, person.id);

    const { error } = await editor.client
      .from("path_events")
      .update({ starts_on: day(5) })
      .eq("id", second.id);
    expect(error?.message).toContain("event_member_overlap");
  });

  it("remocao guarda autor e data; a pessoa pode voltar", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);
    const person = await createUser("member");
    await designate(editor, event.id, person.id);

    const removed = await editor.client
      .from("path_event_members")
      .update({ removed_at: "2000-01-01T00:00:00Z" })
      .eq("event_id", event.id)
      .eq("user_id", person.id)
      .select()
      .single();
    expect(removed.error).toBeNull();
    expect(removed.data?.removed_by).toBe(editor.id);
    // A data vem do banco, nao do cliente.
    expect(new Date(removed.data!.removed_at!).getFullYear()).toBeGreaterThan(
      2000,
    );

    const back = await editor.client
      .from("path_event_members")
      .upsert({ event_id: event.id, user_id: person.id, removed_at: null })
      .select()
      .single();
    expect(back.error).toBeNull();
    expect(back.data?.removed_at).toBeNull();
    expect(back.data?.removed_by).toBeNull();
  });

  it("pessoa removida nao conta na sobreposicao", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const a = await createEvent(editor, path.id, -5, 30, "Turma A");
    const b = await createEvent(editor, path.id, 0, 40, "Turma B");
    const person = await createUser("member");
    await designate(editor, a.id, person.id);
    await editor.client
      .from("path_event_members")
      .update({ removed_at: new Date().toISOString() })
      .eq("event_id", a.id)
      .eq("user_id", person.id);
    expect((await designate(editor, b.id, person.id)).error).toBeNull();
  });

  it("lista de pessoas traz nome, e-mail, se pode e se ja esta em outro evento", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor, {
      allowed_memberships: ["efetivado"],
    });
    const a = await createEvent(editor, path.id, -5, 30, "Turma A");
    const b = await createEvent(editor, path.id, 0, 40, "Turma B");
    const busy = await createUser("member", { membership: "efetivado" });
    const trainee = await createUser("member", { membership: "trainee" });
    await designate(editor, a.id, busy.id);

    const { data, error } = await editor.client.rpc("list_event_people", {
      p_event_id: b.id,
    });
    expect(error).toBeNull();
    expect(data?.find((p) => p.user_id === busy.id)).toMatchObject({
      email: busy.email,
      eligible: true,
      designated: false,
      conflict_event: "Turma A",
    });
    expect(data?.find((p) => p.user_id === trainee.id)).toMatchObject({
      eligible: false,
      designated: false,
    });
  });
});

describe("eventos: apagar, encerrar e reabrir (D60)", () => {
  it("apaga antes do inicio; depois do inicio nao apaga", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const future = await createEvent(editor, path.id, 1, 10);
    const started = await createEvent(editor, path.id, 0, 10);

    const gone = await editor.client
      .from("path_events")
      .delete()
      .eq("id", future.id)
      .select("id");
    expect(gone.data).toHaveLength(1);

    const kept = await editor.client
      .from("path_events")
      .delete()
      .eq("id", started.id)
      .select("id");
    expect(kept.data).toHaveLength(0);
    expect(
      (await admin.from("path_events").select("id").eq("id", started.id)).data,
    ).toHaveLength(1);
  });

  it("evento iniciado nao tem o inicio adiado para o futuro", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const started = await createEvent(editor, path.id, -3, 10);
    const { error } = await editor.client
      .from("path_events")
      .update({ starts_on: day(2) })
      .eq("id", started.id);
    expect(error?.message).toContain("event_start_locked");

    const earlier = await editor.client
      .from("path_events")
      .update({ starts_on: day(-6), name: "Turma ajustada" })
      .eq("id", started.id);
    expect(earlier.error).toBeNull();
  });

  it("encerra com a data de hoje, nao a enviada, e reabre", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, -3, 10);
    const closed = await editor.client
      .from("path_events")
      .update({ closed_on: day(-1) })
      .eq("id", event.id)
      .select()
      .single();
    expect(closed.error).toBeNull();
    expect(closed.data?.closed_on).toBe(today());

    const reopened = await editor.client
      .from("path_events")
      .update({ closed_on: null })
      .eq("id", event.id)
      .select()
      .single();
    expect(reopened.data?.closed_on).toBeNull();
  });

  it("nao encerra evento que ainda nao comecou", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, 2, 10);
    const { error } = await editor.client
      .from("path_events")
      .update({ closed_on: today() })
      .eq("id", event.id);
    expect(error?.message).toContain("event_not_started");
  });

  it("encerrar libera o periodo; reabrir que sobreporia e recusado", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const a = await createEvent(editor, path.id, -10, 30, "Turma A");
    const person = await createUser("member");
    await designate(editor, a.id, person.id);
    await editor.client
      .from("path_events")
      .update({ closed_on: today() })
      .eq("id", a.id);

    const b = await createEvent(editor, path.id, 1, 40, "Turma B");
    expect((await designate(editor, b.id, person.id)).error).toBeNull();

    const { error } = await editor.client
      .from("path_events")
      .update({ closed_on: null })
      .eq("id", a.id);
    expect(error?.message).toContain("event_member_overlap");
  });
});

describe("eventos: prazos por bloco (D31, D50)", () => {
  async function blockOf(editor: TestUser, pathId: string) {
    const { data, error } = await editor.client
      .from("blocks")
      .insert({
        learning_path_id: pathId,
        title: "Bloco",
        competency_title: "Competência",
      })
      .select()
      .single();
    if (error || !data) {
      throw new Error(`bloco: ${error?.message}`);
    }
    return data;
  }

  it("aceita prazo dentro do evento e registra quem definiu", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, -5, 30);
    const block = await blockOf(editor, path.id);
    const { data, error } = await editor.client
      .from("path_event_blocks")
      .upsert({ event_id: event.id, block_id: block.id, due_on: day(10) })
      .select()
      .single();
    expect(error).toBeNull();
    expect(data?.updated_by).toBe(editor.id);

    const changed = await editor.client
      .from("path_event_blocks")
      .upsert({ event_id: event.id, block_id: block.id, due_on: day(20) })
      .select()
      .single();
    expect(changed.data?.due_on).toBe(day(20));
  });

  it("recusa prazo fora do periodo e bloco de outra trilha", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, -5, 30);
    const block = await blockOf(editor, path.id);
    for (const offset of [31, -6]) {
      const { error } = await editor.client.from("path_event_blocks").insert({
        event_id: event.id,
        block_id: block.id,
        due_on: day(offset),
      });
      expect(error?.message).toContain("block_due_outside_event");
    }

    const otherPath = await publishedPath(editor);
    const foreign = await blockOf(editor, otherPath.id);
    const { error } = await editor.client
      .from("path_event_blocks")
      .insert({ event_id: event.id, block_id: foreign.id, due_on: day(10) });
    expect(error?.message).toContain("block_not_in_event_path");
  });

  it("encurtar o evento para antes de um prazo de bloco e recusado", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, -5, 30);
    const block = await blockOf(editor, path.id);
    await editor.client
      .from("path_event_blocks")
      .insert({ event_id: event.id, block_id: block.id, due_on: day(25) });
    const { error } = await editor.client
      .from("path_events")
      .update({ ends_on: day(20) })
      .eq("id", event.id);
    expect(error?.message).toContain("block_due_outside_event");
  });

  it("membro nao define prazo", async () => {
    const editor = await createUser("reviewer");
    const member = await createUser("member");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id, -5, 30);
    const block = await blockOf(editor, path.id);
    const { error } = await member.client
      .from("path_event_blocks")
      .insert({ event_id: event.id, block_id: block.id, due_on: day(10) });
    expect(error).not.toBeNull();
  });
});

describe("eventos: acesso a trilha nao muda (D59)", () => {
  it("quem nao esta no evento continua acessando a trilha", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);
    const inside = await createUser("member", { membership: "efetivado" });
    const outside = await createUser("member", { membership: "efetivado" });
    await designate(editor, event.id, inside.id);

    for (const person of [inside, outside]) {
      const { data } = await person.client.rpc("can_access_path", {
        p_path_id: path.id,
      });
      expect(data).toBe(true);
    }
  });
});

describe("eventos vistos pelo membro (3e)", () => {
  it("cada pessoa ve so o proprio evento: o em andamento antes do proximo", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const current = await createEvent(editor, path.id, -5, 10, "Turma atual");
    const next = await createEvent(editor, path.id, 20, 40, "Turma seguinte");
    const person = await createUser("member");
    const other = await createUser("member");
    await designate(editor, current.id, person.id);
    await designate(editor, next.id, person.id);

    const { data, error } = await person.client.rpc("my_current_events");
    expect(error).toBeNull();
    expect(data?.filter((e) => e.learning_path_id === path.id)).toEqual([
      expect.objectContaining({ event_id: current.id, name: "Turma atual" }),
    ]);

    const otherView = await other.client.rpc("my_current_events");
    expect(
      otherView.data?.find((e) => e.learning_path_id === path.id),
    ).toBeUndefined();
    // Continua sem ler eventos e designados diretamente.
    expect(
      (await person.client.from("path_events").select("id")).data,
    ).toHaveLength(0);
    expect(
      (await person.client.from("path_event_members").select("user_id")).data,
    ).toHaveLength(0);
  });

  it("encerrado, concluido e removido nao aparecem; o proximo aparece com os prazos", async () => {
    const editor = await createUser("reviewer");
    const pathA = await publishedPath(editor);
    const pathB = await publishedPath(editor);
    const pathC = await publishedPath(editor);
    const person = await createUser("member");

    const closed = await createEvent(editor, pathA.id, -5, 10, "Encerrada");
    await designate(editor, closed.id, person.id);
    await editor.client
      .from("path_events")
      .update({ closed_on: today() })
      .eq("id", closed.id);

    const ended = await createEvent(editor, pathB.id, -20, -1, "Concluida");
    await designate(editor, ended.id, person.id);

    const removed = await createEvent(editor, pathC.id, -5, 10, "Removida");
    await designate(editor, removed.id, person.id);
    await editor.client
      .from("path_event_members")
      .update({ removed_at: new Date().toISOString() })
      .eq("event_id", removed.id)
      .eq("user_id", person.id);

    const upcoming = await createEvent(editor, pathA.id, 5, 30, "Proxima");
    await designate(editor, upcoming.id, person.id);
    const { data: block } = await editor.client
      .from("blocks")
      .insert({
        learning_path_id: pathA.id,
        title: "Bloco",
        competency_title: "Competência",
      })
      .select()
      .single();
    await editor.client
      .from("path_event_blocks")
      .insert({ event_id: upcoming.id, block_id: block!.id, due_on: day(15) });

    const { data } = await person.client.rpc("my_current_events");
    const mine = (data ?? []).filter((e) =>
      [pathA.id, pathB.id, pathC.id].includes(e.learning_path_id),
    );
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      event_id: upcoming.id,
      starts_on: day(5),
      ends_on: day(30),
      block_dues: { [block!.id]: day(15) },
    });
  });

  it("conta desativada nao ve eventos", async () => {
    const editor = await createUser("reviewer");
    const path = await publishedPath(editor);
    const event = await createEvent(editor, path.id);
    const person = await createUser("member");
    await designate(editor, event.id, person.id);
    await admin
      .from("profiles")
      .update({ disabled_at: new Date().toISOString() })
      .eq("id", person.id);
    const { data } = await person.client.rpc("my_current_events");
    expect(data ?? []).toHaveLength(0);
  });
});

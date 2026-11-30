import { describe, expect, it } from "vitest";

import { draftTypeLabel, summarizeDrafts, type Draft } from "./drafts";
import { contentErrorMessage, fieldErrorMessage } from "./errors";
import { computeMove, nextSortOrder, sortSequence } from "./reorder";
import {
  blockSchema,
  deliverySchema,
  firstIssueField,
  pathSchema,
  slugify,
  videoSchema,
} from "./schemas";

describe("slugify", () => {
  it("remove acentos, espaços e símbolos", () => {
    expect(slugify("  Git & GitHub: Introdução  ")).toBe(
      "git-github-introducao",
    );
  });

  it("limita a 80 caracteres sem terminar em hífen", () => {
    const slug = slugify(`${"a".repeat(79)} b`);
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("pathSchema", () => {
  const base = {
    title: "Desenvolvimento Web",
    slug: "",
    description: "",
    allowed_memberships: ["trainee"],
  };

  it("gera o slug a partir do título quando vazio", () => {
    expect(pathSchema.parse(base).slug).toBe("desenvolvimento-web");
  });

  it("rejeita slug fora do formato", () => {
    const result = pathSchema.safeParse({ ...base, slug: "Com Espaço" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(firstIssueField(result.error)).toBe("slug");
    }
  });

  it("exige ao menos um vínculo e remove repetidos", () => {
    expect(
      pathSchema.safeParse({ ...base, allowed_memberships: [] }).success,
    ).toBe(false);
    expect(
      pathSchema.parse({ ...base, allowed_memberships: ["trainee", "trainee"] })
        .allowed_memberships,
    ).toEqual(["trainee"]);
  });

  it("rejeita vínculo desconhecido", () => {
    expect(
      pathSchema.safeParse({ ...base, allowed_memberships: ["admin"] }).success,
    ).toBe(false);
  });
});

describe("blockSchema", () => {
  it("exige a competência com 2 a 60 caracteres", () => {
    const base = { title: "Git", description: "", competency_description: "" };
    expect(
      blockSchema.safeParse({ ...base, competency_title: " " }).success,
    ).toBe(false);
    expect(
      blockSchema.safeParse({ ...base, competency_title: "x".repeat(61) })
        .success,
    ).toBe(false);
    expect(
      blockSchema.parse({ ...base, competency_title: "  Fundamentos de Git " })
        .competency_title,
    ).toBe("Fundamentos de Git");
  });
});

describe("itens", () => {
  it("vídeo exige link http(s)", () => {
    const base = { title: "Aula 1", instructions: "" };
    expect(videoSchema.safeParse({ ...base, url: "" }).success).toBe(false);
    expect(
      videoSchema.safeParse({ ...base, url: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(
      videoSchema.safeParse({ ...base, url: "https://youtu.be/abc" }).success,
    ).toBe(true);
  });

  it("entrega exige critério e aceita link vazio", () => {
    const base = { title: "Questão", instructions: "Explique", url: "" };
    expect(
      deliverySchema.safeParse({ ...base, approval_criteria: "" }).success,
    ).toBe(false);
    const parsed = deliverySchema.parse({
      ...base,
      approval_criteria: "Clareza",
    });
    expect(parsed.url).toBeNull();
  });

  it("entrega rejeita link inválido", () => {
    expect(
      deliverySchema.safeParse({
        title: "Questão",
        instructions: "",
        url: "ftp://x",
        approval_criteria: "Clareza",
      }).success,
    ).toBe(false);
  });
});

describe("contentErrorMessage", () => {
  it("traduz restrições únicas e gatilhos", () => {
    expect(
      contentErrorMessage({
        code: "23505",
        message:
          'duplicate key value violates unique constraint "learning_paths_slug_key"',
      }),
    ).toMatch(/endereço/);
    expect(contentErrorMessage({ message: "prerequisite_cycle" })).toMatch(
      /ciclo/,
    );
    expect(
      contentErrorMessage({ message: 'violates "items_one_block_final"' }),
    ).toMatch(/entrega final/);
  });

  it("traduz CHECK do banco para a mensagem do campo", () => {
    expect(
      contentErrorMessage({
        code: "23514",
        message: 'violates check constraint "blocks_competency_title_length"',
      }),
    ).toMatch(/competência/);
  });

  it("trata RLS como falta de permissão e o resto como genérico", () => {
    expect(
      contentErrorMessage({
        code: "42501",
        message: "new row violates row-level security",
      }),
    ).toMatch(/permissão/);
    expect(contentErrorMessage({ message: "algo inesperado" })).toBe(
      "Não foi possível concluir a ação.",
    );
  });

  it("campo desconhecido vira dados inválidos", () => {
    expect(fieldErrorMessage("url")).toMatch(/http/);
    expect(fieldErrorMessage(undefined)).toBe("Dados inválidos.");
  });
});

describe("ordenação", () => {
  const entries = [
    { id: "c", kind: "item", sort_order: 30, created_at: "2026-01-03" },
    { id: "a", kind: "module", sort_order: 10, created_at: "2026-01-01" },
    { id: "b", kind: "item", sort_order: 20, created_at: "2026-01-02" },
  ];

  it("ordena por posição e, no empate, por criação", () => {
    const tie = [
      { id: "y", kind: "m", sort_order: 10, created_at: "2026-01-02" },
      { id: "x", kind: "m", sort_order: 10, created_at: "2026-01-01" },
    ];
    expect(sortSequence(tie).map((e) => e.id)).toEqual(["x", "y"]);
  });

  it("move entre tipos diferentes na mesma sequência", () => {
    expect(computeMove(entries, "b", "up")).toEqual([
      { id: "b", kind: "item", sort_order: 10 },
      { id: "a", kind: "module", sort_order: 20 },
    ]);
  });

  it("não move além das pontas nem id desconhecido", () => {
    expect(computeMove(entries, "a", "up")).toEqual([]);
    expect(computeMove(entries, "c", "down")).toEqual([]);
    expect(computeMove(entries, "z", "up")).toEqual([]);
  });

  it("renumera posições repetidas ao mover", () => {
    const tied = [
      { id: "a", kind: "m", sort_order: 0, created_at: "2026-01-01" },
      { id: "b", kind: "m", sort_order: 0, created_at: "2026-01-02" },
      { id: "c", kind: "m", sort_order: 0, created_at: "2026-01-03" },
    ];
    expect(computeMove(tied, "c", "up")).toEqual([
      { id: "a", kind: "m", sort_order: 10 },
      { id: "c", kind: "m", sort_order: 20 },
      { id: "b", kind: "m", sort_order: 30 },
    ]);
  });

  it("próxima posição fica depois da maior", () => {
    expect(nextSortOrder([])).toBe(10);
    expect(nextSortOrder(entries)).toBe(40);
  });
});

describe("rascunhos de um nivel (D63)", () => {
  const draft = (
    kind: string,
    item_type: Draft["item_type"] = null,
  ): Draft => ({
    kind,
    id: crypto.randomUUID(),
    title: "x",
    item_type,
  });

  it("resume por tipo, com singular e plural", () => {
    expect(summarizeDrafts([])).toBe("");
    expect(summarizeDrafts([draft("item", "video")])).toBe("1 vídeo");
    expect(
      summarizeDrafts([
        draft("block"),
        draft("module"),
        draft("module"),
        draft("item", "video"),
        draft("item", "open_question"),
        draft("item", "path_final"),
      ]),
    ).toBe("1 bloco, 2 módulos, 1 vídeo e 2 entregas");
  });

  it("rotula cada linha da confirmação", () => {
    expect(draftTypeLabel(draft("module"))).toBe("Módulo");
    expect(draftTypeLabel(draft("item", "link_submission"))).toBe(
      "Entrega por link",
    );
  });
});

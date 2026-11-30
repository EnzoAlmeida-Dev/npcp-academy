import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const APP_DIR = join(process.cwd(), "src", "app", "(app)");

function hasPage(dir: string): boolean {
  return readdirSync(dir, { withFileTypes: true }).some((entry) =>
    entry.isDirectory()
      ? hasPage(join(dir, entry.name))
      : entry.name === "page.tsx",
  );
}

/** Pastas que agrupam mais de uma rota: a troca entre elas fica abaixo delas. */
function sectionsWithSubRoutes(): string[] {
  return readdirSync(APP_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) =>
      readdirSync(join(APP_DIR, entry.name), { withFileTypes: true }).some(
        (child) =>
          child.isDirectory() &&
          hasPage(join(APP_DIR, entry.name, child.name)),
      ),
    )
    .map((entry) => entry.name);
}

describe("esqueleto de carregamento", () => {
  it("existe na area autenticada", () => {
    expect(existsSync(join(APP_DIR, "loading.tsx"))).toBe(true);
  });

  it("toda secao com sub-rotas tem o proprio loading.tsx", () => {
    const sections = sectionsWithSubRoutes();
    expect(sections).toEqual(expect.arrayContaining(["admin", "content"]));
    const missing = sections.filter(
      (name) => !existsSync(join(APP_DIR, name, "loading.tsx")),
    );
    expect(missing).toEqual([]);
  });
});

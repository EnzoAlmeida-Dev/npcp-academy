import { ITEM_TYPE_LABELS, type ItemType } from "./labels";

/** Rascunho dentro de um nivel, que sera publicado junto com ele (D63). */
export type Draft = {
  kind: string;
  id: string;
  title: string;
  item_type: ItemType | null;
};

export function draftTypeLabel(draft: Draft): string {
  if (draft.kind === "block") {
    return "Bloco";
  }
  if (draft.kind === "module") {
    return "Módulo";
  }
  return draft.item_type ? ITEM_TYPE_LABELS[draft.item_type] : "Item";
}

/** "1 bloco, 2 módulos, 4 vídeos e 1 entrega". */
export function summarizeDrafts(drafts: readonly Draft[]): string {
  const count = (test: (draft: Draft) => boolean) => drafts.filter(test).length;
  const groups: [number, string, string][] = [
    [count((d) => d.kind === "block"), "bloco", "blocos"],
    [count((d) => d.kind === "module"), "módulo", "módulos"],
    [count((d) => d.item_type === "video"), "vídeo", "vídeos"],
    [
      count((d) => d.kind === "item" && d.item_type !== "video"),
      "entrega",
      "entregas",
    ],
  ];
  const parts = groups
    .filter(([n]) => n > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  if (parts.length < 2) {
    return parts[0] ?? "";
  }
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

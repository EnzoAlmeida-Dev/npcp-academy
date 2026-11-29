import type { BadgeTone } from "@/components/ui/badge";
import type { Database } from "@/types/database";

export type ContentStatus = Database["public"]["Enums"]["content_status"];
export type ItemType = Database["public"]["Enums"]["item_type"];

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: "Rascunho",
  published: "Publicado",
  archived: "Arquivado",
};

export const STATUS_TONES: Record<ContentStatus, BadgeTone> = {
  draft: "warning",
  published: "success",
  archived: "neutral",
};

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  video: "Vídeo",
  open_question: "Questão aberta",
  link_submission: "Entrega por link",
  block_final: "Entrega final do bloco",
  path_final: "Entrega geral da trilha",
};

/** Entregas que ficam direto no bloco, na sequência com os módulos (D55). */
export const BLOCK_DELIVERY_TYPES = [
  "open_question",
  "link_submission",
  "block_final",
] as const satisfies readonly ItemType[];

export type BlockDeliveryType = (typeof BLOCK_DELIVERY_TYPES)[number];

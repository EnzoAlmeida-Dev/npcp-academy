import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import type { Draft } from "./drafts";
import { sortSequence } from "./reorder";

type Tables = Database["public"]["Tables"];
export type PathRow = Tables["learning_paths"]["Row"];
export type BlockRow = Tables["blocks"]["Row"];
export type ModuleRow = Tables["modules"]["Row"];
export type ItemRow = Tables["items"]["Row"];
export type PrerequisiteRow = Tables["learning_path_prerequisites"]["Row"];

/** Elemento da sequência do bloco: módulo de vídeos ou entrega (D55). */
export type BlockEntry =
  | ({ kind: "module" } & ModuleRow & { video_count: number })
  | ({ kind: "item" } & ItemRow);

/*
 * Consultas da área de conteúdo. Usam o cliente da sessão: o RLS mostra tudo
 * a responsáveis técnicos e gerência, e as páginas exigem esse papel antes.
 */

export async function listPathsForEditor(): Promise<
  (PathRow & { block_count: number })[]
> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("learning_paths")
    .select("*, blocks(count)")
    .order("sort_order")
    .order("created_at");

  return sortSequence(
    (data ?? []).map(({ blocks, ...path }) => ({
      ...path,
      block_count: blocks[0]?.count ?? 0,
    })),
  );
}

export async function getPathForEditor(pathId: string) {
  const supabase = await createClient();
  const [path, blocks, prerequisites, finals] = await Promise.all([
    supabase.from("learning_paths").select("*").eq("id", pathId).maybeSingle(),
    supabase.from("blocks").select("*").eq("learning_path_id", pathId),
    supabase
      .from("learning_path_prerequisites")
      .select("*")
      .eq("learning_path_id", pathId),
    supabase
      .from("items")
      .select("*")
      .eq("learning_path_id", pathId)
      .eq("item_type", "path_final")
      .order("created_at"),
  ]);

  if (!path.data) {
    return null;
  }
  return {
    path: path.data,
    blocks: sortSequence(blocks.data ?? []),
    prerequisites: prerequisites.data ?? [],
    finals: finals.data ?? [],
  };
}

export async function getBlockForEditor(blockId: string) {
  const supabase = await createClient();
  const { data: block } = await supabase
    .from("blocks")
    .select("*")
    .eq("id", blockId)
    .maybeSingle();
  if (!block) {
    return null;
  }

  const [path, modules, deliveries, videos] = await Promise.all([
    supabase
      .from("learning_paths")
      .select("id, title, status")
      .eq("id", block.learning_path_id)
      .single(),
    supabase.from("modules").select("*").eq("block_id", blockId),
    supabase
      .from("items")
      .select("*")
      .eq("block_id", blockId)
      .is("module_id", null),
    supabase
      .from("items")
      .select("module_id")
      .eq("block_id", blockId)
      .not("module_id", "is", null),
  ]);

  const videoCount = new Map<string, number>();
  for (const video of videos.data ?? []) {
    if (video.module_id) {
      videoCount.set(
        video.module_id,
        (videoCount.get(video.module_id) ?? 0) + 1,
      );
    }
  }

  const sequence: BlockEntry[] = sortSequence([
    ...(modules.data ?? []).map((m) => ({
      kind: "module" as const,
      ...m,
      video_count: videoCount.get(m.id) ?? 0,
    })),
    ...(deliveries.data ?? []).map((i) => ({ kind: "item" as const, ...i })),
  ]);

  return { block, path: path.data, sequence };
}

export async function getModuleForEditor(moduleId: string) {
  const supabase = await createClient();
  const { data: mod } = await supabase
    .from("modules")
    .select("*")
    .eq("id", moduleId)
    .maybeSingle();
  if (!mod) {
    return null;
  }

  const [block, videos] = await Promise.all([
    supabase
      .from("blocks")
      .select("id, title, status, learning_path_id, learning_paths(id, title)")
      .eq("id", mod.block_id)
      .single(),
    supabase.from("items").select("*").eq("module_id", moduleId),
  ]);

  return {
    module: mod,
    block: block.data,
    videos: sortSequence(videos.data ?? []),
  };
}

export async function getItemForEditor(itemId: string) {
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("*")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) {
    return null;
  }

  const [block, mod, path] = await Promise.all([
    item.block_id
      ? supabase
          .from("blocks")
          .select("id, title, learning_path_id, learning_paths(id, title)")
          .eq("id", item.block_id)
          .single()
      : null,
    item.module_id
      ? supabase
          .from("modules")
          .select("id, title")
          .eq("id", item.module_id)
          .single()
      : null,
    item.learning_path_id
      ? supabase
          .from("learning_paths")
          .select("id, title")
          .eq("id", item.learning_path_id)
          .single()
      : null,
  ]);

  return {
    item,
    block: block?.data ?? null,
    module: mod?.data ?? null,
    path: path?.data ?? null,
  };
}

/** Rascunhos que seriam publicados junto com o nivel informado (D63). */
export async function listDraftsUnder(
  kind: "path" | "block" | "module",
  id: string,
): Promise<Draft[]> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("content_drafts_under", {
    p_kind: kind,
    p_id: id,
  });
  return data ?? [];
}

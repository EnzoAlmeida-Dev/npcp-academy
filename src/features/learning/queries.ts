import "server-only";

import { sortSequence } from "@/features/content/reorder";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

import { parseBlockDues, type MemberEvent } from "./deadlines";

/*
 * Visao do membro (3e). O RLS ja esconde rascunhos de membros, mas libera tudo
 * a quem edita; por isso cada consulta filtra "publicado" explicitamente, e a
 * area de trilhas mostra a mesma coisa para todos os papeis (D62).
 */

type Tables = Database["public"]["Tables"];
type ItemRow = Tables["items"]["Row"];
type CatalogRow =
  Database["public"]["Functions"]["list_catalog"]["Returns"][number];

export type SequenceEntry =
  | {
      kind: "module";
      id: string;
      title: string;
      description: string;
      sort_order: number;
      created_at: string;
      videos: ItemRow[];
    }
  | ({ kind: "item" } & ItemRow);

async function myEvents(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<Map<string, MemberEvent>> {
  const { data } = await supabase.rpc("my_current_events");
  return new Map(
    (data ?? []).map((e) => [
      e.learning_path_id,
      {
        event_id: e.event_id,
        name: e.name,
        starts_on: e.starts_on,
        ends_on: e.ends_on,
        dues: parseBlockDues(e.block_dues),
      },
    ]),
  );
}

/** Trilhas publicadas do vinculo da pessoa, com bloqueio e o evento dela. */
export async function getCatalog(): Promise<
  (CatalogRow & { event: MemberEvent | null })[]
> {
  const supabase = await createClient();
  const [catalog, events] = await Promise.all([
    supabase.rpc("list_catalog"),
    myEvents(supabase),
  ]);
  return (catalog.data ?? []).map((path) => ({
    ...path,
    event: events.get(path.id) ?? null,
  }));
}

/** Trilha do catalogo; nulo se nao for publicada ou aberta ao vinculo. */
async function catalogEntry(
  supabase: Awaited<ReturnType<typeof createClient>>,
  pathId: string,
) {
  const { data } = await supabase.rpc("list_catalog");
  return data?.find((p) => p.id === pathId) ?? null;
}

export async function getPathForMember(pathId: string) {
  const supabase = await createClient();
  const [entry, events] = await Promise.all([
    catalogEntry(supabase, pathId),
    myEvents(supabase),
  ]);
  if (!entry) {
    return null;
  }
  const event = events.get(pathId) ?? null;
  if (!entry.accessible) {
    return { entry, event, blocks: [], final: null };
  }

  const [blocks, finals] = await Promise.all([
    supabase
      .from("blocks")
      .select(
        "id, title, description, competency_title, competency_description, sort_order, created_at",
      )
      .eq("learning_path_id", pathId)
      .eq("status", "published"),
    supabase
      .from("items")
      .select("*")
      .eq("learning_path_id", pathId)
      .eq("item_type", "path_final")
      .eq("status", "published")
      .limit(1),
  ]);
  return {
    entry,
    event,
    blocks: sortSequence(blocks.data ?? []),
    final: finals.data?.[0] ?? null,
  };
}

export async function getBlockForMember(pathId: string, blockId: string) {
  const supabase = await createClient();
  const [entry, events, block] = await Promise.all([
    catalogEntry(supabase, pathId),
    myEvents(supabase),
    supabase
      .from("blocks")
      .select("*")
      .eq("id", blockId)
      .eq("learning_path_id", pathId)
      .eq("status", "published")
      .maybeSingle(),
  ]);
  if (!entry?.accessible || !block.data) {
    return null;
  }

  const [modules, items] = await Promise.all([
    supabase
      .from("modules")
      .select("id, title, description, sort_order, created_at")
      .eq("block_id", blockId)
      .eq("status", "published"),
    supabase
      .from("items")
      .select("*")
      .eq("block_id", blockId)
      .eq("status", "published"),
  ]);

  const all = items.data ?? [];
  const sequence: SequenceEntry[] = sortSequence([
    ...(modules.data ?? []).map((m) => ({
      kind: "module" as const,
      ...m,
      videos: sortSequence(all.filter((i) => i.module_id === m.id)),
    })),
    ...all
      .filter((i) => i.module_id === null)
      .map((i) => ({ kind: "item" as const, ...i })),
  ]);

  return {
    entry,
    event: events.get(pathId) ?? null,
    block: block.data,
    sequence,
  };
}

export async function getItemForMember(pathId: string, itemId: string) {
  const supabase = await createClient();
  const [entry, events, item] = await Promise.all([
    catalogEntry(supabase, pathId),
    myEvents(supabase),
    supabase
      .from("items")
      .select("*")
      .eq("id", itemId)
      .eq("status", "published")
      .maybeSingle(),
  ]);
  if (!entry?.accessible || !item.data) {
    return null;
  }
  const current = item.data;

  if (current.learning_path_id) {
    return current.learning_path_id === pathId
      ? {
          entry,
          event: events.get(pathId) ?? null,
          item: current,
          block: null,
          module: null,
        }
      : null;
  }

  const [block, mod] = await Promise.all([
    supabase
      .from("blocks")
      .select("id, title")
      .eq("id", current.block_id ?? "")
      .eq("learning_path_id", pathId)
      .eq("status", "published")
      .maybeSingle(),
    current.module_id
      ? supabase
          .from("modules")
          .select("id, title")
          .eq("id", current.module_id)
          .eq("status", "published")
          .maybeSingle()
      : null,
  ]);
  if (!block.data || (current.module_id && !mod?.data)) {
    return null;
  }
  return {
    entry,
    event: events.get(pathId) ?? null,
    item: current,
    block: block.data,
    module: mod?.data ?? null,
  };
}

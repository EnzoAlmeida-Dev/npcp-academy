import "server-only";

import { sortSequence } from "@/features/content/reorder";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type EventRow = Database["public"]["Tables"]["path_events"]["Row"];
export type EventPerson =
  Database["public"]["Functions"]["list_event_people"]["Returns"][number];

/** Eventos da trilha, do mais recente para o mais antigo, com quantos designados. */
export async function listEventsForPath(
  pathId: string,
): Promise<(EventRow & { member_count: number })[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("path_events")
    .select("*, path_event_members(removed_at)")
    .eq("learning_path_id", pathId)
    .order("starts_on", { ascending: false });

  return (data ?? []).map(({ path_event_members: members, ...event }) => ({
    ...event,
    member_count: members.filter((m) => m.removed_at === null).length,
  }));
}

export async function getEventForEditor(eventId: string) {
  const supabase = await createClient();
  const { data: event } = await supabase
    .from("path_events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();
  if (!event) {
    return null;
  }

  const [path, blocks, dues, people] = await Promise.all([
    supabase
      .from("learning_paths")
      .select("id, title, status")
      .eq("id", event.learning_path_id)
      .single(),
    supabase
      .from("blocks")
      .select("id, title, status, sort_order, created_at")
      .eq("learning_path_id", event.learning_path_id),
    supabase
      .from("path_event_blocks")
      .select("block_id, due_on")
      .eq("event_id", eventId),
    supabase.rpc("list_event_people", { p_event_id: eventId }),
  ]);

  return {
    event,
    path: path.data,
    blocks: sortSequence(blocks.data ?? []),
    dues: new Map((dues.data ?? []).map((d) => [d.block_id, d.due_on])),
    people: people.data ?? [],
  };
}

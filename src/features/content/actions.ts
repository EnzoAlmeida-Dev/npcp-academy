"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/lib/auth/authorize";
import { createClient } from "@/lib/supabase/server";

import { contentErrorMessage, fieldErrorMessage } from "./errors";
import type { ContentFormState } from "./form-state";
import { BLOCK_DELIVERY_TYPES } from "./labels";
import { computeMove, nextSortOrder, type OrderEntry } from "./reorder";
import {
  blockDeliveryTypeSchema,
  blockSchema,
  deliverySchema,
  firstIssueField,
  formText,
  moduleSchema,
  pathSchema,
  prerequisiteSchema,
  videoSchema,
} from "./schemas";

/*
 * Server actions da área de conteúdo (Fase 3c). Toda escrita usa o cliente
 * da sessão: o RLS e os gatilhos da migração de conteúdo fazem a autorização
 * final, registram autoria e bloqueiam transições inválidas. A verificação de
 * papel aqui só evita chamadas inúteis e dá uma mensagem clara.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>;

const kindSchema = z.enum(["path", "block", "module", "item"]);
type Kind = z.infer<typeof kindSchema>;

const TABLES = {
  path: "learning_paths",
  block: "blocks",
  module: "modules",
  item: "items",
} as const;

const uuid = z.uuid();

function denied(): ContentFormState {
  return { error: contentErrorMessage("not_authorized") };
}

function refresh() {
  revalidatePath("/content", "layout");
}

function invalid(
  error: z.ZodError,
  values: ContentFormState["values"],
): ContentFormState {
  return { error: fieldErrorMessage(firstIssueField(error)), values };
}

// ---------------------------------------------------------------------------
// Trilhas
// ---------------------------------------------------------------------------

const PATH_FIELDS = ["title", "slug", "description"] as const;

function readPath(formData: FormData) {
  const values = {
    ...formText(formData, PATH_FIELDS),
    allowed_memberships: formData
      .getAll("allowed_memberships")
      .filter((v): v is string => typeof v === "string"),
  };
  return { values, parsed: pathSchema.safeParse(values) };
}

export async function createPathAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const { values, parsed } = readPath(formData);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("learning_paths")
    .select("sort_order");
  const { data, error } = await supabase
    .from("learning_paths")
    .insert({ ...parsed.data, sort_order: nextSortOrder(existing ?? []) })
    .select("id")
    .single();

  if (error || !data) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  redirect(`/content/paths/${data.id}`);
}

export async function updatePathAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const id = uuid.safeParse(formData.get("id"));
  const { values, parsed } = readPath(formData);
  if (!id.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_paths")
    .update(parsed.data)
    .eq("id", id.data)
    .select("id");

  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found"), values };
  }
  refresh();
  return { success: true };
}

export async function addPrerequisiteAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = prerequisiteSchema.safeParse({
    learning_path_id: formData.get("learning_path_id"),
    required_path_id: formData.get("required_path_id"),
    applies_to: formData.get("applies_to"),
  });
  if (!parsed.success) {
    return { error: contentErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("learning_path_prerequisites")
    .insert(parsed.data);
  if (error) {
    return { error: contentErrorMessage(error) };
  }
  refresh();
  return { success: true };
}

export async function removePrerequisiteAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = prerequisiteSchema.safeParse({
    learning_path_id: formData.get("learning_path_id"),
    required_path_id: formData.get("required_path_id"),
    applies_to: formData.get("applies_to"),
  });
  if (!parsed.success) {
    return { error: contentErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("learning_path_prerequisites")
    .delete()
    .eq("learning_path_id", parsed.data.learning_path_id)
    .eq("required_path_id", parsed.data.required_path_id)
    .eq("applies_to", parsed.data.applies_to)
    .select("learning_path_id");
  if (error) {
    return { error: contentErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found") };
  }
  refresh();
  return { success: true };
}

// ---------------------------------------------------------------------------
// Blocos
// ---------------------------------------------------------------------------

const BLOCK_FIELDS = [
  "title",
  "description",
  "competency_title",
  "competency_description",
] as const;

export async function createBlockAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, BLOCK_FIELDS);
  const pathId = uuid.safeParse(formData.get("learning_path_id"));
  if (!pathId.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = blockSchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data: siblings } = await supabase
    .from("blocks")
    .select("sort_order")
    .eq("learning_path_id", pathId.data);
  const { data, error } = await supabase
    .from("blocks")
    .insert({
      ...parsed.data,
      learning_path_id: pathId.data,
      sort_order: nextSortOrder(siblings ?? []),
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  redirect(`/content/blocks/${data.id}`);
}

export async function updateBlockAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, BLOCK_FIELDS);
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = blockSchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("blocks")
    .update(parsed.data)
    .eq("id", id.data)
    .select("id");
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found"), values };
  }
  refresh();
  return { success: true };
}

// ---------------------------------------------------------------------------
// Módulos de vídeos
// ---------------------------------------------------------------------------

const MODULE_FIELDS = ["title", "description"] as const;

/** Módulos e entregas do bloco dividem a mesma sequência (D55). */
async function blockSequence(
  supabase: Supabase,
  blockId: string,
): Promise<OrderEntry<"module" | "item">[]> {
  const [modules, deliveries] = await Promise.all([
    supabase
      .from("modules")
      .select("id, sort_order, created_at")
      .eq("block_id", blockId),
    supabase
      .from("items")
      .select("id, sort_order, created_at")
      .eq("block_id", blockId)
      .is("module_id", null),
  ]);
  return [
    ...(modules.data ?? []).map((m) => ({ ...m, kind: "module" as const })),
    ...(deliveries.data ?? []).map((i) => ({ ...i, kind: "item" as const })),
  ];
}

export async function createModuleAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, MODULE_FIELDS);
  const blockId = uuid.safeParse(formData.get("block_id"));
  if (!blockId.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = moduleSchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const sequence = await blockSequence(supabase, blockId.data);
  const { data, error } = await supabase
    .from("modules")
    .insert({
      ...parsed.data,
      block_id: blockId.data,
      sort_order: nextSortOrder(sequence),
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  redirect(`/content/modules/${data.id}`);
}

export async function updateModuleAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, MODULE_FIELDS);
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = moduleSchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("modules")
    .update(parsed.data)
    .eq("id", id.data)
    .select("id");
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found"), values };
  }
  refresh();
  return { success: true };
}

// ---------------------------------------------------------------------------
// Itens: vídeos, entregas do bloco e entrega geral da trilha
// ---------------------------------------------------------------------------

const VIDEO_FIELDS = ["title", "instructions", "url"] as const;
const DELIVERY_FIELDS = [
  "title",
  "instructions",
  "url",
  "approval_criteria",
] as const;

export async function createVideoAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, VIDEO_FIELDS);
  const moduleId = uuid.safeParse(formData.get("module_id"));
  if (!moduleId.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = videoSchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { data: mod } = await supabase
    .from("modules")
    .select("block_id")
    .eq("id", moduleId.data)
    .maybeSingle();
  if (!mod) {
    return { error: contentErrorMessage("not_found"), values };
  }
  const { data: siblings } = await supabase
    .from("items")
    .select("sort_order")
    .eq("module_id", moduleId.data);

  const { error } = await supabase.from("items").insert({
    ...parsed.data,
    item_type: "video",
    block_id: mod.block_id,
    module_id: moduleId.data,
    sort_order: nextSortOrder(siblings ?? []),
  });
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  return { success: true };
}

export async function createDeliveryAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = {
    ...formText(formData, DELIVERY_FIELDS),
    ...formText(formData, ["item_type"]),
  };
  const blockId = uuid.safeParse(formData.get("block_id"));
  const itemType = blockDeliveryTypeSchema.safeParse(values.item_type);
  if (!blockId.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  if (!itemType.success) {
    return { error: fieldErrorMessage("item_type"), values };
  }
  const parsed = deliverySchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const sequence = await blockSequence(supabase, blockId.data);
  const { error } = await supabase.from("items").insert({
    ...parsed.data,
    item_type: itemType.data,
    block_id: blockId.data,
    sort_order: nextSortOrder(sequence),
  });
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  return { success: true };
}

export async function createPathFinalAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, DELIVERY_FIELDS);
  const pathId = uuid.safeParse(formData.get("learning_path_id"));
  if (!pathId.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }
  const parsed = deliverySchema.safeParse(values);
  if (!parsed.success) {
    return invalid(parsed.error, values);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("items").insert({
    ...parsed.data,
    item_type: "path_final",
    learning_path_id: pathId.data,
  });
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  refresh();
  return { success: true };
}

export async function updateItemAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = {
    ...formText(formData, DELIVERY_FIELDS),
    ...formText(formData, ["item_type"]),
  };
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) {
    return { error: contentErrorMessage("invalid_input"), values };
  }

  const supabase = await createClient();
  const { data: item } = await supabase
    .from("items")
    .select("item_type, published_at")
    .eq("id", id.data)
    .maybeSingle();
  if (!item) {
    return { error: contentErrorMessage("not_found"), values };
  }

  let changes;
  if (item.item_type === "video") {
    const parsed = videoSchema.safeParse(values);
    if (!parsed.success) {
      return invalid(parsed.error, values);
    }
    changes = parsed.data;
  } else {
    const parsed = deliverySchema.safeParse(values);
    if (!parsed.success) {
      return invalid(parsed.error, values);
    }
    changes = parsed.data;
  }

  // Entrega do bloco nunca publicada pode trocar de tipo; o banco recusa
  // a troca depois da publicação (item_type_locked).
  const isBlockDelivery = (BLOCK_DELIVERY_TYPES as readonly string[]).includes(
    item.item_type,
  );
  const nextType = blockDeliveryTypeSchema.safeParse(values.item_type);
  const typeChange =
    isBlockDelivery && nextType.success && nextType.data !== item.item_type
      ? { item_type: nextType.data }
      : {};

  const { data, error } = await supabase
    .from("items")
    .update({ ...changes, ...typeChange })
    .eq("id", id.data)
    .select("id");
  if (error) {
    return { error: contentErrorMessage(error), values };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found"), values };
  }
  refresh();
  return { success: true };
}

// ---------------------------------------------------------------------------
// Status, exclusão de rascunho e ordem (todos os níveis)
// ---------------------------------------------------------------------------

const statusSchema = z.object({
  kind: kindSchema,
  id: uuid,
  status: z.enum(["published", "archived"]),
});

/**
 * Publicar, arquivar e republicar. Publicado nunca volta a rascunho (D54).
 * Publicar um nivel publica junto os rascunhos de dentro, numa transacao no
 * banco (D63); o mesmo caminho atende "Publicar tudo".
 */
export async function setContentStatusAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = statusSchema.safeParse({
    kind: formData.get("kind"),
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { error: contentErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  if (parsed.data.status === "published") {
    const { error } = await supabase.rpc("publish_content", {
      p_kind: parsed.data.kind,
      p_id: parsed.data.id,
    });
    if (error) {
      return { error: contentErrorMessage(error) };
    }
    refresh();
    return { success: true };
  }

  const { data, error } = await supabase
    .from(TABLES[parsed.data.kind])
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) {
    return { error: contentErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("not_found") };
  }
  refresh();
  return { success: true };
}

const refSchema = z.object({ kind: kindSchema, id: uuid });

/** Página para onde voltar depois de apagar: o nível de cima. */
async function parentHref(
  supabase: Supabase,
  kind: Kind,
  id: string,
): Promise<{ status: string; href: string } | null> {
  switch (kind) {
    case "path": {
      const { data } = await supabase
        .from("learning_paths")
        .select("status")
        .eq("id", id)
        .maybeSingle();
      return data && { status: data.status, href: "/content" };
    }
    case "block": {
      const { data } = await supabase
        .from("blocks")
        .select("status, learning_path_id")
        .eq("id", id)
        .maybeSingle();
      return (
        data && {
          status: data.status,
          href: `/content/paths/${data.learning_path_id}`,
        }
      );
    }
    case "module": {
      const { data } = await supabase
        .from("modules")
        .select("status, block_id")
        .eq("id", id)
        .maybeSingle();
      return (
        data && {
          status: data.status,
          href: `/content/blocks/${data.block_id}`,
        }
      );
    }
    case "item": {
      const { data } = await supabase
        .from("items")
        .select("status, block_id, module_id, learning_path_id")
        .eq("id", id)
        .maybeSingle();
      if (!data) {
        return null;
      }
      const href = data.module_id
        ? `/content/modules/${data.module_id}`
        : data.block_id
          ? `/content/blocks/${data.block_id}`
          : `/content/paths/${data.learning_path_id}`;
      return { status: data.status, href };
    }
  }
}

/**
 * Apaga só rascunho (D54). A política de RLS já impede apagar publicado ou
 * arquivado; a contagem de linhas permite explicar por que nada foi apagado.
 */
export async function deleteDraftAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = refSchema.safeParse({
    kind: formData.get("kind"),
    id: formData.get("id"),
  });
  if (!parsed.success) {
    return { error: contentErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const target = await parentHref(supabase, parsed.data.kind, parsed.data.id);
  if (!target) {
    return { error: contentErrorMessage("not_found") };
  }
  if (target.status !== "draft") {
    return { error: contentErrorMessage("only_draft_deletable") };
  }

  const { data, error } = await supabase
    .from(TABLES[parsed.data.kind])
    .delete()
    .eq("id", parsed.data.id)
    .eq("status", "draft")
    .select("id");
  if (error) {
    return { error: contentErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: contentErrorMessage("only_draft_deletable") };
  }
  refresh();
  redirect(target.href);
}

const moveSchema = refSchema.extend({ direction: z.enum(["up", "down"]) });

/** Irmãos do elemento, na sequência em que ele é ordenado. */
async function siblingsOf(
  supabase: Supabase,
  kind: Kind,
  id: string,
): Promise<OrderEntry<"path" | "block" | "module" | "item">[]> {
  switch (kind) {
    case "path": {
      const { data } = await supabase
        .from("learning_paths")
        .select("id, sort_order, created_at");
      return (data ?? []).map((p) => ({ ...p, kind: "path" as const }));
    }
    case "block": {
      const { data: block } = await supabase
        .from("blocks")
        .select("learning_path_id")
        .eq("id", id)
        .maybeSingle();
      if (!block) {
        return [];
      }
      const { data } = await supabase
        .from("blocks")
        .select("id, sort_order, created_at")
        .eq("learning_path_id", block.learning_path_id);
      return (data ?? []).map((b) => ({ ...b, kind: "block" as const }));
    }
    case "module": {
      const { data: mod } = await supabase
        .from("modules")
        .select("block_id")
        .eq("id", id)
        .maybeSingle();
      return mod ? blockSequence(supabase, mod.block_id) : [];
    }
    case "item": {
      const { data: item } = await supabase
        .from("items")
        .select("block_id, module_id")
        .eq("id", id)
        .maybeSingle();
      if (!item?.block_id) {
        return [];
      }
      if (!item.module_id) {
        return blockSequence(supabase, item.block_id);
      }
      const { data } = await supabase
        .from("items")
        .select("id, sort_order, created_at")
        .eq("module_id", item.module_id);
      return (data ?? []).map((v) => ({ ...v, kind: "item" as const }));
    }
  }
}

/** Sobe ou desce uma posição, renumerando a sequência. */
export async function moveContentAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = moveSchema.safeParse({
    kind: formData.get("kind"),
    id: formData.get("id"),
    direction: formData.get("direction"),
  });
  if (!parsed.success) {
    return { error: contentErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const siblings = await siblingsOf(supabase, parsed.data.kind, parsed.data.id);
  const updates = computeMove(siblings, parsed.data.id, parsed.data.direction);

  for (const update of updates) {
    const { error } = await supabase
      .from(TABLES[update.kind])
      .update({ sort_order: update.sort_order })
      .eq("id", update.id);
    if (error) {
      return { error: contentErrorMessage(error) };
    }
  }
  refresh();
  return { success: true };
}

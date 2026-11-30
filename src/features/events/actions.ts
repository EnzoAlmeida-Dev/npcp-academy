"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ContentFormState } from "@/features/content/form-state";
import { formText } from "@/features/content/schemas";
import { requireRole } from "@/lib/auth/authorize";
import { createClient } from "@/lib/supabase/server";

import { todayInSaoPaulo } from "./dates";
import { eventErrorMessage, eventFieldMessage } from "./errors";
import { blockDueSchema, designationSchema, eventSchema } from "./schemas";

/*
 * Eventos de acompanhamento (3d). Escrita com o cliente da sessao: RLS e
 * gatilhos de 20261129140000_path_events decidem permissao, elegibilidade,
 * sobreposicao, prazos e datas de encerramento.
 */

const EVENT_FIELDS = ["name", "starts_on", "ends_on"] as const;
const uuid = z.uuid();

function denied(): ContentFormState {
  return { error: eventErrorMessage("not_authorized") };
}

function refresh() {
  revalidatePath("/content", "layout");
}

function firstField(error: z.ZodError): string | undefined {
  const field = error.issues[0]?.path[0];
  return typeof field === "string" ? field : undefined;
}

export async function createEventAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, EVENT_FIELDS);
  const pathId = uuid.safeParse(formData.get("learning_path_id"));
  if (!pathId.success) {
    return { error: eventErrorMessage("invalid_input"), values };
  }
  const parsed = eventSchema.safeParse(values);
  if (!parsed.success) {
    return { error: eventFieldMessage(firstField(parsed.error)), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("path_events")
    .insert({ ...parsed.data, learning_path_id: pathId.data })
    .select("id")
    .single();
  if (error || !data) {
    return { error: eventErrorMessage(error), values };
  }
  refresh();
  redirect(`/content/events/${data.id}`);
}

export async function updateEventAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, EVENT_FIELDS);
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) {
    return { error: eventErrorMessage("invalid_input"), values };
  }
  const parsed = eventSchema.safeParse(values);
  if (!parsed.success) {
    return { error: eventFieldMessage(firstField(parsed.error)), values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("path_events")
    .update(parsed.data)
    .eq("id", id.data)
    .select("id");
  if (error) {
    return { error: eventErrorMessage(error), values };
  }
  if (!data?.length) {
    return { error: eventErrorMessage("not_found"), values };
  }
  refresh();
  return { success: true };
}

const stateSchema = z.object({ id: uuid, intent: z.enum(["close", "reopen"]) });

/** Encerrar (o banco grava a data de hoje) ou reabrir. */
export async function setEventClosedAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = stateSchema.safeParse({
    id: formData.get("id"),
    intent: formData.get("intent"),
  });
  if (!parsed.success) {
    return { error: eventErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("path_events")
    .update({
      closed_on: parsed.data.intent === "close" ? todayInSaoPaulo() : null,
    })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) {
    return { error: eventErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: eventErrorMessage("not_found") };
  }
  refresh();
  return { success: true };
}

/** Apagar so antes do inicio (RLS); depois, o evento e encerrado (D60). */
export async function deleteEventAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) {
    return { error: eventErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("path_events")
    .select("learning_path_id")
    .eq("id", id.data)
    .maybeSingle();
  if (!event) {
    return { error: eventErrorMessage("not_found") };
  }
  const { data, error } = await supabase
    .from("path_events")
    .delete()
    .eq("id", id.data)
    .select("id");
  if (error) {
    return { error: eventErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: eventErrorMessage("event_already_started") };
  }
  refresh();
  redirect(`/content/paths/${event.learning_path_id}`);
}

function readDesignation(formData: FormData) {
  return designationSchema.safeParse({
    event_id: formData.get("event_id"),
    user_id: formData.get("user_id"),
  });
}

/** Designa (ou traz de volta quem foi removido). */
export async function addEventMemberAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = readDesignation(formData);
  if (!parsed.success) {
    return { error: eventErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("path_event_members")
    .upsert({ ...parsed.data, removed_at: null });
  if (error) {
    return { error: eventErrorMessage(error) };
  }
  refresh();
  return { success: true };
}

/** Remove do evento, guardando quem removeu e quando (o banco preenche). */
export async function removeEventMemberAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = readDesignation(formData);
  if (!parsed.success) {
    return { error: eventErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("path_event_members")
    .update({ removed_at: new Date().toISOString() })
    .eq("event_id", parsed.data.event_id)
    .eq("user_id", parsed.data.user_id)
    .is("removed_at", null)
    .select("user_id");
  if (error) {
    return { error: eventErrorMessage(error) };
  }
  if (!data?.length) {
    return { error: eventErrorMessage("not_found") };
  }
  refresh();
  return { success: true };
}

/** Define ou altera o prazo proprio de um bloco no evento. */
export async function setBlockDueAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const values = formText(formData, ["due_on"]);
  const parsed = blockDueSchema.safeParse({
    event_id: formData.get("event_id"),
    block_id: formData.get("block_id"),
    due_on: values.due_on,
  });
  if (!parsed.success) {
    return { error: eventFieldMessage(firstField(parsed.error)), values };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("path_event_blocks")
    .upsert(parsed.data);
  if (error) {
    return { error: eventErrorMessage(error), values };
  }
  refresh();
  return { success: true };
}

/** Volta o bloco ao prazo do evento. */
export async function clearBlockDueAction(
  _prev: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  if (!(await requireRole("reviewer"))) {
    return denied();
  }
  const parsed = z
    .object({ event_id: uuid, block_id: uuid })
    .safeParse({
      event_id: formData.get("event_id"),
      block_id: formData.get("block_id"),
    });
  if (!parsed.success) {
    return { error: eventErrorMessage("invalid_input") };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("path_event_blocks")
    .delete()
    .eq("event_id", parsed.data.event_id)
    .eq("block_id", parsed.data.block_id);
  if (error) {
    return { error: eventErrorMessage(error) };
  }
  refresh();
  return { success: true };
}

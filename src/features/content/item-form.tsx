"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

import {
  createDeliveryAction,
  createPathFinalAction,
  createVideoAction,
  updateItemAction,
} from "./actions";
import { fieldValue, FormFeedback, TextAreaField, TextField } from "./fields";
import { initialContentState, type ContentFormState } from "./form-state";
import { BLOCK_DELIVERY_TYPES, ITEM_TYPE_LABELS, type ItemType } from "./labels";
import type { ItemRow } from "./queries";

type Mode =
  | { kind: "video"; moduleId: string }
  | { kind: "delivery"; blockId: string }
  | { kind: "path_final"; pathId: string }
  | { kind: "edit"; item: ItemRow };

type Action = (
  prev: ContentFormState,
  formData: FormData,
) => Promise<ContentFormState>;

const ACTIONS: Record<Mode["kind"], Action> = {
  video: createVideoAction,
  delivery: createDeliveryAction,
  path_final: createPathFinalAction,
  edit: updateItemAction,
};

function TypeSelect({ defaultValue }: { defaultValue: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Tipo de entrega</Label>
      <Select id={id} name="item_type" defaultValue={defaultValue}>
        {BLOCK_DELIVERY_TYPES.map((type) => (
          <option key={type} value={type}>
            {ITEM_TYPE_LABELS[type]}
          </option>
        ))}
      </Select>
      <p className="text-xs text-muted">
        Questão aberta: resposta em texto. Entrega por link: o membro envia uma URL.
        Entrega final: a entrega que fecha o bloco, uma por bloco. O tipo fica fixo
        depois da primeira publicação.
      </p>
    </div>
  );
}

/**
 * Vídeo (link obrigatório) ou entrega (enunciado, link de apoio opcional e
 * critérios de aprovação). O XP vem da tabela por tipo, não do item (D41).
 */
export function ItemForm({ mode }: { mode: Mode }) {
  const [state, formAction, pending] = useActionState(
    ACTIONS[mode.kind],
    initialContentState,
  );

  const item = mode.kind === "edit" ? mode.item : undefined;
  const type: ItemType =
    item?.item_type ??
    (mode.kind === "video"
      ? "video"
      : mode.kind === "path_final"
        ? "path_final"
        : "open_question");
  const isVideo = type === "video";
  const canChooseType =
    mode.kind === "delivery" ||
    (item !== undefined &&
      item.published_at === null &&
      (BLOCK_DELIVERY_TYPES as readonly string[]).includes(item.item_type));

  const submitLabel =
    mode.kind === "edit"
      ? "Salvar alterações"
      : isVideo
        ? "Adicionar vídeo"
        : "Adicionar entrega";
  const successText =
    mode.kind === "edit"
      ? "Alterações salvas."
      : isVideo
        ? "Vídeo adicionado em rascunho."
        : "Entrega adicionada em rascunho.";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {mode.kind === "edit" ? (
        <input type="hidden" name="id" value={mode.item.id} />
      ) : null}
      {mode.kind === "video" ? (
        <input type="hidden" name="module_id" value={mode.moduleId} />
      ) : null}
      {mode.kind === "delivery" ? (
        <input type="hidden" name="block_id" value={mode.blockId} />
      ) : null}
      {mode.kind === "path_final" ? (
        <input type="hidden" name="learning_path_id" value={mode.pathId} />
      ) : null}

      {canChooseType ? (
        <TypeSelect defaultValue={fieldValue(state, "item_type", type)} />
      ) : null}

      <TextField
        name="title"
        label="Título"
        required
        maxLength={120}
        defaultValue={fieldValue(state, "title", item?.title)}
      />

      {isVideo ? (
        <>
          <TextField
            name="url"
            type="url"
            label="Link do vídeo"
            required
            maxLength={2048}
            defaultValue={fieldValue(state, "url", item?.url)}
            placeholder="https://www.youtube.com/watch?v=..."
          />
          <TextAreaField
            name="instructions"
            label="Descrição"
            maxLength={10000}
            rows={3}
            defaultValue={fieldValue(state, "instructions", item?.instructions)}
          />
        </>
      ) : (
        <>
          <TextAreaField
            name="instructions"
            label="Enunciado"
            maxLength={10000}
            rows={6}
            defaultValue={fieldValue(state, "instructions", item?.instructions)}
          />
          <TextField
            name="url"
            type="url"
            label="Link de apoio"
            maxLength={2048}
            defaultValue={fieldValue(state, "url", item?.url)}
            placeholder="https://"
          />
          <TextAreaField
            name="approval_criteria"
            label="Critérios de aprovação"
            required
            maxLength={4000}
            rows={4}
            defaultValue={fieldValue(
              state,
              "approval_criteria",
              item?.approval_criteria,
            )}
            hint="O que o revisor confere para aprovar. O membro vê esses critérios antes de enviar."
          />
        </>
      )}

      <FormFeedback state={state} successText={successText} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}

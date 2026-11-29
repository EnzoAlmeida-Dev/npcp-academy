"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { createBlockAction, updateBlockAction } from "./actions";
import { fieldValue, FormFeedback, TextAreaField, TextField } from "./fields";
import { initialContentState } from "./form-state";
import type { BlockRow } from "./queries";

/**
 * Criação (com `pathId`) e edição de um bloco. A competência nasce com o
 * bloco e continua editável, inclusive com o bloco publicado (D53).
 */
export function BlockForm({
  block,
  pathId,
}: {
  block?: BlockRow;
  pathId?: string;
}) {
  const [state, formAction, pending] = useActionState(
    block ? updateBlockAction : createBlockAction,
    initialContentState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {block ? <input type="hidden" name="id" value={block.id} /> : null}
      {!block && pathId ? (
        <input type="hidden" name="learning_path_id" value={pathId} />
      ) : null}

      <TextField
        name="title"
        label="Título do bloco"
        required
        maxLength={120}
        defaultValue={fieldValue(state, "title", block?.title)}
        placeholder="Git e GitHub"
      />
      <TextAreaField
        name="description"
        label="Descrição"
        maxLength={4000}
        rows={3}
        defaultValue={fieldValue(state, "description", block?.description)}
      />

      <fieldset className="flex flex-col gap-4 rounded-lg border border-border p-4">
        <legend className="px-1 text-sm font-semibold text-ink">Competência</legend>
        <TextField
          name="competency_title"
          label="Nome da competência"
          required
          maxLength={60}
          defaultValue={fieldValue(state, "competency_title", block?.competency_title)}
          placeholder="Versionamento com Git"
          hint="É também o título de perfil de quem concluir o bloco."
        />
        <TextAreaField
          name="competency_description"
          label="Descrição da competência"
          maxLength={2000}
          rows={3}
          defaultValue={fieldValue(
            state,
            "competency_description",
            block?.competency_description,
          )}
        />
      </fieldset>

      <FormFeedback state={state} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : block ? "Salvar alterações" : "Criar bloco"}
        </Button>
      </div>
    </form>
  );
}

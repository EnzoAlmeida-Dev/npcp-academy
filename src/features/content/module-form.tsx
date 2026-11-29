"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { createModuleAction, updateModuleAction } from "./actions";
import { fieldValue, FormFeedback, TextAreaField, TextField } from "./fields";
import { initialContentState } from "./form-state";
import type { ModuleRow } from "./queries";

/** Criação (com `blockId`) e edição de um módulo de vídeos (D55). */
export function ModuleForm({
  module: mod,
  blockId,
}: {
  module?: ModuleRow;
  blockId?: string;
}) {
  const [state, formAction, pending] = useActionState(
    mod ? updateModuleAction : createModuleAction,
    initialContentState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {mod ? <input type="hidden" name="id" value={mod.id} /> : null}
      {!mod && blockId ? (
        <input type="hidden" name="block_id" value={blockId} />
      ) : null}

      <TextField
        name="title"
        label="Título do módulo"
        required
        maxLength={120}
        defaultValue={fieldValue(state, "title", mod?.title)}
        placeholder="Introdução ao versionamento de código"
      />
      <TextAreaField
        name="description"
        label="Descrição"
        maxLength={4000}
        rows={3}
        defaultValue={fieldValue(state, "description", mod?.description)}
      />

      <FormFeedback state={state} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : mod ? "Salvar alterações" : "Criar módulo"}
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { MEMBERSHIP_LABELS, MEMBERSHIPS } from "@/lib/auth/membership";

import { createPathAction, updatePathAction } from "./actions";
import { fieldValue, FormFeedback, TextAreaField, TextField } from "./fields";
import { initialContentState } from "./form-state";
import type { PathRow } from "./queries";

/** Criação (sem `path`) e edição de uma trilha, mesmo publicada. */
export function PathForm({ path }: { path?: PathRow }) {
  const [state, formAction, pending] = useActionState(
    path ? updatePathAction : createPathAction,
    initialContentState,
  );

  const typedMemberships = state.values?.allowed_memberships;
  const memberships = Array.isArray(typedMemberships)
    ? typedMemberships
    : (path?.allowed_memberships ?? MEMBERSHIPS);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {path ? <input type="hidden" name="id" value={path.id} /> : null}

      <TextField
        name="title"
        label="Título"
        required
        maxLength={120}
        defaultValue={fieldValue(state, "title", path?.title)}
      />
      <TextField
        name="slug"
        label="Endereço"
        maxLength={80}
        defaultValue={fieldValue(state, "slug", path?.slug)}
        placeholder="desenvolvimento-web"
        hint="Letras minúsculas, números e hífens. Se ficar vazio, é gerado a partir do título."
      />
      <TextAreaField
        name="description"
        label="Descrição"
        maxLength={4000}
        defaultValue={fieldValue(state, "description", path?.description)}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm text-ink">Quem pode acessar</legend>
        <div className="flex flex-wrap gap-4">
          {MEMBERSHIPS.map((membership) => (
            <label
              key={membership}
              className="flex items-center gap-2 text-sm text-ink"
            >
              <input
                type="checkbox"
                name="allowed_memberships"
                value={membership}
                defaultChecked={memberships.includes(membership)}
                className="size-4 accent-primary"
              />
              {MEMBERSHIP_LABELS[membership]}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted">
          Ao menos um vínculo. Pré-requisitos entre trilhas são definidos depois de
          criar.
        </p>
      </fieldset>

      <FormFeedback state={state} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : path ? "Salvar alterações" : "Criar trilha"}
        </Button>
      </div>
    </form>
  );
}

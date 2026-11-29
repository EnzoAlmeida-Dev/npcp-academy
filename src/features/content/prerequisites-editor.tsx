"use client";

import { useActionState, useId } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MEMBERSHIP_LABELS, MEMBERSHIPS, type Membership } from "@/lib/auth/membership";

import { addPrerequisiteAction, removePrerequisiteAction } from "./actions";
import { initialContentState } from "./form-state";

type PathOption = { id: string; title: string };
type Prerequisite = { required_path_id: string; applies_to: Membership };

function RemovePrerequisite({
  pathId,
  prerequisite,
  label,
}: {
  pathId: string;
  prerequisite: Prerequisite;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(
    removePrerequisiteAction,
    initialContentState,
  );
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="learning_path_id" value={pathId} />
      <input
        type="hidden"
        name="required_path_id"
        value={prerequisite.required_path_id}
      />
      <input type="hidden" name="applies_to" value={prerequisite.applies_to} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        <X aria-hidden="true" className="size-4" />
        Remover<span className="sr-only"> {label}</span>
      </Button>
      {state.error ? (
        <span role="alert" className="text-xs text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

/** Pré-requisitos entre trilhas, por vínculo (D27, D44). */
export function PrerequisitesEditor({
  pathId,
  prerequisites,
  otherPaths,
}: {
  pathId: string;
  prerequisites: Prerequisite[];
  otherPaths: PathOption[];
}) {
  const [state, formAction, pending] = useActionState(
    addPrerequisiteAction,
    initialContentState,
  );
  const pathSelectId = useId();
  const appliesId = useId();
  const titles = new Map(otherPaths.map((p) => [p.id, p.title]));

  return (
    <div className="flex flex-col gap-4">
      {prerequisites.length === 0 ? (
        <p className="text-sm text-muted">
          Nenhum pré-requisito: a trilha fica liberada para os vínculos escolhidos.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {prerequisites.map((prerequisite) => {
            const title = titles.get(prerequisite.required_path_id) ?? "Trilha";
            const label = `${title}, para ${MEMBERSHIP_LABELS[prerequisite.applies_to].toLowerCase()}`;
            return (
              <li
                key={`${prerequisite.required_path_id}-${prerequisite.applies_to}`}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="text-sm text-ink">
                  Concluir <strong className="font-semibold">{title}</strong>
                  <span className="text-muted">
                    {" "}
                    · exigido de {MEMBERSHIP_LABELS[prerequisite.applies_to].toLowerCase()}s
                  </span>
                </span>
                <RemovePrerequisite
                  pathId={pathId}
                  prerequisite={prerequisite}
                  label={label}
                />
              </li>
            );
          })}
        </ul>
      )}

      {otherPaths.length === 0 ? (
        <p className="text-xs text-muted">
          Crie outra trilha para usá-la como pré-requisito.
        </p>
      ) : (
        <form
          action={formAction}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="learning_path_id" value={pathId} />
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor={pathSelectId}>Trilha exigida</Label>
            <Select id={pathSelectId} name="required_path_id" required>
              {otherPaths.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={appliesId}>Exigida de</Label>
            <Select id={appliesId} name="applies_to" defaultValue="trainee">
              {MEMBERSHIPS.map((m) => (
                <option key={m} value={m}>
                  {MEMBERSHIP_LABELS[m]}s
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Adicionando..." : "Adicionar"}
          </Button>
        </form>
      )}
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}
    </div>
  );
}

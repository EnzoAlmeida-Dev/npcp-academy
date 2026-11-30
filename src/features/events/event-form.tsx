"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fieldValue, FormFeedback, TextField } from "@/features/content/fields";
import { initialContentState } from "@/features/content/form-state";

import { createEventAction, updateEventAction } from "./actions";
import type { EventRow } from "./queries";

function DayField({
  name,
  label,
  defaultValue,
  hint,
}: {
  name: string;
  label: string;
  defaultValue: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        type="date"
        required
        defaultValue={defaultValue}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Criacao (com `pathId`) e edicao de um evento de acompanhamento. */
export function EventForm({
  event,
  pathId,
}: {
  event?: EventRow;
  pathId?: string;
}) {
  const [state, formAction, pending] = useActionState(
    event ? updateEventAction : createEventAction,
    initialContentState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {event ? <input type="hidden" name="id" value={event.id} /> : null}
      {!event && pathId ? (
        <input type="hidden" name="learning_path_id" value={pathId} />
      ) : null}

      <TextField
        name="name"
        label="Nome do evento"
        required
        maxLength={120}
        defaultValue={fieldValue(state, "name", event?.name)}
        placeholder="Trainees 2027.1"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <DayField
          name="starts_on"
          label="Início"
          defaultValue={fieldValue(state, "starts_on", event?.starts_on)}
        />
        <DayField
          name="ends_on"
          label="Conclusão"
          defaultValue={fieldValue(state, "ends_on", event?.ends_on)}
          hint="É o prazo da trilha para os designados, até 23:59 de Brasília."
        />
      </div>

      <FormFeedback state={state} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Salvando..."
            : event
              ? "Salvar alterações"
              : "Criar evento"}
        </Button>
      </div>
    </form>
  );
}

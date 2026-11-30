"use client";

import { useActionState, useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldValue } from "@/features/content/fields";
import { initialContentState } from "@/features/content/form-state";

import { clearBlockDueAction, setBlockDueAction } from "./actions";
import { formatDay } from "./dates";

type Block = { id: string; title: string };

function BlockDeadline({
  eventId,
  block,
  due,
  startsOn,
  endsOn,
}: {
  eventId: string;
  block: Block;
  due: string | undefined;
  startsOn: string;
  endsOn: string;
}) {
  const [state, formAction, pending] = useActionState(
    setBlockDueAction,
    initialContentState,
  );
  const [clearState, clearAction, clearing] = useActionState(
    clearBlockDueAction,
    initialContentState,
  );
  const id = useId();
  const error = state.error ?? clearState.error;

  return (
    <li className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <label htmlFor={id} className="block truncate text-sm text-ink">
          {block.title}
        </label>
        <p className="text-ui text-muted">
          {due
            ? `Prazo próprio: ${formatDay(due)}`
            : `Segue o evento: ${formatDay(endsOn)}`}
        </p>
        {error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <form action={formAction} className="flex items-center gap-2">
          <input type="hidden" name="event_id" value={eventId} />
          <input type="hidden" name="block_id" value={block.id} />
          <Input
            id={id}
            name="due_on"
            type="date"
            required
            min={startsOn}
            max={endsOn}
            defaultValue={fieldValue(state, "due_on", due)}
            className="h-8 text-ui"
          />
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={pending}
          >
            {pending ? "Salvando..." : "Salvar"}
            <span className="sr-only"> prazo de {block.title}</span>
          </Button>
        </form>
        {due ? (
          <form action={clearAction}>
            <input type="hidden" name="event_id" value={eventId} />
            <input type="hidden" name="block_id" value={block.id} />
            <Button type="submit" size="sm" variant="ghost" disabled={clearing}>
              Usar o do evento
              <span className="sr-only"> em {block.title}</span>
            </Button>
          </form>
        ) : null}
      </div>
    </li>
  );
}

/** Prazo opcional por bloco, entre o inicio e a conclusao do evento (D31, D50). */
export function BlockDeadlines({
  eventId,
  blocks,
  dues,
  startsOn,
  endsOn,
}: {
  eventId: string;
  blocks: Block[];
  dues: Record<string, string>;
  startsOn: string;
  endsOn: string;
}) {
  if (blocks.length === 0) {
    return <p className="text-sm text-muted">A trilha ainda não tem blocos.</p>;
  }
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {blocks.map((block) => (
        <BlockDeadline
          key={`${block.id}-${dues[block.id] ?? ""}`}
          eventId={eventId}
          block={block}
          due={dues[block.id]}
          startsOn={startsOn}
          endsOn={endsOn}
        />
      ))}
    </ul>
  );
}

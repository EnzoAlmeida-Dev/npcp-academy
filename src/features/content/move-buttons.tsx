"use client";

import { useActionState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import { Button } from "@/components/ui/button";

import { moveContentAction } from "./actions";
import { initialContentState } from "./form-state";
import type { ContentKind } from "./status-controls";

/** Sobe ou desce um elemento na sua sequência. */
export function MoveButtons({
  kind,
  id,
  name,
  isFirst,
  isLast,
}: {
  kind: ContentKind;
  id: string;
  name: string;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    moveContentAction,
    initialContentState,
  );

  return (
    <form action={formAction} className="flex items-center gap-1">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <Button
        type="submit"
        name="direction"
        value="up"
        variant="ghost"
        size="sm"
        className="px-2"
        disabled={pending || isFirst}
        title="Subir"
      >
        <ChevronUp aria-hidden="true" className="size-4" />
        <span className="sr-only">Subir {name}</span>
      </Button>
      <Button
        type="submit"
        name="direction"
        value="down"
        variant="ghost"
        size="sm"
        className="px-2"
        disabled={pending || isLast}
        title="Descer"
      >
        <ChevronDown aria-hidden="true" className="size-4" />
        <span className="sr-only">Descer {name}</span>
      </Button>
      {state.error ? (
        <span role="alert" className="text-xs text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

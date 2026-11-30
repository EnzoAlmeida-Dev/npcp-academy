"use client";

import { useActionState, useState } from "react";
import { CircleStop, RotateCcw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/components/ui/form-message";
import {
  initialContentState,
  type ContentFormState,
} from "@/features/content/form-state";

import { deleteEventAction, setEventClosedAction } from "./actions";

type Choice = {
  key: "close" | "reopen" | "delete";
  label: string;
  title: string;
  description: string;
  variant: "secondary" | "danger";
  icon: typeof Trash2;
};

const CHOICES: Record<Choice["key"], Choice> = {
  close: {
    key: "close",
    label: "Encerrar",
    title: "Encerrar evento?",
    description:
      "O evento termina hoje. As pessoas continuam podendo fazer a trilha, e o evento pode ser reaberto depois.",
    variant: "secondary",
    icon: CircleStop,
  },
  reopen: {
    key: "reopen",
    label: "Reabrir",
    title: "Reabrir evento?",
    description: "O evento volta a valer até a data de conclusão.",
    variant: "secondary",
    icon: RotateCcw,
  },
  delete: {
    key: "delete",
    label: "Apagar",
    title: "Apagar evento?",
    description:
      "O evento ainda não começou. Ele, os designados e os prazos serão apagados. Não pode ser desfeito.",
    variant: "danger",
    icon: Trash2,
  },
};

function EventChoice({
  id,
  name,
  choice,
}: {
  id: string;
  name: string;
  choice: Choice;
}) {
  const [open, setOpen] = useState(false);
  const action =
    choice.key === "delete" ? deleteEventAction : setEventClosedAction;
  const [state, formAction, pending] = useActionState(
    async (prev: ContentFormState, formData: FormData) => {
      const result = await action(prev, formData);
      if (result.success) {
        setOpen(false);
      }
      return result;
    },
    initialContentState,
  );
  const Icon = choice.icon;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant={choice.variant}
        onClick={() => setOpen(true)}
      >
        <Icon aria-hidden="true" className="size-4" />
        {choice.label}
        <span className="sr-only"> {name}</span>
      </Button>
      <ConfirmDialog
        open={open}
        title={choice.title}
        description={`${name}. ${choice.description}`}
        onClose={() => setOpen(false)}
      >
        <form action={formAction}>
          <input type="hidden" name="id" value={id} />
          {choice.key === "delete" ? null : (
            <input type="hidden" name="intent" value={choice.key} />
          )}
          <Button
            type="submit"
            variant={choice.variant === "danger" ? "danger" : "primary"}
            disabled={pending}
          >
            {pending ? "Salvando..." : choice.label}
          </Button>
        </form>
        {state.error ? <FormMessage>{state.error}</FormMessage> : null}
      </ConfirmDialog>
    </>
  );
}

/** Encerrar, reabrir ou apagar, conforme a situacao do evento (D60). */
export function EventControls({
  id,
  name,
  canClose,
  canReopen,
  canDelete,
}: {
  id: string;
  name: string;
  canClose: boolean;
  canReopen: boolean;
  canDelete: boolean;
}) {
  const keys = [
    canClose ? "close" : null,
    canReopen ? "reopen" : null,
    canDelete ? "delete" : null,
  ].filter((key): key is Choice["key"] => key !== null);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {keys.map((key) => (
        <EventChoice key={key} id={id} name={name} choice={CHOICES[key]} />
      ))}
    </div>
  );
}

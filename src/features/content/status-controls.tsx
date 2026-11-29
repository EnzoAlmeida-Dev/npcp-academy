"use client";

import { useActionState, useState } from "react";
import { Archive, ArchiveRestore, Send, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormMessage } from "@/components/ui/form-message";

import { deleteDraftAction, setContentStatusAction } from "./actions";
import { initialContentState, type ContentFormState } from "./form-state";
import type { ContentStatus } from "./labels";

export type ContentKind = "path" | "block" | "module" | "item";

const NOUNS: Record<ContentKind, string> = {
  path: "a trilha",
  block: "o bloco",
  module: "o módulo",
  item: "o item",
};

const VISIBILITY =
  "Membros só veem o que estiver publicado em todos os níveis: trilha, bloco, módulo e item.";

type Choice = {
  key: "publish" | "archive" | "republish" | "delete";
  label: string;
  title: string;
  description: string;
  variant: "primary" | "secondary" | "danger";
  icon: typeof Send;
};

function choicesFor(kind: ContentKind, status: ContentStatus): Choice[] {
  const noun = NOUNS[kind];
  if (status === "draft") {
    return [
      {
        key: "publish",
        label: "Publicar",
        title: `Publicar ${noun}?`,
        description: `Depois de publicado, só pode ser arquivado, não apagado. Continua editável. ${VISIBILITY}`,
        variant: "primary",
        icon: Send,
      },
      {
        key: "delete",
        label: "Apagar rascunho",
        title: `Apagar ${noun}?`,
        description:
          "O rascunho e o que estiver dentro dele serão apagados. Nenhum membro chegou a vê-lo. Não pode ser desfeito.",
        variant: "danger",
        icon: Trash2,
      },
    ];
  }
  if (status === "published") {
    return [
      {
        key: "archive",
        label: "Arquivar",
        title: `Arquivar ${noun}?`,
        description:
          "Some para os membros. Progresso, entregas, XP e competências já conquistadas são mantidos. Pode ser republicado depois.",
        variant: "secondary",
        icon: Archive,
      },
    ];
  }
  return [
    {
      key: "republish",
      label: "Republicar",
      title: `Republicar ${noun}?`,
      description: `Volta a ficar disponível para os membros. ${VISIBILITY}`,
      variant: "secondary",
      icon: ArchiveRestore,
    },
  ];
}

function StatusChoice({
  kind,
  id,
  name,
  choice,
}: {
  kind: ContentKind;
  id: string;
  name: string;
  choice: Choice;
}) {
  const [open, setOpen] = useState(false);
  const action = choice.key === "delete" ? deleteDraftAction : setContentStatusAction;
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
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          {choice.key === "delete" ? null : (
            <input
              type="hidden"
              name="status"
              value={choice.key === "archive" ? "archived" : "published"}
            />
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

/** Ações de status disponíveis para o estado atual (D54). */
export function StatusControls({
  kind,
  id,
  name,
  status,
}: {
  kind: ContentKind;
  id: string;
  name: string;
  status: ContentStatus;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {choicesFor(kind, status).map((choice) => (
        <StatusChoice
          key={choice.key}
          kind={kind}
          id={id}
          name={name}
          choice={choice}
        />
      ))}
    </div>
  );
}

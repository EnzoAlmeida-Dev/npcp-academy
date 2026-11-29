"use client";

import { useId, type ReactNode } from "react";
import { CircleCheck } from "lucide-react";

import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type { ContentFormState } from "./form-state";

/** Valor inicial do campo: o que foi digitado (se houve erro) ou o salvo. */
export function fieldValue(
  state: ContentFormState,
  name: string,
  saved: string | null | undefined,
): string {
  const typed = state.values?.[name];
  return typeof typed === "string" ? typed : (saved ?? "");
}

function Hint({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <p id={id} className="text-xs text-muted">
      {children}
    </p>
  ) : null;
}

export function TextField({
  name,
  label,
  defaultValue,
  hint,
  required,
  maxLength,
  type = "text",
  placeholder,
}: {
  name: string;
  label: string;
  defaultValue: string;
  hint?: ReactNode;
  required?: boolean;
  maxLength?: number;
  type?: "text" | "url";
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? null : <span className="text-muted"> (opcional)</span>}
      </Label>
      <Input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <Hint id={`${id}-hint`}>{hint}</Hint>
    </div>
  );
}

export function TextAreaField({
  name,
  label,
  defaultValue,
  hint,
  required,
  maxLength,
  rows = 4,
}: {
  name: string;
  label: string;
  defaultValue: string;
  hint?: ReactNode;
  required?: boolean;
  maxLength?: number;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? null : <span className="text-muted"> (opcional)</span>}
      </Label>
      <Textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <Hint id={`${id}-hint`}>{hint}</Hint>
    </div>
  );
}

/** Erro ou confirmação do último envio do formulário. */
export function FormFeedback({
  state,
  successText = "Alterações salvas.",
}: {
  state: ContentFormState;
  successText?: string;
}) {
  if (state.error) {
    return <FormMessage>{state.error}</FormMessage>;
  }
  if (state.success) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-ink">
        <CircleCheck aria-hidden="true" className="size-4 text-success" />
        {successText}
      </p>
    );
  }
  return null;
}

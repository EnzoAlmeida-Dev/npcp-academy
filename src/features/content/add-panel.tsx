import type { ReactNode } from "react";
import { Plus } from "lucide-react";

/** Formulário de criação recolhido, aberto por um botão. */
export function AddPanel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-card border border-dashed border-border-strong bg-surface">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 font-heading text-ui font-semibold text-ink hover:bg-sheet [&::-webkit-details-marker]:hidden">
        <Plus
          aria-hidden="true"
          className="size-4 transition-transform duration-150 group-open:rotate-45"
        />
        {label}
      </summary>
      <div className="max-w-2xl border-t border-border p-4">{children}</div>
    </details>
  );
}

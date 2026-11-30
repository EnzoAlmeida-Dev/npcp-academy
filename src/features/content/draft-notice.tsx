import { EyeOff } from "lucide-react";

import { summarizeDrafts, type Draft } from "./drafts";
import type { ContentStatus } from "./labels";

/** Aviso de que ha rascunhos dentro deste nivel, invisiveis para membros (D63). */
export function DraftNotice({
  drafts,
  status,
  noun,
}: {
  drafts: Draft[];
  status: ContentStatus;
  /** "desta trilha", "deste bloco", "deste módulo". */
  noun: string;
}) {
  if (drafts.length === 0) {
    return null;
  }
  const action =
    status === "published"
      ? "Use Publicar tudo para publicar de uma vez."
      : status === "draft"
        ? "Ao publicar, eles são publicados junto."
        : "Ao republicar, eles são publicados junto.";

  return (
    <div
      role="status"
      className="flex gap-3 rounded-card border border-warning/40 bg-warning/5 p-4"
    >
      <EyeOff
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0 text-warning"
      />
      <p className="text-sm text-ink">
        Em rascunho dentro {noun}: {summarizeDrafts(drafts)}. Membros não veem
        rascunhos. {action}
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { STATUS_LABELS, STATUS_TONES } from "@/features/content/labels";
import { MoveButtons } from "@/features/content/move-buttons";
import { listPathsForEditor } from "@/features/content/queries";
import { requireRole } from "@/lib/auth/authorize";
import { MEMBERSHIP_LABELS } from "@/lib/auth/membership";

export const metadata: Metadata = { title: "Conteúdo" };

export default async function ContentPage() {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const paths = await listPathsForEditor();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Conteúdo"
        description="Trilhas, blocos, módulos de vídeos e entregas. Tudo pode ser editado depois de publicado; o que foi publicado só é arquivado."
      >
        <Link href="/content/new" className={buttonClasses()}>
          <Plus aria-hidden="true" className="size-4" />
          Nova trilha
        </Link>
      </PageHeader>

      {paths.length === 0 ? (
        <EmptyState
          title="Nenhuma trilha"
          description="Crie a primeira trilha. Ela começa como rascunho e só aparece para membros depois de publicada."
        />
      ) : (
        <Card flush>
          <ul className="divide-y divide-border">
            {paths.map((path, index) => (
              <li
                key={path.id}
                className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              >
                <div className="min-w-0">
                  <Link
                    href={`/content/paths/${path.id}`}
                    className="text-sm font-semibold text-ink hover:underline"
                  >
                    {path.title}
                  </Link>
                  <p className="truncate text-ui text-muted">
                    {path.block_count}{" "}
                    {path.block_count === 1 ? "bloco" : "blocos"} ·{" "}
                    {path.allowed_memberships
                      .map((m) => MEMBERSHIP_LABELS[m])
                      .join(" e ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={STATUS_TONES[path.status]}>
                    {STATUS_LABELS[path.status]}
                  </Badge>
                  <MoveButtons
                    kind="path"
                    id={path.id}
                    name={path.title}
                    isFirst={index === 0}
                    isLast={index === paths.length - 1}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

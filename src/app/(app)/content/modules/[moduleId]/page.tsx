import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { AddPanel } from "@/features/content/add-panel";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { DraftNotice } from "@/features/content/draft-notice";
import { ItemForm } from "@/features/content/item-form";
import { STATUS_LABELS, STATUS_TONES } from "@/features/content/labels";
import { ModuleForm } from "@/features/content/module-form";
import { MoveButtons } from "@/features/content/move-buttons";
import {
  getModuleForEditor,
  listDraftsUnder,
} from "@/features/content/queries";
import { StatusControls } from "@/features/content/status-controls";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Editar módulo" };

export default async function EditModulePage({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const { moduleId } = await params;
  if (!z.uuid().safeParse(moduleId).success) {
    notFound();
  }
  const [data, drafts] = await Promise.all([
    getModuleForEditor(moduleId),
    listDraftsUnder("module", moduleId),
  ]);
  if (!data) {
    notFound();
  }
  const { module: mod, block, videos } = data;
  const path = block?.learning_paths;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Conteúdo", href: "/content" },
          ...(path
            ? [{ label: path.title, href: `/content/paths/${path.id}` }]
            : []),
          {
            label: block?.title ?? "Bloco",
            href: `/content/blocks/${mod.block_id}`,
          },
          { label: mod.title },
        ]}
      />
      <PageHeader title={mod.title} description="Módulo de vídeos">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[mod.status]}>
            {STATUS_LABELS[mod.status]}
          </Badge>
          <StatusControls
            kind="module"
            id={mod.id}
            name={mod.title}
            status={mod.status}
            drafts={drafts}
          />
        </div>
      </PageHeader>

      <DraftNotice drafts={drafts} status={mod.status} noun="deste módulo" />

      <section aria-labelledby="module-videos" className="flex flex-col gap-3">
        <SectionTitle id="module-videos">Vídeos</SectionTitle>
        {videos.length === 0 ? (
          <EmptyState
            title="Nenhum vídeo"
            description="Adicione os vídeos do módulo, na ordem em que devem ser assistidos."
          />
        ) : (
          <Card flush>
            <ol className="divide-y divide-border">
              {videos.map((video, index) => (
                <li
                  key={video.id}
                  className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/content/items/${video.id}`}
                      className="text-sm font-semibold text-ink hover:underline"
                    >
                      {index + 1}. {video.title}
                    </Link>
                    <p className="truncate text-ui text-muted">{video.url}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={STATUS_TONES[video.status]}>
                      {STATUS_LABELS[video.status]}
                    </Badge>
                    <MoveButtons
                      kind="item"
                      id={video.id}
                      name={video.title}
                      isFirst={index === 0}
                      isLast={index === videos.length - 1}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
        <AddPanel label="Novo vídeo">
          <ItemForm mode={{ kind: "video", moduleId: mod.id }} />
        </AddPanel>
      </section>

      <section aria-labelledby="module-data" className="flex flex-col gap-3">
        <SectionTitle id="module-data">Dados do módulo</SectionTitle>
        <Card className="max-w-2xl">
          <ModuleForm module={mod} />
        </Card>
      </section>
    </div>
  );
}

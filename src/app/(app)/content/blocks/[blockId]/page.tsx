import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileCheck, PlaySquare } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { AddPanel } from "@/features/content/add-panel";
import { BlockForm } from "@/features/content/block-form";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { DraftNotice } from "@/features/content/draft-notice";
import { ItemForm } from "@/features/content/item-form";
import {
  ITEM_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
} from "@/features/content/labels";
import { ModuleForm } from "@/features/content/module-form";
import { MoveButtons } from "@/features/content/move-buttons";
import { getBlockForEditor, listDraftsUnder } from "@/features/content/queries";
import { StatusControls } from "@/features/content/status-controls";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Editar bloco" };

export default async function EditBlockPage({
  params,
}: {
  params: Promise<{ blockId: string }>;
}) {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const { blockId } = await params;
  if (!z.uuid().safeParse(blockId).success) {
    notFound();
  }
  const [data, drafts] = await Promise.all([
    getBlockForEditor(blockId),
    listDraftsUnder("block", blockId),
  ]);
  if (!data) {
    notFound();
  }
  const { block, path, sequence } = data;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Conteúdo", href: "/content" },
          {
            label: path?.title ?? "Trilha",
            href: `/content/paths/${block.learning_path_id}`,
          },
          { label: block.title },
        ]}
      />
      <PageHeader
        title={block.title}
        description={`Competência: ${block.competency_title}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[block.status]}>
            {STATUS_LABELS[block.status]}
          </Badge>
          <StatusControls
            kind="block"
            id={block.id}
            name={block.title}
            status={block.status}
            drafts={drafts}
          />
        </div>
      </PageHeader>

      <DraftNotice drafts={drafts} status={block.status} noun="deste bloco" />

      <section aria-labelledby="block-sequence" className="flex flex-col gap-3">
        <div>
          <SectionTitle id="block-sequence">Sequência do bloco</SectionTitle>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Módulos de vídeos e entregas, na ordem em que o membro vê. Em geral:
            módulo, entrega, módulo, entrega.
          </p>
        </div>
        {sequence.length === 0 ? (
          <EmptyState
            title="Bloco vazio"
            description="Adicione um módulo de vídeos ou uma entrega."
          />
        ) : (
          <Card flush>
            <ol className="divide-y divide-border">
              {sequence.map((entry, index) => {
                const isModule = entry.kind === "module";
                const href = isModule
                  ? `/content/modules/${entry.id}`
                  : `/content/items/${entry.id}`;
                const detail = isModule
                  ? `Módulo de vídeos · ${entry.video_count} ${entry.video_count === 1 ? "vídeo" : "vídeos"}`
                  : ITEM_TYPE_LABELS[entry.item_type];
                const Icon = isModule ? PlaySquare : FileCheck;
                return (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <Icon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted"
                      />
                      <div className="min-w-0">
                        <Link
                          href={href}
                          className="text-sm font-semibold text-ink hover:underline"
                        >
                          {entry.title}
                        </Link>
                        <p className="truncate text-ui text-muted">{detail}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone={STATUS_TONES[entry.status]}>
                        {STATUS_LABELS[entry.status]}
                      </Badge>
                      <MoveButtons
                        kind={entry.kind}
                        id={entry.id}
                        name={entry.title}
                        isFirst={index === 0}
                        isLast={index === sequence.length - 1}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        )}
        <AddPanel label="Novo módulo de vídeos">
          <ModuleForm blockId={block.id} />
        </AddPanel>
        <AddPanel label="Nova entrega">
          <ItemForm mode={{ kind: "delivery", blockId: block.id }} />
        </AddPanel>
      </section>

      <section aria-labelledby="block-data" className="flex flex-col gap-3">
        <SectionTitle id="block-data">
          Dados do bloco e competência
        </SectionTitle>
        <Card className="max-w-2xl">
          <BlockForm block={block} />
        </Card>
      </section>
    </div>
  );
}

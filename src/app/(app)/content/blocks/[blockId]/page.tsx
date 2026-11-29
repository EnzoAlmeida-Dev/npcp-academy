import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { BlockForm } from "@/features/content/block-form";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { STATUS_LABELS, STATUS_TONES } from "@/features/content/labels";
import { getBlockForEditor } from "@/features/content/queries";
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
  const data = await getBlockForEditor(blockId);
  if (!data) {
    notFound();
  }
  const { block, path } = data;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Conteúdo", href: "/content" },
          { label: path?.title ?? "Trilha", href: `/content/paths/${block.learning_path_id}` },
          { label: block.title },
        ]}
      />
      <PageHeader title={block.title} description={`Competência: ${block.competency_title}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[block.status]}>
            {STATUS_LABELS[block.status]}
          </Badge>
          <StatusControls
            kind="block"
            id={block.id}
            name={block.title}
            status={block.status}
          />
        </div>
      </PageHeader>

      <section aria-labelledby="block-data" className="flex flex-col gap-3">
        <SectionTitle id="block-data">Dados do bloco e competência</SectionTitle>
        <Card className="max-w-2xl">
          <BlockForm block={block} />
        </Card>
      </section>
    </div>
  );
}

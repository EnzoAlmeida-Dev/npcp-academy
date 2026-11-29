import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { ItemForm } from "@/features/content/item-form";
import {
  ITEM_TYPE_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
} from "@/features/content/labels";
import { getItemForEditor } from "@/features/content/queries";
import { StatusControls } from "@/features/content/status-controls";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Editar item" };

export default async function EditItemPage({
  params,
}: {
  params: Promise<{ itemId: string }>;
}) {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const { itemId } = await params;
  if (!z.uuid().safeParse(itemId).success) {
    notFound();
  }
  const data = await getItemForEditor(itemId);
  if (!data) {
    notFound();
  }
  const { item, block, module: mod, path } = data;

  const trail = [
    { label: "Conteúdo", href: "/content" },
    ...(path ? [{ label: path.title, href: `/content/paths/${path.id}` }] : []),
    ...(block
      ? [
          {
            label: block.learning_paths?.title ?? "Trilha",
            href: `/content/paths/${block.learning_path_id}`,
          },
          { label: block.title, href: `/content/blocks/${block.id}` },
        ]
      : []),
    ...(mod ? [{ label: mod.title, href: `/content/modules/${mod.id}` }] : []),
    { label: item.title },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={trail} />
      <PageHeader title={item.title} description={ITEM_TYPE_LABELS[item.item_type]}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[item.status]}>
            {STATUS_LABELS[item.status]}
          </Badge>
          <StatusControls
            kind="item"
            id={item.id}
            name={item.title}
            status={item.status}
          />
        </div>
      </PageHeader>

      <Card className="max-w-2xl">
        <ItemForm mode={{ kind: "edit", item }} />
      </Card>
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { STATUS_LABELS, STATUS_TONES } from "@/features/content/labels";
import { PathForm } from "@/features/content/path-form";
import { PrerequisitesEditor } from "@/features/content/prerequisites-editor";
import { getPathForEditor, listPathsForEditor } from "@/features/content/queries";
import { StatusControls } from "@/features/content/status-controls";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Editar trilha" };

export default async function EditPathPage({
  params,
}: {
  params: Promise<{ pathId: string }>;
}) {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const { pathId } = await params;
  if (!z.uuid().safeParse(pathId).success) {
    notFound();
  }
  const [data, allPaths] = await Promise.all([
    getPathForEditor(pathId),
    listPathsForEditor(),
  ]);
  if (!data) {
    notFound();
  }
  const { path, prerequisites } = data;

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[{ label: "Conteúdo", href: "/content" }, { label: path.title }]}
      />
      <PageHeader title={path.title} description={`/${path.slug}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[path.status]}>{STATUS_LABELS[path.status]}</Badge>
          <StatusControls
            kind="path"
            id={path.id}
            name={path.title}
            status={path.status}
          />
        </div>
      </PageHeader>

      <section aria-labelledby="path-data" className="flex flex-col gap-3">
        <SectionTitle id="path-data">Dados da trilha</SectionTitle>
        <Card className="max-w-2xl">
          <PathForm path={path} />
        </Card>
      </section>

      <section aria-labelledby="path-prerequisites" className="flex flex-col gap-3">
        <SectionTitle id="path-prerequisites">Pré-requisitos</SectionTitle>
        <Card className="max-w-2xl">
          <PrerequisitesEditor
            pathId={path.id}
            prerequisites={prerequisites}
            otherPaths={allPaths
              .filter((p) => p.id !== path.id)
              .map((p) => ({ id: p.id, title: p.title }))}
          />
        </Card>
      </section>
    </div>
  );
}

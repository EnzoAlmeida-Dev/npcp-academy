import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { PathForm } from "@/features/content/path-form";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Nova trilha" };

export default async function NewPathPage() {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[{ label: "Conteúdo", href: "/content" }, { label: "Nova trilha" }]}
      />
      <PageHeader
        title="Nova trilha"
        description="A trilha começa como rascunho. Depois de criar, adicione blocos, pré-requisitos e a entrega geral."
      />
      <Card className="max-w-2xl">
        <PathForm />
      </Card>
    </div>
  );
}

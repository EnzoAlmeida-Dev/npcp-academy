import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { todayInSaoPaulo } from "@/features/events/dates";
import { EventNotice } from "@/features/learning/components";
import { getCatalog } from "@/features/learning/queries";

export const metadata: Metadata = { title: "Trilhas" };

export default async function PathsPage() {
  const catalog = await getCatalog();
  const today = todayInSaoPaulo();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Trilhas"
        description="Trilhas disponíveis para o seu vínculo. Todos os blocos de uma trilha liberada podem ser feitos em qualquer ordem."
      />

      {catalog.length === 0 ? (
        <EmptyState
          title="Nenhuma trilha disponível"
          description="Quando uma trilha for publicada para o seu vínculo, ela aparece aqui."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {catalog.map((path) => (
            <li key={path.id}>
              <Card className="flex h-full flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-heading text-base font-semibold tracking-tight text-ink">
                    {path.accessible ? (
                      <Link
                        href={`/paths/${path.id}`}
                        className="hover:underline"
                      >
                        {path.title}
                      </Link>
                    ) : (
                      path.title
                    )}
                  </h2>
                  {path.accessible ? null : (
                    <Badge tone="warning">
                      <Lock aria-hidden="true" className="size-3" />
                      Bloqueada
                    </Badge>
                  )}
                </div>
                {path.description ? (
                  <p className="line-clamp-3 text-sm text-muted">
                    {path.description}
                  </p>
                ) : null}
                {path.accessible ? null : (
                  <p className="text-ui text-ink">
                    Conclua antes: {path.missing_prerequisites.join(", ")}.
                  </p>
                )}
                {path.event ? (
                  <EventNotice event={path.event} today={today} />
                ) : null}
                {path.accessible ? (
                  <Link
                    href={`/paths/${path.id}`}
                    className="mt-auto inline-flex items-center gap-1 self-start pt-1 text-sm font-semibold text-secondary hover:text-primary"
                  >
                    Ver trilha
                    <ChevronRight aria-hidden="true" className="size-4" />
                    <span className="sr-only"> {path.title}</span>
                  </Link>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

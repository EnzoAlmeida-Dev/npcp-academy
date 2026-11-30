import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Flag, Lock, Target } from "lucide-react";
import { z } from "zod";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { StatusPanel } from "@/components/ui/status-panel";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { todayInSaoPaulo } from "@/features/events/dates";
import { DueText, EventNotice } from "@/features/learning/components";
import { dueFor } from "@/features/learning/deadlines";
import { getPathForMember } from "@/features/learning/queries";

export const metadata: Metadata = { title: "Trilha" };

export default async function PathPage({
  params,
}: {
  params: Promise<{ pathId: string }>;
}) {
  const { pathId } = await params;
  if (!z.uuid().safeParse(pathId).success) {
    notFound();
  }
  const data = await getPathForMember(pathId);
  if (!data) {
    notFound();
  }
  const { entry, event, blocks, final } = data;
  const today = todayInSaoPaulo();

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[{ label: "Trilhas", href: "/paths" }, { label: entry.title }]}
      />

      {!entry.accessible ? (
        <Card>
          <StatusPanel
            tone="warning"
            title={entry.title}
            message={`Esta trilha libera depois que você concluir: ${entry.missing_prerequisites.join(", ")}.`}
          >
            <Link
              href="/paths"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary"
            >
              <Lock aria-hidden="true" className="size-4" />
              Voltar às trilhas
            </Link>
          </StatusPanel>
        </Card>
      ) : (
        <>
          <PageHeader
            title={entry.title}
            description={entry.description || undefined}
          />
          {event ? <EventNotice event={event} today={today} /> : null}

          <section
            aria-labelledby="path-blocks"
            className="flex flex-col gap-3"
          >
            <div>
              <SectionTitle id="path-blocks">Blocos</SectionTitle>
              <p className="mt-1 text-sm text-muted">
                Todos liberados, em qualquer ordem. Concluir um bloco dá a
                competência dele.
              </p>
            </div>
            {blocks.length === 0 ? (
              <EmptyState
                title="Nenhum bloco publicado"
                description="Os blocos desta trilha aparecem aqui quando forem publicados."
              />
            ) : (
              <ol className="grid gap-3">
                {blocks.map((block, index) => (
                  <li key={block.id}>
                    <Link
                      href={`/paths/${pathId}/blocks/${block.id}`}
                      className="group flex items-center gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-colors duration-150 hover:border-border-strong hover:bg-sheet"
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border-strong font-heading text-ui font-semibold text-ink">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-ink">
                          {block.title}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-ui text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Target aria-hidden="true" className="size-3.5" />
                            {block.competency_title}
                          </span>
                          <DueText due={dueFor(event, block.id)} />
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {final ? (
            <section
              aria-labelledby="path-final"
              className="flex flex-col gap-3"
            >
              <div>
                <SectionTitle id="path-final">
                  Entrega geral da trilha
                </SectionTitle>
                <p className="mt-1 text-sm text-muted">
                  Projeto feito em paralelo aos blocos. Faz parte da conclusão
                  da trilha.
                </p>
              </div>
              <Link
                href={`/paths/${pathId}/items/${final.id}`}
                className="group flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-card transition-colors duration-150 hover:border-border-strong hover:bg-sheet"
              >
                <Flag
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted"
                />
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">
                  {final.title}
                </span>
                {event ? (
                  <DueText due={{ day: event.ends_on, own: false }} />
                ) : null}
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted"
                />
              </Link>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

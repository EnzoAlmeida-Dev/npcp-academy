import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, FileCheck, PlayCircle, Target } from "lucide-react";
import { z } from "zod";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { ITEM_TYPE_LABELS } from "@/features/content/labels";
import { DueText } from "@/features/learning/components";
import { dueFor } from "@/features/learning/deadlines";
import { getBlockForMember } from "@/features/learning/queries";

export const metadata: Metadata = { title: "Bloco" };

const rowClass =
  "group flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-sheet";

export default async function BlockPage({
  params,
}: {
  params: Promise<{ pathId: string; blockId: string }>;
}) {
  const { pathId, blockId } = await params;
  if (
    !z.uuid().safeParse(pathId).success ||
    !z.uuid().safeParse(blockId).success
  ) {
    notFound();
  }
  const data = await getBlockForMember(pathId, blockId);
  if (!data) {
    notFound();
  }
  const { entry, event, block, sequence } = data;
  const due = dueFor(event, block.id);

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Trilhas", href: "/paths" },
          { label: entry.title, href: `/paths/${pathId}` },
          { label: block.title },
        ]}
      />
      <PageHeader
        title={block.title}
        description={block.description || undefined}
      >
        <DueText due={due} />
      </PageHeader>

      <Card className="flex gap-3">
        <Target
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-primary"
        />
        <div>
          <p className="text-ui text-muted">Competência deste bloco</p>
          <p className="font-heading text-base font-semibold text-ink">
            {block.competency_title}
          </p>
          {block.competency_description ? (
            <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-muted">
              {block.competency_description}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-muted">
            Você conquista esta competência, que vira um título do seu perfil,
            ao concluir todas as atividades do bloco.
          </p>
        </div>
      </Card>

      <section aria-labelledby="block-sequence" className="flex flex-col gap-3">
        <SectionTitle id="block-sequence">Conteúdo do bloco</SectionTitle>
        {sequence.length === 0 ? (
          <EmptyState
            title="Nada publicado ainda"
            description="Os vídeos e as entregas deste bloco aparecem aqui quando forem publicados."
          />
        ) : (
          <ol className="flex flex-col gap-3">
            {sequence.map((entryItem) =>
              entryItem.kind === "module" ? (
                <li key={entryItem.id}>
                  <Card flush>
                    <div className="border-b border-border px-4 py-3">
                      <p className="text-xs text-muted">Módulo de vídeos</p>
                      <h3 className="font-heading text-sm font-semibold text-ink">
                        {entryItem.title}
                      </h3>
                      {entryItem.description ? (
                        <p className="mt-0.5 whitespace-pre-line text-ui text-muted">
                          {entryItem.description}
                        </p>
                      ) : null}
                    </div>
                    {entryItem.videos.length === 0 ? (
                      <p className="px-4 py-3 text-ui text-muted">
                        Nenhum vídeo publicado neste módulo.
                      </p>
                    ) : (
                      <ol className="divide-y divide-border">
                        {entryItem.videos.map((video) => (
                          <li key={video.id}>
                            <Link
                              href={`/paths/${pathId}/items/${video.id}`}
                              className={rowClass}
                            >
                              <PlayCircle
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted"
                              />
                              <span className="min-w-0 flex-1 text-sm text-ink">
                                {video.title}
                              </span>
                              <ChevronRight
                                aria-hidden="true"
                                className="size-4 shrink-0 text-muted"
                              />
                            </Link>
                          </li>
                        ))}
                      </ol>
                    )}
                  </Card>
                </li>
              ) : (
                <li key={entryItem.id}>
                  <Card flush>
                    <Link
                      href={`/paths/${pathId}/items/${entryItem.id}`}
                      className={rowClass}
                    >
                      <FileCheck
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-muted">
                          {ITEM_TYPE_LABELS[entryItem.item_type]}
                        </span>
                        <span className="block text-sm font-semibold text-ink">
                          {entryItem.title}
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted"
                      />
                    </Link>
                  </Card>
                </li>
              ),
            )}
          </ol>
        )}
      </section>
    </div>
  );
}

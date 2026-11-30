import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { z } from "zod";

import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { ITEM_TYPE_LABELS } from "@/features/content/labels";
import {
  DueText,
  ExternalLinkButton,
  Prose,
  VideoPlayer,
} from "@/features/learning/components";
import { dueFor } from "@/features/learning/deadlines";
import { getItemForMember } from "@/features/learning/queries";

export const metadata: Metadata = { title: "Atividade" };

export default async function ItemPage({
  params,
}: {
  params: Promise<{ pathId: string; itemId: string }>;
}) {
  const { pathId, itemId } = await params;
  if (
    !z.uuid().safeParse(pathId).success ||
    !z.uuid().safeParse(itemId).success
  ) {
    notFound();
  }
  const data = await getItemForMember(pathId, itemId);
  if (!data) {
    notFound();
  }
  const { entry, event, item, block, module: mod } = data;
  const isVideo = item.item_type === "video";
  const due = block
    ? dueFor(event, block.id)
    : event
      ? { day: event.ends_on, own: false }
      : null;

  const subtitle = [ITEM_TYPE_LABELS[item.item_type], mod?.title]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Trilhas", href: "/paths" },
          { label: entry.title, href: `/paths/${pathId}` },
          ...(block
            ? [
                {
                  label: block.title,
                  href: `/paths/${pathId}/blocks/${block.id}`,
                },
              ]
            : []),
          { label: item.title },
        ]}
      />
      <PageHeader title={item.title} description={subtitle}>
        {isVideo ? null : <DueText due={due} />}
      </PageHeader>

      {isVideo && item.url ? (
        <div className="flex max-w-4xl flex-col gap-4">
          <VideoPlayer url={item.url} title={item.title} />
          {item.instructions ? <Prose>{item.instructions}</Prose> : null}
        </div>
      ) : (
        <div className="flex max-w-3xl flex-col gap-4">
          {item.instructions ? (
            <Card>
              <SectionTitle>Enunciado</SectionTitle>
              <div className="mt-3">
                <Prose>{item.instructions}</Prose>
              </div>
            </Card>
          ) : null}
          {item.url ? (
            <Card>
              <SectionTitle>Material de apoio</SectionTitle>
              <div className="mt-3">
                <ExternalLinkButton href={item.url}>
                  {item.url}
                </ExternalLinkButton>
              </div>
            </Card>
          ) : null}
          {item.approval_criteria ? (
            <Card>
              <SectionTitle>Critérios de aprovação</SectionTitle>
              <p className="mt-1 text-ui text-muted">
                O que o responsável técnico confere.
              </p>
              <div className="mt-3">
                <Prose>{item.approval_criteria}</Prose>
              </div>
            </Card>
          ) : null}
          <p className="flex items-start gap-2 text-ui text-muted">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />O
            envio de respostas e a revisão por um responsável técnico chegam em
            uma próxima etapa da plataforma.
          </p>
        </div>
      )}
    </div>
  );
}

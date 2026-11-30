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
import { BlockForm } from "@/features/content/block-form";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { DraftNotice } from "@/features/content/draft-notice";
import { ItemForm } from "@/features/content/item-form";
import { STATUS_LABELS, STATUS_TONES } from "@/features/content/labels";
import { MoveButtons } from "@/features/content/move-buttons";
import { PathForm } from "@/features/content/path-form";
import { PrerequisitesEditor } from "@/features/content/prerequisites-editor";
import {
  getPathForEditor,
  listDraftsUnder,
  listPathsForEditor,
} from "@/features/content/queries";
import { StatusControls } from "@/features/content/status-controls";
import {
  EVENT_STATUS_LABELS,
  EVENT_STATUS_TONES,
  eventStatus,
  formatDay,
  todayInSaoPaulo,
} from "@/features/events/dates";
import { EventForm } from "@/features/events/event-form";
import { listEventsForPath } from "@/features/events/queries";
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
  const [data, allPaths, events, drafts] = await Promise.all([
    getPathForEditor(pathId),
    listPathsForEditor(),
    listEventsForPath(pathId),
    listDraftsUnder("path", pathId),
  ]);
  if (!data) {
    notFound();
  }
  const { path, blocks, prerequisites, finals } = data;
  const today = todayInSaoPaulo();

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[{ label: "Conteúdo", href: "/content" }, { label: path.title }]}
      />
      <PageHeader title={path.title} description={`/${path.slug}`}>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[path.status]}>
            {STATUS_LABELS[path.status]}
          </Badge>
          {path.status === "published" ? (
            <Link
              href={`/paths/${path.id}`}
              className="text-ui font-semibold text-secondary hover:text-primary"
            >
              Ver como membro
            </Link>
          ) : null}
          <StatusControls
            kind="path"
            id={path.id}
            name={path.title}
            status={path.status}
            drafts={drafts}
          />
        </div>
      </PageHeader>

      <DraftNotice drafts={drafts} status={path.status} noun="desta trilha" />

      <section aria-labelledby="path-data" className="flex flex-col gap-3">
        <SectionTitle id="path-data">Dados da trilha</SectionTitle>
        <Card className="max-w-2xl">
          <PathForm path={path} />
        </Card>
      </section>

      <section aria-labelledby="path-blocks" className="flex flex-col gap-3">
        <SectionTitle id="path-blocks">Blocos</SectionTitle>
        {blocks.length === 0 ? (
          <EmptyState
            title="Nenhum bloco"
            description="Cada bloco tem a sua competência, módulos de vídeos e entregas."
          />
        ) : (
          <Card flush>
            <ol className="divide-y divide-border">
              {blocks.map((block, index) => (
                <li
                  key={block.id}
                  className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/content/blocks/${block.id}`}
                      className="text-sm font-semibold text-ink hover:underline"
                    >
                      {index + 1}. {block.title}
                    </Link>
                    <p className="truncate text-ui text-muted">
                      Competência: {block.competency_title}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={STATUS_TONES[block.status]}>
                      {STATUS_LABELS[block.status]}
                    </Badge>
                    <MoveButtons
                      kind="block"
                      id={block.id}
                      name={block.title}
                      isFirst={index === 0}
                      isLast={index === blocks.length - 1}
                    />
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
        <AddPanel label="Novo bloco">
          <BlockForm pathId={path.id} />
        </AddPanel>
      </section>

      <section aria-labelledby="path-final" className="flex flex-col gap-3">
        <div>
          <SectionTitle id="path-final">Entrega geral da trilha</SectionTitle>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Uma entrega ativa por trilha, revisada como as demais. Para trocar,
            arquive a atual.
          </p>
        </div>
        {finals.length > 0 ? (
          <Card flush>
            <ul className="divide-y divide-border">
              {finals.map((final) => (
                <li
                  key={final.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet"
                >
                  <Link
                    href={`/content/items/${final.id}`}
                    className="text-sm font-semibold text-ink hover:underline"
                  >
                    {final.title}
                  </Link>
                  <Badge tone={STATUS_TONES[final.status]}>
                    {STATUS_LABELS[final.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        {finals.some((final) => final.status !== "archived") ? null : (
          <AddPanel label="Definir entrega geral">
            <ItemForm mode={{ kind: "path_final", pathId: path.id }} />
          </AddPanel>
        )}
      </section>

      <section aria-labelledby="path-events" className="flex flex-col gap-3">
        <div>
          <SectionTitle id="path-events">
            Eventos de acompanhamento
          </SectionTitle>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Agrupam pessoas para medir conclusão e prazos, como uma turma ou uma
            capacitação para um projeto. Não limitam quem pode fazer a trilha.
          </p>
        </div>
        {events.length > 0 ? (
          <Card flush>
            <ul className="divide-y divide-border">
              {events.map((event) => {
                const status = eventStatus(event, today);
                return (
                  <li
                    key={event.id}
                    className="flex flex-col gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-sheet sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/content/events/${event.id}`}
                        className="text-sm font-semibold text-ink hover:underline"
                      >
                        {event.name}
                      </Link>
                      <p className="truncate text-ui text-muted">
                        {formatDay(event.starts_on)} a{" "}
                        {formatDay(event.ends_on)} · {event.member_count}{" "}
                        {event.member_count === 1 ? "pessoa" : "pessoas"}
                      </p>
                    </div>
                    <Badge tone={EVENT_STATUS_TONES[status]}>
                      {EVENT_STATUS_LABELS[status]}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}
        {path.status === "published" ? (
          <AddPanel label="Novo evento">
            <EventForm pathId={path.id} />
          </AddPanel>
        ) : (
          <p className="text-sm text-muted">
            {path.status === "draft"
              ? "Publique a trilha para criar eventos."
              : "Trilha arquivada: os eventos anteriores continuam acessíveis, mas não é possível criar novos."}
          </p>
        )}
      </section>

      <section
        aria-labelledby="path-prerequisites"
        className="flex flex-col gap-3"
      >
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

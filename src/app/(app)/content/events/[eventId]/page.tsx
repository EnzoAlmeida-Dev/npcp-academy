import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { SectionTitle } from "@/components/ui/section-title";
import { Breadcrumbs } from "@/features/content/breadcrumbs";
import { BlockDeadlines } from "@/features/events/block-deadlines";
import {
  canCloseEvent,
  canDeleteEvent,
  EVENT_STATUS_LABELS,
  EVENT_STATUS_TONES,
  eventStatus,
  formatDay,
  todayInSaoPaulo,
} from "@/features/events/dates";
import { EventControls } from "@/features/events/event-controls";
import { EventForm } from "@/features/events/event-form";
import { EventPeople } from "@/features/events/event-people";
import { getEventForEditor } from "@/features/events/queries";
import { requireRole } from "@/lib/auth/authorize";

export const metadata: Metadata = { title: "Evento de acompanhamento" };

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  if (!(await requireRole("reviewer"))) {
    return (
      <p role="alert" className="text-sm text-danger">
        Sem permissão para acessar esta página.
      </p>
    );
  }

  const { eventId } = await params;
  if (!z.uuid().safeParse(eventId).success) {
    notFound();
  }
  const data = await getEventForEditor(eventId);
  if (!data) {
    notFound();
  }
  const { event, path, blocks, dues, people } = data;
  const today = todayInSaoPaulo();
  const status = eventStatus(event, today);

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: "Conteúdo", href: "/content" },
          {
            label: path?.title ?? "Trilha",
            href: `/content/paths/${event.learning_path_id}`,
          },
          { label: event.name },
        ]}
      />
      <PageHeader
        title={event.name}
        description={`Evento de acompanhamento · ${formatDay(event.starts_on)} a ${formatDay(event.ends_on)}${
          event.closed_on ? ` · encerrado em ${formatDay(event.closed_on)}` : ""
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={EVENT_STATUS_TONES[status]}>
            {EVENT_STATUS_LABELS[status]}
          </Badge>
          <EventControls
            id={event.id}
            name={event.name}
            canClose={canCloseEvent(event, today)}
            canReopen={event.closed_on !== null}
            canDelete={canDeleteEvent(event, today)}
          />
        </div>
      </PageHeader>

      <p className="max-w-prose text-sm text-muted">
        O evento serve para acompanhar a turma: conclusão, prazos e quem está
        fazendo. Ele não limita quem pode fazer a trilha.
      </p>

      <section aria-labelledby="event-people" className="flex flex-col gap-3">
        <SectionTitle id="event-people">Pessoas designadas</SectionTitle>
        <Card className="max-w-3xl">
          <EventPeople eventId={event.id} people={people} />
        </Card>
      </section>

      <section
        aria-labelledby="event-deadlines"
        className="flex flex-col gap-3"
      >
        <div>
          <SectionTitle id="event-deadlines">Prazos por bloco</SectionTitle>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Opcionais. Sem prazo próprio, o bloco segue a conclusão do evento. O
            atraso só sinaliza: o envio continua aberto e o XP não muda.
          </p>
        </div>
        <Card flush className="max-w-3xl">
          <BlockDeadlines
            eventId={event.id}
            blocks={blocks.map((b) => ({ id: b.id, title: b.title }))}
            dues={Object.fromEntries(dues)}
            startsOn={event.starts_on}
            endsOn={event.ends_on}
          />
        </Card>
      </section>

      <section aria-labelledby="event-data" className="flex flex-col gap-3">
        <SectionTitle id="event-data">Dados do evento</SectionTitle>
        <Card className="max-w-2xl">
          <EventForm event={event} />
        </Card>
      </section>
    </div>
  );
}

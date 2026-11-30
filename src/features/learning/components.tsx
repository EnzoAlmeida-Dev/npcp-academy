import { CalendarClock, ExternalLink } from "lucide-react";

import { formatDay } from "@/features/events/dates";

import type { MemberEvent } from "./deadlines";
import { youtubeEmbedUrl } from "./youtube";

/** Evento de acompanhamento da pessoa, quando houver (D50, D59). */
export function EventNotice({
  event,
  today,
}: {
  event: MemberEvent;
  today: string;
}) {
  const started = today >= event.starts_on;
  return (
    <p className="flex items-start gap-2 text-ui text-muted">
      <CalendarClock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="text-ink">{event.name}</span>
        {started
          ? ` · prazo da trilha: ${formatDay(event.ends_on)}`
          : ` · começa em ${formatDay(event.starts_on)}, prazo ${formatDay(event.ends_on)}`}
      </span>
    </p>
  );
}

export function DueText({
  due,
}: {
  due: { day: string; own: boolean } | null;
}) {
  if (!due) {
    return null;
  }
  return (
    <span className="inline-flex items-center gap-1 text-ui text-muted">
      <CalendarClock aria-hidden="true" className="size-3.5" />
      Prazo {formatDay(due.day)}
    </span>
  );
}

/** Texto do autor, preservando quebras de linha. */
export function Prose({ children }: { children: string }) {
  return (
    <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-ink">
      {children}
    </p>
  );
}

export function ExternalLinkButton({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 break-all text-sm text-secondary underline underline-offset-2 transition-colors duration-150 hover:text-primary"
    >
      {children}
      <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}

/** Player do YouTube na pagina; outros sites abrem em nova aba (D62). */
export function VideoPlayer({ url, title }: { url: string; title: string }) {
  const embed = youtubeEmbedUrl(url);
  if (!embed) {
    return (
      <div className="rounded-card border border-border bg-surface p-6">
        <p className="mb-3 text-sm text-muted">
          Este vídeo fica em outro site.
        </p>
        <ExternalLinkButton href={url}>Abrir o vídeo</ExternalLinkButton>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="aspect-video w-full overflow-hidden rounded-card border border-border bg-ink shadow-card">
        <iframe
          src={embed}
          title={title}
          className="size-full"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      <ExternalLinkButton href={url}>Abrir no YouTube</ExternalLinkButton>
    </div>
  );
}

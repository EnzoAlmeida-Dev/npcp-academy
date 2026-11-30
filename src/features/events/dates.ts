import type { BadgeTone } from "@/components/ui/badge";

/** Datas de evento sao dias (AAAA-MM-DD), contados no horario de Brasilia (D60). */
const TIME_ZONE = "America/Sao_Paulo";

const isoDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "Hoje" em Brasilia, igual a `today_sao_paulo()` do banco. */
export function todayInSaoPaulo(now: Date = new Date()): string {
  return isoDay.format(now);
}

/** dd/mm/aaaa sem converter fuso: o dia gravado e o dia exibido. */
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-");
  return `${date}/${month}/${year}`;
}

export type EventStatus = "scheduled" | "active" | "ended" | "closed";

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  scheduled: "Agendado",
  active: "Em andamento",
  ended: "Concluído",
  closed: "Encerrado",
};

export const EVENT_STATUS_TONES: Record<EventStatus, BadgeTone> = {
  scheduled: "info",
  active: "success",
  ended: "neutral",
  closed: "neutral",
};

type EventDays = {
  starts_on: string;
  ends_on: string;
  closed_on: string | null;
};

/** Situacao do evento no dia informado. Datas ISO comparam como texto. */
export function eventStatus(event: EventDays, today: string): EventStatus {
  if (event.closed_on) {
    return "closed";
  }
  if (today < event.starts_on) {
    return "scheduled";
  }
  return today > event.ends_on ? "ended" : "active";
}

/** Apagar so antes do inicio; depois, o evento e encerrado (D60). */
export function canDeleteEvent(event: EventDays, today: string): boolean {
  return today < event.starts_on;
}

export function canCloseEvent(event: EventDays, today: string): boolean {
  return event.closed_on === null && today >= event.starts_on;
}

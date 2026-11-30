import { describe, expect, it } from "vitest";

import {
  canCloseEvent,
  canDeleteEvent,
  eventStatus,
  formatDay,
  todayInSaoPaulo,
} from "./dates";
import { eventErrorMessage, eventFieldMessage } from "./errors";
import { eventSchema } from "./schemas";

describe("todayInSaoPaulo", () => {
  it("usa o dia de Brasilia na virada do dia em UTC", () => {
    // 01:30 UTC de 2 de dezembro ainda e 22:30 de 1 de dezembro em Brasilia.
    expect(todayInSaoPaulo(new Date("2026-12-02T01:30:00Z"))).toBe(
      "2026-12-01",
    );
    expect(todayInSaoPaulo(new Date("2026-12-02T03:00:00Z"))).toBe(
      "2026-12-02",
    );
  });
});

describe("formatDay", () => {
  it("mostra o dia gravado, sem deslocar pelo fuso", () => {
    expect(formatDay("2027-01-01")).toBe("01/01/2027");
  });
});

describe("eventStatus", () => {
  const event = {
    starts_on: "2026-12-10",
    ends_on: "2026-12-20",
    closed_on: null,
  };

  it("segue o periodo, com inicio e conclusao inclusivos", () => {
    expect(eventStatus(event, "2026-12-09")).toBe("scheduled");
    expect(eventStatus(event, "2026-12-10")).toBe("active");
    expect(eventStatus(event, "2026-12-20")).toBe("active");
    expect(eventStatus(event, "2026-12-21")).toBe("ended");
  });

  it("encerrado vale sobre as datas", () => {
    expect(
      eventStatus({ ...event, closed_on: "2026-12-15" }, "2026-12-12"),
    ).toBe("closed");
  });

  it("apaga so antes do inicio e encerra so depois", () => {
    expect(canDeleteEvent(event, "2026-12-09")).toBe(true);
    expect(canDeleteEvent(event, "2026-12-10")).toBe(false);
    expect(canCloseEvent(event, "2026-12-09")).toBe(false);
    expect(canCloseEvent(event, "2026-12-10")).toBe(true);
    expect(
      canCloseEvent({ ...event, closed_on: "2026-12-11" }, "2026-12-12"),
    ).toBe(false);
  });
});

describe("eventSchema", () => {
  it("exige conclusao depois do inicio e datas validas", () => {
    const base = {
      name: "Turma 2027.1",
      starts_on: "2027-02-01",
      ends_on: "2027-06-30",
    };
    expect(eventSchema.safeParse(base).success).toBe(true);
    expect(
      eventSchema.safeParse({ ...base, ends_on: "2027-02-01" }).success,
    ).toBe(false);
    expect(
      eventSchema.safeParse({ ...base, starts_on: "01/02/2027" }).success,
    ).toBe(false);
    expect(eventSchema.safeParse({ ...base, name: " " }).success).toBe(false);
  });
});

describe("eventErrorMessage", () => {
  it("traduz os erros do banco", () => {
    expect(eventErrorMessage({ message: "event_member_overlap" })).toMatch(
      /outro evento/,
    );
    expect(
      eventErrorMessage({
        message: 'violates check constraint "path_events_dates"',
      }),
    ).toMatch(/posterior/);
    expect(eventErrorMessage({ code: "42501", message: "x" })).toMatch(
      /permissão/,
    );
    expect(eventErrorMessage("algo")).toBe("Não foi possível concluir a ação.");
    expect(eventFieldMessage("ends_on")).toMatch(/posterior/);
  });
});

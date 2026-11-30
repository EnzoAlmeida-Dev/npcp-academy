/** Prazos do evento da pessoa (D50): o do bloco, se houver, senao o do evento. */

export type MemberEvent = {
  event_id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  dues: Record<string, string>;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Converte o JSON do banco ({ block_id: "AAAA-MM-DD" }) descartando o que nao for dia. */
export function parseBlockDues(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && DAY.test(entry[1]),
    ),
  );
}

export function dueFor(
  event: Pick<MemberEvent, "ends_on" | "dues"> | null,
  blockId: string,
): { day: string; own: boolean } | null {
  if (!event) {
    return null;
  }
  const own = event.dues[blockId];
  return own ? { day: own, own: true } : { day: event.ends_on, own: false };
}

/** Elemento de uma sequência ordenada (trilhas, blocos, módulos e entregas, vídeos). */
export type OrderEntry<K extends string = string> = {
  id: string;
  kind: K;
  sort_order: number;
  created_at: string;
};

export type OrderUpdate<K extends string = string> = {
  id: string;
  kind: K;
  sort_order: number;
};

export const ORDER_STEP = 10;

/** Ordem de exibição: sort_order e, no empate, a data de criação. */
export function sortSequence<
  T extends { id: string; sort_order: number; created_at: string },
>(entries: readonly T[]): T[] {
  return [...entries].sort(
    (a, b) =>
      a.sort_order - b.sort_order ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id),
  );
}

/** Posição para um novo elemento: depois do último. */
export function nextSortOrder(entries: readonly { sort_order: number }[]): number {
  return entries.reduce((max, e) => Math.max(max, e.sort_order), 0) + ORDER_STEP;
}

/**
 * Move um elemento uma posição para cima ou para baixo e renumera a sequência
 * de 10 em 10. Retorna só o que mudou; vazio se o movimento não for possível.
 */
export function computeMove<K extends string>(
  entries: readonly OrderEntry<K>[],
  id: string,
  direction: "up" | "down",
): OrderUpdate<K>[] {
  const ordered = sortSequence(entries);
  const index = ordered.findIndex((e) => e.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index === -1 || target < 0 || target >= ordered.length) {
    return [];
  }

  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];

  return ordered.flatMap((entry, position) => {
    const sort_order = (position + 1) * ORDER_STEP;
    return entry.sort_order === sort_order
      ? []
      : [{ id: entry.id, kind: entry.kind, sort_order }];
  });
}

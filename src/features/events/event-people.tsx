"use client";

import { useActionState, useId } from "react";
import { UserMinus } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { initialContentState } from "@/features/content/form-state";
import { MEMBERSHIP_LABELS } from "@/lib/auth/membership";
import { ROLE_LABELS } from "@/lib/auth/roles";

import { addEventMemberAction, removeEventMemberAction } from "./actions";
import type { EventPerson } from "./queries";

function personName(person: EventPerson) {
  return person.display_name ?? person.email ?? "Pessoa";
}

function RemovePerson({
  eventId,
  person,
}: {
  eventId: string;
  person: EventPerson;
}) {
  const [state, formAction, pending] = useActionState(
    removeEventMemberAction,
    initialContentState,
  );
  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="user_id" value={person.user_id} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        <UserMinus aria-hidden="true" className="size-4" />
        Remover<span className="sr-only"> {personName(person)}</span>
      </Button>
      {state.error ? (
        <span role="alert" className="text-xs text-danger">
          {state.error}
        </span>
      ) : null}
    </form>
  );
}

/** Quem esta no evento e o formulario para designar mais pessoas (D60). */
export function EventPeople({
  eventId,
  people,
}: {
  eventId: string;
  people: EventPerson[];
}) {
  const [state, formAction, pending] = useActionState(
    addEventMemberAction,
    initialContentState,
  );
  const selectId = useId();

  const designated = people.filter((p) => p.designated);
  const candidates = people.filter((p) => !p.designated && p.eligible);
  const available = candidates.filter((p) => !p.conflict_event);
  const busy = candidates.filter((p) => p.conflict_event);
  const removedCount = people.filter(
    (p) => !p.designated && p.removed_at,
  ).length;

  return (
    <div className="flex flex-col gap-4">
      {designated.length === 0 ? (
        <p className="text-sm text-muted">Ninguém designado ainda.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {designated.map((person) => (
            <li
              key={person.user_id}
              className="flex flex-wrap items-center justify-between gap-3 px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={personName(person)} />
                <div className="min-w-0">
                  <p className="truncate text-sm text-ink">
                    {personName(person)}
                  </p>
                  <p className="truncate text-ui text-muted">
                    {ROLE_LABELS[person.role]},{" "}
                    {MEMBERSHIP_LABELS[person.membership].toLowerCase()}
                    {person.email ? ` · ${person.email}` : ""}
                  </p>
                </div>
              </div>
              <RemovePerson eventId={eventId} person={person} />
            </li>
          ))}
        </ul>
      )}

      {candidates.length === 0 ? (
        <p className="text-xs text-muted">
          Não há outras contas ativas com acesso a esta trilha para designar.
        </p>
      ) : (
        <form
          action={formAction}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="event_id" value={eventId} />
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor={selectId}>Designar pessoa</Label>
            <Select id={selectId} name="user_id" required defaultValue="">
              <option value="" disabled>
                Escolha uma pessoa
              </option>
              {available.map((person) => (
                <option key={person.user_id} value={person.user_id}>
                  {personName(person)} ({ROLE_LABELS[person.role]})
                </option>
              ))}
              {busy.map((person) => (
                <option key={person.user_id} value={person.user_id} disabled>
                  {personName(person)}: já em {person.conflict_event}
                </option>
              ))}
            </Select>
          </div>
          <Button
            type="submit"
            variant="secondary"
            disabled={pending || available.length === 0}
          >
            {pending ? "Designando..." : "Designar"}
          </Button>
        </form>
      )}
      {state.error ? <FormMessage>{state.error}</FormMessage> : null}
      <p className="text-xs text-muted">
        Aparecem só contas ativas cujo vínculo tem acesso à trilha. Quem já está
        em outro evento desta trilha no mesmo período não pode ser designado.
        {removedCount > 0
          ? ` ${removedCount} ${removedCount === 1 ? "pessoa removida continua" : "pessoas removidas continuam"} no histórico do evento.`
          : ""}
      </p>
    </div>
  );
}

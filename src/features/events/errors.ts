import type { DbError } from "@/features/content/errors";

const MESSAGES: Record<string, string> = {
  name: "O nome deve ter entre 2 e 120 caracteres.",
  starts_on: "Informe uma data de início válida.",
  ends_on: "A data de conclusão deve ser posterior à de início.",
  due_on: "Informe uma data válida para o prazo.",
  not_authorized: "Você não tem permissão para esta ação.",
  not_found: "Evento não encontrado. Ele pode ter sido apagado.",
  invalid_input: "Dados inválidos.",
  event_path_not_published: "Publique a trilha antes de criar eventos.",
  event_start_locked:
    "O evento já começou: a data de início não pode passar para depois de hoje.",
  event_not_started:
    "O evento ainda não começou. Antes do início, ele pode ser apagado.",
  event_already_started:
    "O evento já começou e não pode ser apagado. Encerre-o.",
  event_member_not_eligible:
    "Essa pessoa não pode ser designada: a conta não está ativa ou o vínculo não tem acesso à trilha.",
  event_member_overlap:
    "Essa pessoa já está em outro evento desta trilha no mesmo período.",
  block_due_outside_event:
    "O prazo do bloco precisa ficar entre o início e a conclusão do evento.",
  block_not_in_event_path: "Esse bloco não pertence à trilha do evento.",
};

const CONSTRAINTS: Record<string, string> = {
  path_events_name_length: "name",
  path_events_dates: "ends_on",
};

/** Mensagem do campo invalido no formulario. */
export function eventFieldMessage(field: string | undefined): string {
  return (field && MESSAGES[field]) || MESSAGES.invalid_input;
}

/** Traduz erros do banco (gatilhos e CHECKs) ou codigos da aplicacao. */
export function eventErrorMessage(error: DbError | string): string {
  const message = typeof error === "string" ? error : (error?.message ?? "");
  const code = typeof error === "string" ? undefined : error?.code;

  for (const [constraint, field] of Object.entries(CONSTRAINTS)) {
    if (message.includes(constraint)) {
      return MESSAGES[field];
    }
  }
  const known = Object.keys(MESSAGES).find((key) => message.includes(key));
  if (known) {
    return MESSAGES[known];
  }
  if (code === "42501" || message.includes("row-level security")) {
    return MESSAGES.not_authorized;
  }
  return "Não foi possível concluir a ação.";
}

/** Mensagem por campo, usada na validação do formulário e nos CHECKs do banco. */
export const FIELD_MESSAGES: Record<string, string> = {
  title: "O título deve ter entre 2 e 120 caracteres.",
  slug: "O endereço deve usar só letras minúsculas, números e hífens, com até 80 caracteres.",
  description: "A descrição pode ter até 4.000 caracteres.",
  allowed_memberships: "Escolha ao menos um vínculo com acesso à trilha.",
  competency_title: "O nome da competência deve ter entre 2 e 60 caracteres.",
  competency_description: "A descrição da competência pode ter até 2.000 caracteres.",
  instructions: "O enunciado pode ter até 10.000 caracteres.",
  url: "Informe um link completo, começando com http:// ou https://.",
  approval_criteria: "Os critérios de aprovação devem ter entre 2 e 4.000 caracteres.",
  item_type: "Escolha um tipo de entrega válido.",
};

const MESSAGES: Record<string, string> = {
  not_authorized: "Você não tem permissão para esta ação.",
  not_found: "Conteúdo não encontrado. Ele pode ter sido apagado.",
  invalid_input: "Dados inválidos.",
  slug_taken: "Já existe uma trilha com esse endereço. Escolha outro.",
  block_final_exists:
    "Este bloco já tem uma entrega final ativa. Arquive a atual antes de criar outra.",
  path_final_exists:
    "Esta trilha já tem uma entrega geral ativa. Arquive a atual antes de criar outra.",
  prerequisite_exists: "Esse pré-requisito já está cadastrado para esse vínculo.",
  prerequisite_cycle:
    "Esse pré-requisito criaria um ciclo: a outra trilha já depende desta.",
  prerequisite_self: "Uma trilha não pode ser pré-requisito dela mesma.",
  invalid_status_transition:
    "Essa mudança de status não é permitida. Conteúdo publicado não volta a rascunho.",
  item_type_locked: "O tipo não pode mudar depois que o item foi publicado.",
  module_not_in_block: "O módulo escolhido não pertence a este bloco.",
  only_draft_deletable:
    "Só rascunhos podem ser apagados. Conteúdo publicado deve ser arquivado.",
};

/** Restrições do banco que correspondem a um código de erro ou a um campo. */
const CONSTRAINTS: Record<string, string> = {
  learning_paths_slug_key: "slug_taken",
  items_one_block_final: "block_final_exists",
  items_one_path_final: "path_final_exists",
  learning_path_prerequisites_pkey: "prerequisite_exists",
  learning_path_prerequisites_not_self: "prerequisite_self",
  learning_paths_title_length: "title",
  blocks_title_length: "title",
  modules_title_length: "title",
  items_title_length: "title",
  learning_paths_slug_format: "slug",
  learning_paths_description_length: "description",
  blocks_description_length: "description",
  modules_description_length: "description",
  learning_paths_memberships_not_empty: "allowed_memberships",
  blocks_competency_title_length: "competency_title",
  blocks_competency_description_length: "competency_description",
  items_instructions_length: "instructions",
  items_url_format: "url",
  items_video_url: "url",
  items_approval_criteria: "approval_criteria",
};

export type DbError = { code?: string; message?: string } | null | undefined;

/**
 * Traduz um erro do Supabase (ou um código da própria aplicação) em mensagem
 * para a interface. Erros desconhecidos viram mensagem genérica.
 */
export function contentErrorMessage(error: DbError | string): string {
  const message = typeof error === "string" ? error : (error?.message ?? "");
  const code = typeof error === "string" ? undefined : error?.code;

  for (const [constraint, target] of Object.entries(CONSTRAINTS)) {
    if (message.includes(constraint)) {
      return MESSAGES[target] ?? FIELD_MESSAGES[target];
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

export function fieldErrorMessage(field: string | undefined): string {
  return (field && FIELD_MESSAGES[field]) || MESSAGES.invalid_input;
}

/** Estado dos formulários de conteúdo: erro, sucesso e o que foi digitado. */
export type ContentFormState = {
  error?: string;
  success?: boolean;
  /** Valores enviados, devolvidos no erro para o formulário não se perder. */
  values?: Record<string, string | string[]>;
};

export const initialContentState: ContentFormState = {};

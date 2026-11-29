import { z } from "zod";

import { BLOCK_DELIVERY_TYPES } from "./labels";

/**
 * Validação dos formulários de conteúdo. Os limites espelham os CHECKs da
 * migração 20261127120000_content; o banco continua sendo a última barreira.
 */

const membership = z.enum(["trainee", "efetivado"]);

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const URL_PATTERN = /^https?:\/\/\S+$/;

const title = z.string().trim().min(2).max(120);
const longText = (max: number) => z.string().trim().max(max);

/** Campo opcional de formulário: vazio vira null. */
const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .transform((value) => (value === "" ? null : value))
  .refine((value) => value === null || URL_PATTERN.test(value));

const requiredUrl = z.string().trim().max(2048).regex(URL_PATTERN);

/** Sugestão de slug a partir do título: minúsculas, sem acento, com hífens. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const pathSchema = z
  .object({
    title,
    slug: z.string().trim().max(80),
    description: longText(4000),
    allowed_memberships: z.array(membership).min(1),
  })
  .transform((data) => ({
    ...data,
    slug: data.slug === "" ? slugify(data.title) : data.slug,
    allowed_memberships: [...new Set(data.allowed_memberships)],
  }))
  .refine((data) => SLUG_PATTERN.test(data.slug), { path: ["slug"] });

export const blockSchema = z.object({
  title,
  description: longText(4000),
  competency_title: z.string().trim().min(2).max(60),
  competency_description: longText(2000),
});

export const moduleSchema = z.object({
  title,
  description: longText(4000),
});

export const videoSchema = z.object({
  title,
  instructions: longText(10000),
  url: requiredUrl,
});

export const deliverySchema = z.object({
  title,
  instructions: longText(10000),
  url: optionalUrl,
  approval_criteria: z.string().trim().min(2).max(4000),
});

export const blockDeliveryTypeSchema = z.enum(BLOCK_DELIVERY_TYPES);

export const prerequisiteSchema = z.object({
  learning_path_id: z.uuid(),
  required_path_id: z.uuid(),
  applies_to: membership,
});

/** Lê os campos de texto do formulário; ausente vira string vazia. */
export function formText(
  formData: FormData,
  keys: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    keys.map((key) => {
      const value = formData.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}

/** Primeira mensagem de validação, para mostrar junto do formulário. */
export function firstIssueField(error: z.ZodError): string | undefined {
  const path = error.issues[0]?.path[0];
  return typeof path === "string" ? path : undefined;
}

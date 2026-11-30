import { z } from "zod";

/** Limites espelham os CHECKs de 20261129140000_path_events. */
const day = z.iso.date();

export const eventSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    starts_on: day,
    ends_on: day,
  })
  .refine((data) => data.ends_on > data.starts_on, { path: ["ends_on"] });

export const blockDueSchema = z.object({
  event_id: z.uuid(),
  block_id: z.uuid(),
  due_on: day,
});

export const designationSchema = z.object({
  event_id: z.uuid(),
  user_id: z.uuid(),
});

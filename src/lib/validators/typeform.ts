import { z } from "zod";

const AnswerSchema = z.object({
  type: z.string(),
  field: z.object({
    id: z.string().optional(),
    ref: z.string().optional(),
  }),
  text: z.string().optional(),
  email: z.string().optional(),
  phone_number: z.string().optional(),
  number: z.number().optional(),
  boolean: z.boolean().optional(),
  choice: z
    .object({
      label: z.string(),
    })
    .optional(),
  choices: z
    .object({
      labels: z.array(z.string()),
    })
    .optional(),
});

export const TypeformWebhookSchema = z.object({
  form_response: z.object({
    token: z.string(),
    submitted_at: z.string(),
    hidden: z.record(z.string()).optional(),
    answers: z.array(AnswerSchema),
  }),
});

export type TypeformWebhookPayload = z.infer<typeof TypeformWebhookSchema>;

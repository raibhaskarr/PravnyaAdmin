import { z } from "zod";

// Routing: the parent picks WHICH linked therapist each question is for. The service checks that
// the therapistId is actually on the kid's Care Team (no routing to random therapists) -- the
// schema just shape-validates.

export const createQuestionSchema = z.object({
  text: z.string().trim().min(3).max(1000),
  /// Pravnya's answer at the time; null when the parent writes the question directly, not from
  /// an Ask Pravnya exchange.
  context: z.string().trim().max(2000).nullable().optional(),
  therapistId: z.string().uuid()
});

export const kidParamsSchema = z.object({ kidId: z.string().uuid() });
export const kidQuestionParamsSchema = z.object({ kidId: z.string().uuid(), questionId: z.string().uuid() });

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

import { z } from "zod";

export const createContactSubmissionBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  role: z.enum(["parent", "therapist", "centre", "investor", "journalist", "other"]),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(10).max(5000),
});

export const listContactSubmissionQuerySchema = z.object({
  status: z.string().trim().max(30).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const contactSubmissionIdParamsSchema = z.object({ submissionId: z.string().uuid() });

export const updateContactSubmissionBodySchema = z.object({
  status: z.enum(["NEW", "IN_PROGRESS", "RESPONDED", "CLOSED"]).optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
});

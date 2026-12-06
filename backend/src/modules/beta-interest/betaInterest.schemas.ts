import { z } from "zod";

export const createBetaInterestBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  role: z.enum(["parent", "therapist", "centre", "other"]),
  interest: z.enum(["parent-beta", "centre-pilot", "both", "unsure"]),
  location: z.string().trim().min(2).max(120),
  workflow: z.string().trim().min(10).max(2000),
  feedback: z.enum(["yes", "possibly", "exploring"]),
});

export const listBetaInterestQuerySchema = z.object({
  status: z.string().trim().max(30).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const betaInterestIdParamsSchema = z.object({ interestId: z.string().uuid() });

export const updateBetaInterestBodySchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "INVITED", "CLOSED"]).optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
});

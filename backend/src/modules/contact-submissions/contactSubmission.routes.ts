import { Prisma, UserRole } from "@prisma/client";
import { Router } from "express";
import { requireAuth, requireRole } from "../../common/middleware/auth";
import { asyncHandler } from "../../common/middleware/asyncHandler";
import { validateRequest } from "../../common/middleware/validateRequest";
import { prisma } from "../../config/prisma";
import {
  contactSubmissionIdParamsSchema,
  createContactSubmissionBodySchema,
  listContactSubmissionQuerySchema,
  updateContactSubmissionBodySchema,
} from "./contactSubmission.schemas";

const requests = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;

function limited(ip: string) {
  const now = Date.now();
  const current = requests.get(ip);
  if (!current || current.resetAt <= now) { requests.set(ip, { count: 1, resetAt: now + WINDOW_MS }); return false; }
  current.count += 1;
  return current.count > 5;
}

export const publicContactSubmissionRoutes = Router();
publicContactSubmissionRoutes.post(
  "/",
  validateRequest({ body: createContactSubmissionBodySchema }),
  asyncHandler(async (req, res) => {
    const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0]?.trim() || req.ip || "unknown";
    if (limited(ip)) return res.status(429).json({ error: { message: "Too many submissions. Please try again later." } });
    const submission = await prisma.contactSubmission.create({ data: { ...req.body, source: "pravnya.com" }, select: { id: true } });
    res.status(201).json({ ok: true, id: submission.id });
  }),
);

export const contactSubmissionAdminRoutes = Router();
contactSubmissionAdminRoutes.use(requireAuth, requireRole(UserRole.SUPERADMIN));
contactSubmissionAdminRoutes.get(
  "/",
  validateRequest({ query: listContactSubmissionQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as { status?: string; search?: string; page?: number; pageSize?: number };
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 50));
    const where: Prisma.ContactSubmissionWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.search) where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { subject: { contains: query.search, mode: "insensitive" } },
    ];
    const [total, items] = await Promise.all([
      prisma.contactSubmission.count({ where }),
      prisma.contactSubmission.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    ]);
    res.json({ total, page, pageSize, items });
  }),
);
contactSubmissionAdminRoutes.patch(
  "/:submissionId",
  validateRequest({ params: contactSubmissionIdParamsSchema, body: updateContactSubmissionBodySchema }),
  asyncHandler(async (req, res) => {
    res.json(await prisma.contactSubmission.update({ where: { id: req.params.submissionId }, data: req.body }));
  }),
);

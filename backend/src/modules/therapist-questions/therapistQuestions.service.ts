import { prisma } from "../../config/prisma";
import { badRequest, notFound } from "../../common/errors/AppError";
import { assertOwnsKid } from "../../common/access/parentKidAccess";
import { assertCanAccessKid } from "../../common/access/kidAccess";
import type { AuthUser } from "../../common/middleware/auth";
import type { CreateQuestionInput } from "./therapistQuestions.schemas";

const RESOLVED_WINDOW_DAYS = 14;

const questionInclude = {
  therapist: { select: { id: true, name: true } },
  parent: { select: { id: true, displayName: true } },
  resolvedBy: { select: { id: true, name: true } }
};

export const therapistQuestionsService = {
  // Parent side -----------------------------------------------------------------------------------

  async listForParent(parentId: string, kidId: string) {
    await assertOwnsKid(parentId, kidId);
    const cutoff = new Date(Date.now() - RESOLVED_WINDOW_DAYS * 86_400_000);
    return prisma.therapistQuestion.findMany({
      where: { kidId, OR: [{ resolvedAt: null }, { resolvedAt: { gte: cutoff } }] },
      include: questionInclude,
      orderBy: [{ resolvedAt: { sort: "asc", nulls: "first" } }, { askedAt: "desc" }]
    });
  },

  async createForParent(parentId: string, kidId: string, input: CreateQuestionInput) {
    await assertOwnsKid(parentId, kidId);
    // The chosen therapist must be on this kid's Care Team today. Doing this inside the service,
    // not as a schema refine, so the message is specific (the therapist id itself is well-formed).
    const link = await prisma.kidTherapist.findFirst({ where: { kidId, therapistId: input.therapistId } });
    if (!link) throw badRequest("That therapist isn't on this kid's care team.", "THERAPIST_NOT_LINKED");

    return prisma.therapistQuestion.create({
      data: {
        kidId,
        parentId,
        therapistId: input.therapistId,
        text: input.text,
        context: input.context ?? null
      },
      include: questionInclude
    });
  },

  async deleteForParent(parentId: string, kidId: string, questionId: string) {
    await assertOwnsKid(parentId, kidId);
    // Parents can only delete their own, unresolved questions -- once a therapist marked it
    // discussed, the record stays for the kid's care team's history.
    const existing = await prisma.therapistQuestion.findUnique({ where: { id: questionId } });
    if (!existing || existing.kidId !== kidId || existing.parentId !== parentId) throw notFound("Question not found");
    if (existing.resolvedAt) throw badRequest("Can't delete a question the therapist already answered.", "ALREADY_RESOLVED");
    await prisma.therapistQuestion.delete({ where: { id: questionId } });
  },

  // Admin side ------------------------------------------------------------------------------------

  async listForStaff(user: AuthUser, kidId: string) {
    await assertCanAccessKid(user, kidId);
    const cutoff = new Date(Date.now() - RESOLVED_WINDOW_DAYS * 86_400_000);
    return prisma.therapistQuestion.findMany({
      where: { kidId, OR: [{ resolvedAt: null }, { resolvedAt: { gte: cutoff } }] },
      include: questionInclude,
      orderBy: [{ resolvedAt: { sort: "asc", nulls: "first" } }, { askedAt: "desc" }]
    });
  },

  async resolve(user: AuthUser, kidId: string, questionId: string) {
    await assertCanAccessKid(user, kidId);
    const existing = await prisma.therapistQuestion.findUnique({ where: { id: questionId } });
    if (!existing || existing.kidId !== kidId) throw notFound("Question not found");
    if (existing.resolvedAt) return existing;
    return prisma.therapistQuestion.update({
      where: { id: questionId },
      data: { resolvedAt: new Date(), resolvedByUserId: user.id },
      include: questionInclude
    });
  },

  async reopen(user: AuthUser, kidId: string, questionId: string) {
    await assertCanAccessKid(user, kidId);
    const existing = await prisma.therapistQuestion.findUnique({ where: { id: questionId } });
    if (!existing || existing.kidId !== kidId) throw notFound("Question not found");
    return prisma.therapistQuestion.update({
      where: { id: questionId },
      data: { resolvedAt: null, resolvedByUserId: null },
      include: questionInclude
    });
  }
};

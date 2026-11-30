import { Router } from "express";
import { asyncHandler } from "../../common/middleware/asyncHandler";
import { validateRequest } from "../../common/middleware/validateRequest";
import { requireAuth, blockViewer } from "../../common/middleware/auth";
import { requireParentAuth } from "../../common/middleware/parentAuth";
import { therapistQuestionsService } from "./therapistQuestions.service";
import { createQuestionSchema, kidParamsSchema, kidQuestionParamsSchema } from "./therapistQuestions.schemas";

// Two surfaces: /api/parent-kids/:kidId/therapist-questions (parent) and
// /api/kids/:kidId/therapist-questions (staff). Separate routers so each carries its own auth
// middleware -- the same question row is readable from both, with different access checks.

export const parentTherapistQuestionsRoutes = Router({ mergeParams: true });
parentTherapistQuestionsRoutes.use(requireParentAuth);

parentTherapistQuestionsRoutes.get(
  "/",
  validateRequest({ params: kidParamsSchema }),
  asyncHandler(async (req, res) => {
    res.json(await therapistQuestionsService.listForParent(req.parent!.id, req.params.kidId));
  })
);

parentTherapistQuestionsRoutes.post(
  "/",
  validateRequest({ params: kidParamsSchema, body: createQuestionSchema }),
  asyncHandler(async (req, res) => {
    res.status(201).json(await therapistQuestionsService.createForParent(req.parent!.id, req.params.kidId, req.body));
  })
);

parentTherapistQuestionsRoutes.delete(
  "/:questionId",
  validateRequest({ params: kidQuestionParamsSchema }),
  asyncHandler(async (req, res) => {
    await therapistQuestionsService.deleteForParent(req.parent!.id, req.params.kidId, req.params.questionId);
    res.status(204).end();
  })
);

export const staffTherapistQuestionsRoutes = Router({ mergeParams: true });
staffTherapistQuestionsRoutes.use(requireAuth, blockViewer);

staffTherapistQuestionsRoutes.get(
  "/",
  validateRequest({ params: kidParamsSchema }),
  asyncHandler(async (req, res) => {
    res.json(await therapistQuestionsService.listForStaff(req.user!, req.params.kidId));
  })
);

staffTherapistQuestionsRoutes.post(
  "/:questionId/resolve",
  validateRequest({ params: kidQuestionParamsSchema }),
  asyncHandler(async (req, res) => {
    res.json(await therapistQuestionsService.resolve(req.user!, req.params.kidId, req.params.questionId));
  })
);

staffTherapistQuestionsRoutes.post(
  "/:questionId/reopen",
  validateRequest({ params: kidQuestionParamsSchema }),
  asyncHandler(async (req, res) => {
    res.json(await therapistQuestionsService.reopen(req.user!, req.params.kidId, req.params.questionId));
  })
);

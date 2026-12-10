import { Router } from "express";
import { asyncHandler } from "../../common/middleware/asyncHandler";
import { validateRequest } from "../../common/middleware/validateRequest";
import { requireParentAuth } from "../../common/middleware/parentAuth";
import {
  parentCreateEvidenceSchema,
  parentEvidenceItemParamsSchema,
  parentExtractEvidenceSchema,
  parentGoalEvidenceParamsSchema,
  parentGoalListParamsSchema,
  parentUpdateEvidenceSchema
} from "./parentGoals.schemas";
import { parentGoalsService } from "./parentGoals.service";
import { growthNarrativeService } from "../ai/growthNarrative.service";

export const parentGoalsRoutes = Router();

parentGoalsRoutes.use(requireParentAuth);

parentGoalsRoutes.get(
  "/:kidId/goals",
  validateRequest({ params: parentGoalListParamsSchema }),
  asyncHandler(async (req, res) => {
    res.json(await parentGoalsService.listGoals(req.parent!.id, req.params.kidId));
  })
);

parentGoalsRoutes.get(
  "/:kidId/growth/narrative",
  validateRequest({ params: parentGoalListParamsSchema }),
  asyncHandler(async (req, res) => {
    const narrative = await growthNarrativeService.forParent(req.parent!.id, req.params.kidId);
    if (!narrative) return res.status(204).end();
    res.json(narrative);
  })
);

parentGoalsRoutes.post(
  "/:kidId/goals/:goalId/evidence",
  validateRequest({ params: parentGoalEvidenceParamsSchema, body: parentCreateEvidenceSchema }),
  asyncHandler(async (req, res) => {
    res.status(201).json(await parentGoalsService.createEvidence(req.parent!.id, req.params.kidId, req.params.goalId, req.body));
  })
);

parentGoalsRoutes.post(
  "/:kidId/goals/extract-evidence",
  validateRequest({ params: parentGoalListParamsSchema, body: parentExtractEvidenceSchema }),
  asyncHandler(async (req, res) => {
    res.json(await parentGoalsService.extractEvidence(req.parent!.id, req.params.kidId, req.body));
  })
);

// Edit / delete an entry the parent already logged. The URL doesn't include goalId -- a parent
// correcting a mistake shouldn't have to look it up (and the entry already carries its item/goal).
parentGoalsRoutes.patch(
  "/:kidId/evidence/:evidenceId",
  validateRequest({ params: parentEvidenceItemParamsSchema, body: parentUpdateEvidenceSchema }),
  asyncHandler(async (req, res) => {
    res.json(await parentGoalsService.updateEvidence(req.parent!.id, req.params.kidId, req.params.evidenceId, req.body));
  })
);

parentGoalsRoutes.delete(
  "/:kidId/evidence/:evidenceId",
  validateRequest({ params: parentEvidenceItemParamsSchema }),
  asyncHandler(async (req, res) => {
    await parentGoalsService.deleteEvidence(req.parent!.id, req.params.kidId, req.params.evidenceId);
    res.status(204).end();
  })
);

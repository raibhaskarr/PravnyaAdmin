import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../common/middleware/asyncHandler";
import { requireParentAuth } from "../../common/middleware/parentAuth";
import { validateRequest } from "../../common/middleware/validateRequest";
import { pushService } from "./push.service";
import { prisma } from "../../config/prisma";

// Parent: /api/parent-push. The app asks for the public key, then registers the browser's subscription.
export const parentPushRoutes = Router();
parentPushRoutes.use(requireParentAuth);

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(1000).refine((u) => u.startsWith("https://"), "Must be https"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) })
});

const deviceSchema = z.object({
  hwid: z.string().min(1).max(100),
  platform: z.enum(["web", "android", "ios"]).default("web")
});

const prefsSchema = z.object({
  notifyTherapySlots: z.boolean().optional(),
  notifyLogNudge: z.boolean().optional(),
  notifyWeeklyDigest: z.boolean().optional(),
  notifyNewFromTherapist: z.boolean().optional(),
  notifyVisualSchedules: z.boolean().optional()
}).refine((v) => Object.keys(v).length > 0, { message: "At least one preference must be set" });

parentPushRoutes.get(
  "/",
  asyncHandler(async (_req, res) => res.json({ publicKey: pushService.publicKey() }))
);

parentPushRoutes.post(
  "/devices",
  validateRequest({ body: deviceSchema }),
  asyncHandler(async (req, res) => {
    await pushService.registerDevice(req.parent!.id, req.body.hwid, req.body.platform);
    res.status(204).end();
  })
);

parentPushRoutes.delete(
  "/devices",
  validateRequest({ body: z.object({ hwid: z.string().min(1).max(100) }) }),
  asyncHandler(async (req, res) => {
    await pushService.unregisterDevice(req.parent!.id, req.body.hwid);
    res.status(204).end();
  })
);

parentPushRoutes.get(
  "/prefs",
  asyncHandler(async (req, res) => {
    const p = await prisma.parent.findUnique({
      where: { id: req.parent!.id },
      select: { notifyTherapySlots: true, notifyLogNudge: true, notifyWeeklyDigest: true, notifyNewFromTherapist: true, notifyVisualSchedules: true }
    });
    res.json(p);
  })
);

parentPushRoutes.patch(
  "/prefs",
  validateRequest({ body: prefsSchema }),
  asyncHandler(async (req, res) => {
    const updated = await prisma.parent.update({
      where: { id: req.parent!.id },
      data: req.body,
      select: { notifyTherapySlots: true, notifyLogNudge: true, notifyWeeklyDigest: true, notifyNewFromTherapist: true, notifyVisualSchedules: true }
    });
    res.json(updated);
  })
);
parentPushRoutes.post(
  "/subscriptions",
  validateRequest({ body: subscriptionSchema }),
  asyncHandler(async (req, res) => {
    await pushService.subscribe(req.parent!.id, req.body);
    res.status(204).end();
  })
);
parentPushRoutes.delete(
  "/subscriptions",
  validateRequest({ body: z.object({ endpoint: z.string().max(1000) }) }),
  asyncHandler(async (req, res) => {
    await pushService.unsubscribe(req.parent!.id, req.body.endpoint);
    res.status(204).end();
  })
);

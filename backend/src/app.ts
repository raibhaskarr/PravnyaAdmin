import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { testOutbox } from "./modules/therapist-invitations/invitationEmail.service";
import { clearTestAiResponses, setTestAiResponse } from "./modules/ai/ai.platform";
import { errorMiddleware } from "./common/errors/errorMiddleware";
import { authRoutes } from "./modules/auth/auth.routes";
import { tenantsRoutes } from "./modules/tenants/tenants.routes";
import { taxonomyRoutes } from "./modules/taxonomy/taxonomy.routes";
import { tenantDisciplinesRoutes } from "./modules/tenant-disciplines/tenantDisciplines.routes";
import { therapistsRoutes } from "./modules/therapists/therapists.routes";
import { kidsRoutes } from "./modules/kids/kids.routes";
import { parentsRoutes } from "./modules/parents/parents.routes";
import { goalsRoutes } from "./modules/goals/goals.routes";
import { manualRoutes } from "./modules/manual/manual.routes";
import { aiRoutes } from "./modules/ai/ai.routes";
import { pocReviewRoutes } from "./modules/poc-review/pocReview.routes";
import { therapistInvitationsRoutes } from "./modules/therapist-invitations/therapistInvitations.routes";
import { invitationAcceptRoutes } from "./modules/therapist-invitations/invitationAccept.routes";
import { tenantInvitationsRoutes } from "./modules/tenant-invitations/tenantInvitations.routes";
import { tenantInvitationAcceptRoutes } from "./modules/tenant-invitations/tenantInvitationAccept.routes";
import { superadminInvitationsRoutes } from "./modules/superadmin-invitations/superadminInvitations.routes";
import { superadminInvitationAcceptRoutes } from "./modules/superadmin-invitations/superadminInvitationAccept.routes";
import { iepRoutes } from "./modules/iep/iep.routes";
import { parentAuthRoutes } from "./modules/parent-auth/parentAuth.routes";
import { parentKidsRoutes } from "./modules/parent-kids/parentKids.routes";
import { parentIepRoutes } from "./modules/parent-iep/parentIep.routes";
import { parentGoalsRoutes } from "./modules/parent-goals/parentGoals.routes";
import { companionRoutes } from "./modules/companion/companion.routes";
import { staffCompanionRoutes } from "./modules/companion/staffCompanion.routes";
import { parentTherapistInvitationsRoutes } from "./modules/parent-therapist-invitations/parentTherapistInvitations.routes";
import { parentScheduleRoutes } from "./modules/parent-schedule/parentSchedule.routes";
import { scheduleRoutes } from "./modules/schedule/schedule.routes";
import { centresRoutes } from "./modules/centres/centres.routes";
import { progressUpdatesRoutes, parentProgressUpdatesRoutes } from "./modules/progress-updates/progressUpdates.routes";
import { homeSessionsRoutes, parentHomeSessionsRoutes } from "./modules/home-sessions/homeSessions.routes";
import { homeGuidesRoutes, parentWalkthroughRoutes } from "./modules/home-guides/homeGuides.routes";
import { parentAccountRoutes } from "./modules/parent-account/parentAccount.routes";
import { iepPlansRoutes, parentIepPlansRoutes } from "./modules/iep-plans/iepPlans.routes";
import { parentCentresRoutes } from "./modules/parent-centres/parentCentres.routes";
import { mediaRoutes, parentMediaRoutes } from "./modules/media/media.routes";
import { aacBoardsRoutes, aacTemplatesRoutes, parentAacRoutes } from "./modules/aac/aac.routes";
import { parentPushRoutes } from "./modules/push/push.routes";
import { parentTherapistQuestionsRoutes, staffTherapistQuestionsRoutes } from "./modules/therapist-questions/therapistQuestions.routes";
import { symbolsRoutes } from "./modules/symbols/symbols.routes";
import { visualSchedulesRoutes, parentVisualSchedulesRoutes } from "./modules/visual-schedules/visualSchedules.routes";
import { scheduleTemplatesRoutes, parentScheduleTemplatesRoutes } from "./modules/visual-schedules/scheduleTemplates.routes";
import { betaInterestAdminRoutes, publicBetaInterestRoutes } from "./modules/beta-interest/betaInterest.routes";
import { contactSubmissionAdminRoutes, publicContactSubmissionRoutes } from "./modules/contact-submissions/contactSubmission.routes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(",") }));
  // A base64-encoded phone photo or voice recording can run several MB -- scoped to just this one
  // route (registered before the general parser below) rather than raising the global limit for
  // every other route's small CRUD bodies.
  app.use("/api/ai/extract-evidence", express.json({ limit: "25mb" }));
  // The parent app's "Log with AI" (photo or voice) posts the same kind of body.
  app.use("/api/parent-kids/:kidId/goals/extract-evidence", express.json({ limit: "25mb" }));
  // A multi-page IEP PDF or a full-resolution photo of one can run several MB -- same scoped-limit
  // approach as extract-evidence above, not a global bump.
  app.use("/api/iep/extract", express.json({ limit: "20mb" }));
  // Same reasoning, parent-facing equivalent -- the onboarding IEP screen uploads a PDF/photo too.
  app.use("/api/parent-kids/:kidId/iep/extract", express.json({ limit: "20mb" }));
  // Default 100kb is too small for the poc-review bulk-import endpoint (hundreds of rows per
  // child); every other route's payloads are small CRUD bodies well under this.
  // A short spoken reply during a home session.
  app.use("/api/parent-kids/:kidId/session-runs/:runId/turn", express.json({ limit: "6mb" }));
  // A photo for a visual schedule (base64, at most 3 MB of picture).
  app.use("/api/media", express.json({ limit: "5mb" }));
  app.use("/api/parent-kids/:kidId/media", express.json({ limit: "5mb" }));
  // A parent describing a schedule out loud.
  app.use("/api/parent-kids/:kidId/visual-schedules/draft", express.json({ limit: "6mb" }));
  // A big AAC board (up to 40 pages of 80 buttons) is a few hundred KB of JSON.
  app.use(["/api/aac-boards", "/api/aac-templates", "/api/parent-kids/:kidId/aac-board"], express.json({ limit: "4mb" }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", async (_req, res) => {
    try {
      await Promise.race([
        prisma.$queryRaw`SELECT 1`,
        new Promise((_resolve, reject) => setTimeout(() => reject(new Error("db health check timed out")), 2000))
      ]);
      res.json({ ok: true });
    } catch (error) {
      res.status(503).json({ ok: false, error: error instanceof Error ? error.message : "unknown error" });
    }
  });

  app.use("/api/public/beta-interest", publicBetaInterestRoutes);
  app.use("/api/admin/beta-interests", betaInterestAdminRoutes);
  app.use("/api/public/contact-submissions", publicContactSubmissionRoutes);
  app.use("/api/admin/contact-submissions", contactSubmissionAdminRoutes);

  app.use("/api/auth", authRoutes);
  app.use("/api/tenants", tenantsRoutes);
  app.use("/api/taxonomy", taxonomyRoutes);
  app.use("/api/tenant-disciplines", tenantDisciplinesRoutes);
  app.use("/api/therapists", therapistsRoutes);
  app.use("/api/kids", kidsRoutes);
  app.use("/api/parents", parentsRoutes);
  app.use("/api/goals", goalsRoutes);
  app.use("/api/schedule", scheduleRoutes);
  app.use("/api/companion-messages", staffCompanionRoutes);
  app.use("/api/progress-updates", progressUpdatesRoutes);
  app.use("/api/iep-plans", iepPlansRoutes);
  app.use("/api/centres", centresRoutes);
  app.use("/api/parent-centres", parentCentresRoutes);
  app.use("/api/manual", manualRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/poc-review", pocReviewRoutes);
  app.use("/api/therapist-invitations", therapistInvitationsRoutes);
  app.use("/api/invitations", invitationAcceptRoutes);
  app.use("/api/tenant-invitations", tenantInvitationsRoutes);
  app.use("/api/tenant-signup", tenantInvitationAcceptRoutes);
  app.use("/api/superadmin-invitations", superadminInvitationsRoutes);
  app.use("/api/superadmin-signup", superadminInvitationAcceptRoutes);
  app.use("/api/iep", iepRoutes);
  app.use("/api/parent-auth", parentAuthRoutes);
  app.use("/api/parent-kids", parentKidsRoutes);
  app.use("/api/parent-kids", parentIepRoutes);
  app.use("/api/parent-kids", parentGoalsRoutes);
  app.use("/api/parent-kids", companionRoutes);
  app.use("/api/parent-kids", parentTherapistInvitationsRoutes);
  app.use("/api/parent-kids", parentScheduleRoutes);
  app.use("/api/parent-kids", parentProgressUpdatesRoutes);
  app.use("/api/parent-kids", parentIepPlansRoutes);
  app.use("/api/parent-account", parentAccountRoutes);
  app.use("/api/parent-kids", parentWalkthroughRoutes);
  app.use("/api/home-guides", homeGuidesRoutes);
  app.use("/api/home-sessions", homeSessionsRoutes);
  app.use("/api/parent-kids", parentHomeSessionsRoutes);
  app.use("/api/media", mediaRoutes);
  app.use("/api/symbols", symbolsRoutes);
  app.use("/api/visual-schedules", visualSchedulesRoutes);
  app.use("/api/parent-kids", parentVisualSchedulesRoutes);
  app.use("/api/schedule-templates", scheduleTemplatesRoutes);
  app.use("/api/parent-kids", parentScheduleTemplatesRoutes);
  app.use("/api/parent-kids", parentMediaRoutes);
  app.use("/api/parent-push", parentPushRoutes);
  app.use("/api/parent-kids/:kidId/therapist-questions", parentTherapistQuestionsRoutes);
  app.use("/api/kids/:kidId/therapist-questions", staffTherapistQuestionsRoutes);
  app.use("/api/aac-boards", aacBoardsRoutes);
  app.use("/api/aac-templates", aacTemplatesRoutes);
  app.use("/api/parent-kids", parentAacRoutes);

  // Test-only: lets E2E tests (a separate process) read emails the memory provider captured, e.g.
  // a parent's sign-up verification code. Never registered outside NODE_ENV=test.
  if (env.NODE_ENV === "test" && env.EMAIL_PROVIDER === "memory") {
    app.get("/api/__test__/outbox", (req, res) => {
      const to = typeof req.query.to === "string" ? req.query.to.toLowerCase() : null;
      res.json(to ? testOutbox.filter((m) => m.to.toLowerCase() === to) : testOutbox);
    });
  }
  // Test-only: lets E2E tests script what the (fake) AI answers for a feature. See ai.platform.ts.
  if (env.NODE_ENV === "test") {
    app.post("/api/__test__/ai-responses", (req, res) => {
      const { featureId, response } = req.body ?? {};
      if (typeof featureId !== "string") return void res.status(400).json({ error: { message: "featureId required" } });
      setTestAiResponse(featureId, response);
      res.status(204).end();
    });
    app.delete("/api/__test__/ai-responses", (_req, res) => {
      clearTestAiResponses();
      res.status(204).end();
    });
  }

  app.use(errorMiddleware);

  return app;
}

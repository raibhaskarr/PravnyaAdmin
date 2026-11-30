import { prisma } from "../../config/prisma";
import { pushService } from "./push.service";
import { env } from "../../config/env";

// Push notifications for "something new from your care team": a therapist published a home
// session, sent a progress update, or shared an IEP plan. Deliberately a thin helper on top of
// pushService.sendToParent -- the three callers each know the kid + what changed; this module
// looks up the parent + preference + composes a copy line.
//
// Fire-and-forget on purpose: the publish/send/share actions already return 200 before this
// function finishes, and a failed push is not worth failing the staff action. Any send error is
// logged and swallowed.

type Kind = "home-session" | "progress-update" | "iep-plan";

type BroadcastInput = {
  kidId: string;
  kind: Kind;
  /** The resource id; used to deep-link the parent app from the notification tap. */
  resourceId: string;
  /** Short title / verb for the notification body (e.g. "Morning routine", "latest update"). */
  title: string;
};

function urlFor(kind: Kind, kidId: string, resourceId: string): string {
  // Match the paths the parent app already recognises. The service worker opens each in a new tab
  // when the notification is tapped; the app routes off `?kid=...&tab=...`.
  switch (kind) {
    case "home-session":
      return `${env.PARENT_APP_URL}/?kid=${kidId}&tab=activities&session=${resourceId}`;
    case "progress-update":
      return `${env.PARENT_APP_URL}/?kid=${kidId}&tab=home&update=${resourceId}`;
    case "iep-plan":
      return `${env.PARENT_APP_URL}/?kid=${kidId}&tab=goals&plan=${resourceId}`;
  }
}

function headline(kind: Kind, kidFirstName: string, title: string): { title: string; body: string } {
  switch (kind) {
    case "home-session":
      return {
        title: `New session for ${kidFirstName}`,
        body: title ? `${title} -- tap to see` : "Tap to see what's new."
      };
    case "progress-update":
      return {
        title: `A new update about ${kidFirstName}`,
        body: title ? `${title} -- tap to read` : "Tap to read."
      };
    case "iep-plan":
      return {
        title: `${kidFirstName}'s IEP plan was shared`,
        body: title ? `${title} -- tap to open` : "Tap to open."
      };
  }
}

export async function notifyNewFromTherapist(input: BroadcastInput): Promise<void> {
  try {
    const kid = await prisma.kid.findUnique({
      where: { id: input.kidId },
      select: { firstName: true, parent: { select: { id: true, notifyNewFromTherapist: true } } }
    });
    if (!kid?.parent) return;
    if (!kid.parent.notifyNewFromTherapist) return;

    const { title, body } = headline(input.kind, kid.firstName, input.title);
    await pushService.sendToParent(kid.parent.id, {
      title,
      body,
      url: urlFor(input.kind, input.kidId, input.resourceId),
      tag: `${input.kind}-${input.resourceId}`
    });
  } catch (e) {
    console.error("[new-from-therapist push]", e instanceof Error ? e.message : e);
  }
}

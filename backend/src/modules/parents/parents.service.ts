import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { conflict, notFound } from "../../common/errors/AppError";
import { AuthUser } from "../../common/middleware/auth";
import { kidVisibilityFilter } from "../../common/access/kidAccess";
import { recordAuditLog } from "../../common/audit/auditLog.service";
import { findOrCreateParent } from "../../common/parents/findOrCreateParent";
import { mediaService } from "../media/media.service";
import { CreateParentInput, UpdateParentInput } from "./parents.schemas";

// TENANT_ADMIN/VIEWER already see every kid in their own tenant (kidVisibilityFilter's own
// unfiltered tenantId match) -- extend that same breadth to a parent record with zero kids yet
// (the standalone "Add parent" flow, no first kid attached). THERAPIST's kid visibility is
// intentionally narrower (only kids they're assigned to, not the whole tenant's), so a zero-kid
// parent stays invisible to them until a kid they're assigned to is actually linked to it --
// consistent with how much less of the tenant's roster they can see everywhere else.
function canSeeEveryKidInTenant(user: AuthUser) {
  return user.role === "TENANT_ADMIN" || user.role === "VIEWER";
}

// Parent records contain self-service credentials and notification/account metadata. Staff-side
// parent endpoints only need this small public projection; never serialize the Prisma row itself.
const parentPublicSelect = {
  id: true,
  email: true,
  fatherName: true,
  motherName: true,
  mobile: true,
  addressLine1: true,
  city: true
} satisfies Prisma.ParentSelect;

// Keep this response compatible with the kids endpoint. ParentDetailPage renders the assigned
// support team directly from each kid, so the relation must be present even when it is empty.
const parentDetailKidInclude = {
  therapists: {
    include: {
      therapist: {
        select: {
          id: true,
          name: true,
          disciplineIds: true,
          status: true,
          tenant: { select: { id: true, name: true } }
        }
      }
    }
  }
} satisfies Prisma.KidInclude;

export const parentsService = {
  // A parent isn't tenant-scoped -- a sibling can be at a different tenant entirely (see
  // docs/manual/06-parent-kid-onboarding-spec.md). So "which parents can I see" is primarily
  // derived from "which kids can I see" (the same filter every other kid-scoped view already
  // uses), plus -- for roles that already see every kid in the tenant -- any parent their own
  // tenant created that doesn't have a visible kid yet.
  async list(user: AuthUser) {
    const filter = await kidVisibilityFilter(user);
    const kids = await prisma.kid.findMany({
      where: { ...filter, parentId: { not: null } },
      select: { parentId: true }
    });

    const kidCountByParentId = new Map<string, number>();
    for (const kid of kids) {
      const parentId = kid.parentId!;
      kidCountByParentId.set(parentId, (kidCountByParentId.get(parentId) ?? 0) + 1);
    }

    if (canSeeEveryKidInTenant(user)) {
      const zeroKidParents = await prisma.parent.findMany({
        where: { createdByTenantId: user.tenantId!, id: { notIn: [...kidCountByParentId.keys()] } },
        select: { id: true }
      });
      for (const p of zeroKidParents) kidCountByParentId.set(p.id, 0);
    }

    if (kidCountByParentId.size === 0) return [];

    const parents = await prisma.parent.findMany({
      where: { id: { in: [...kidCountByParentId.keys()] } },
      orderBy: { createdAt: "desc" },
      select: parentPublicSelect
    });
    return parents.map((parent) => ({ ...parent, kidCount: kidCountByParentId.get(parent.id)! }));
  },

  // Returns the parent plus only the kids under it that this caller can actually see -- never a
  // sibling at a tenant (or, for THERAPIST, a kid) this caller has no relationship with. A parent
  // that exists but has zero kids visible to this caller 404s exactly the same as a parent that
  // doesn't exist at all (unless list()'s same zero-kid-but-created-here exception applies), so
  // the response can't be used to learn "this parent exists somewhere, just not here."
  async get(user: AuthUser, parentId: string) {
    const filter = await kidVisibilityFilter(user);
    const kids = await prisma.kid.findMany({
      where: { ...filter, parentId },
      orderBy: { firstName: "asc" },
      include: parentDetailKidInclude
    });

    if (kids.length === 0) {
      if (canSeeEveryKidInTenant(user)) {
        const parent = await prisma.parent.findFirst({ where: { id: parentId, createdByTenantId: user.tenantId! }, select: parentPublicSelect });
        if (parent) return { parent, kids };
      }
      throw notFound("Parent not found");
    }

    const parent = await prisma.parent.findUniqueOrThrow({ where: { id: parentId }, select: parentPublicSelect });
    return { parent, kids };
  },

  // Standalone creation -- "Add parent" with no first kid. TENANT_ADMIN-only (see routes); a
  // THERAPIST never reaches this, so canSeeEveryKidInTenant's narrower carve-out never needs to
  // apply to a parent they themselves created.
  create(actor: AuthUser, input: CreateParentInput) {
    return findOrCreateParent({ ...input, actorTenantId: actor.tenantId! }).then((parent) =>
      prisma.parent.findUniqueOrThrow({ where: { id: parent.id }, select: parentPublicSelect })
    );
  },

  // TENANT_ADMIN-only (see routes) -- same visibility check as get() so an admin can't reach into
  // a parent entirely outside their own tenant's kids by guessing an id. Editing parentEmail here
  // only changes where a self-service account is reachable at -- it never touches passwordHash,
  // so an already-claimed account keeps its password and an unclaimed one still needs its own
  // registration/verification to be usable, exactly like before the edit.
  async update(actor: AuthUser, parentId: string, input: UpdateParentInput) {
    await parentsService.get(actor, parentId);

    if (input.parentEmail) {
      const existing = await prisma.parent.findUnique({ where: { email: input.parentEmail } });
      if (existing && existing.id !== parentId) {
        throw conflict("Another parent already uses this email.", "EMAIL_TAKEN");
      }
    }

    return prisma.parent.update({
      where: { id: parentId },
      data: {
        email: input.parentEmail,
        mobile: input.parentMobile,
        fatherName: input.fatherName,
        motherName: input.motherName,
        addressLine1: input.addressLine1,
        city: input.city
      },
      select: parentPublicSelect
    });
  },

  async remove(actor: AuthUser, parentId: string) {
    await parentsService.get(actor, parentId);
    const parentKids = await prisma.kid.findMany({ where: { parentId }, select: { id: true, tenantId: true } });

    // A Parent is a household identity and may have children at several centres. A tenant admin
    // must not be able to erase another centre's parent relationship by deleting the same account
    // here. The parent can still delete the account from the parent app, or the other centre can
    // be handled first.
    if (parentKids.some((kid) => kid.tenantId !== actor.tenantId)) {
      throw conflict("This parent is also linked to a child at another centre. Ask the parent to delete their account from Profile, or remove the other centre relationship first.", "PARENT_SHARED_WITH_ANOTHER_TENANT");
    }

    const kidIds = parentKids.map((kid) => kid.id);
    const parent = await prisma.parent.findUniqueOrThrow({ where: { id: parentId }, select: { email: true } });
    const parentPictures = await prisma.mediaAsset.findMany({
      where: { uploadedByParentId: parentId },
      select: { id: true, tenantId: true, kidId: true, storageKey: true }
    });

    // Match the parent-account purge semantics: preserve centre-owned child records, but remove
    // parent-only conversations, schedules and parent-created visual schedules. The Parent row's
    // relations then cascade where appropriate and Kid.parentId is set null by the schema.
    await prisma.$transaction([
      prisma.companionMessage.deleteMany({ where: { kidId: { in: kidIds } } }),
      prisma.scheduleSlot.deleteMany({ where: { kidId: { in: kidIds } } }),
      prisma.visualSchedule.deleteMany({ where: { kidId: { in: kidIds }, source: "PARENT" } }),
      prisma.parentVerificationCode.deleteMany({ where: { email: parent.email } }),
      prisma.parent.delete({ where: { id: parentId } })
    ]);
    await mediaService.removeAssets(parentPictures, "DELETED_WITH_ACCOUNT");
    await recordAuditLog(actor, { tenantId: actor.tenantId!, action: "PARENT_DELETED", fromValue: null, toValue: null });
  }
};

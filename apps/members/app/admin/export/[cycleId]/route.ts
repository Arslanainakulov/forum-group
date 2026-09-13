import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { requireAdminOrg } from "../../../../server/auth/authorize";
import { db } from "../../../../server/db/client";
import { cycles, groups, auditEvents } from "../../../../server/db/schema";
import { buildCycleExport } from "../../../../server/admin/export";
import { ForbiddenError, UnauthenticatedError } from "../../../../server/auth/errors";

export async function GET(_request: Request, { params }: { params: { cycleId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  const [cycle] = await db.select({ groupId: cycles.groupId }).from(cycles).where(eq(cycles.id, params.cycleId)).limit(1);
  if (!cycle) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const [group] = await db.select({ organizationId: groups.organizationId }).from(groups).where(eq(groups.id, cycle.groupId)).limit(1);
  if (!group) return NextResponse.json({ error: "not_found" }, { status: 404 });

  try {
    await requireAdminOrg(actor, group.organizationId);
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    throw err;
  }

  const data = await buildCycleExport(params.cycleId);
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });

  await db.insert(auditEvents).values({
    organizationId: group.organizationId,
    actorProfileId: actor.profileId,
    action: "export_cycle",
    entityType: "cycle",
    entityId: params.cycleId,
  });

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="cycle-${params.cycleId}-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}

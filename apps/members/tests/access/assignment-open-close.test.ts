import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { formAssignments, formVersions, formTemplates, cycleEnrollments } from "../../server/db/schema";
import { classifyAssignmentStatus } from "../../server/next-action/status";
import { createSession, destroySession } from "../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../server/auth/cookies";
import { actorByEmail, enrollmentFor } from "../helpers/fixtures";

let mockToken: string | undefined;
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => (name === SESSION_COOKIE_NAME && mockToken ? { value: mockToken } : undefined),
    set: () => {},
    delete: () => {},
  }),
}));

const { setAssignmentAvailabilityAction } = await import("../../server/admin/actions");

describe("open/close an assignment (regression: 2026-08-06 'nothing opens' bug)", () => {
  let adminToken: string;
  let assignmentId: string;
  let originalOpenAt: Date | null;
  let originalCloseAt: Date | null;

  beforeAll(async () => {
    const admin = await actorByEmail("admin@example.test");
    adminToken = await createSession(admin.profileId);

    const aliceEnrollment = await enrollmentFor("alice@example.test", 3);
    const [enrollment] = await db.select({ cycleId: cycleEnrollments.cycleId }).from(cycleEnrollments).where(eq(cycleEnrollments.id, aliceEnrollment)).limit(1);
    const [pointA] = await db
      .select({ id: formAssignments.id, openAt: formAssignments.openAt, closeAt: formAssignments.closeAt })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(and(eq(formAssignments.cycleId, enrollment.cycleId), eq(formTemplates.type, "point_a")))
      .limit(1);
    assignmentId = pointA.id;
    originalOpenAt = pointA.openAt;
    originalCloseAt = pointA.closeAt;
  });

  afterAll(async () => {
    await destroySession(adminToken);
    // Restore exactly, so other test files' assumptions about this shared seeded assignment hold.
    await db.update(formAssignments).set({ openAt: originalOpenAt, closeAt: originalCloseAt }).where(eq(formAssignments.id, assignmentId));
  });

  it("reopening a previously-closed assignment clears the stale closeAt — it must actually become available again", async () => {
    mockToken = adminToken;

    // Close it (as if a past testing session did this).
    const closeResult = await setAssignmentAvailabilityAction(assignmentId, "close");
    expect(closeResult).toEqual({ ok: true });

    let [row] = await db.select({ openAt: formAssignments.openAt, closeAt: formAssignments.closeAt }).from(formAssignments).where(eq(formAssignments.id, assignmentId)).limit(1);
    expect(classifyAssignmentStatus({ openAt: row.openAt, closeAt: row.closeAt, submissionStatus: null, now: new Date() })).toBe("overdue");

    // Reopen it — this is the exact real-world sequence that was broken: Open after a Close.
    const openResult = await setAssignmentAvailabilityAction(assignmentId, "open");
    expect(openResult).toEqual({ ok: true });

    [row] = await db.select({ openAt: formAssignments.openAt, closeAt: formAssignments.closeAt }).from(formAssignments).where(eq(formAssignments.id, assignmentId)).limit(1);
    expect(row.closeAt).toBeNull(); // the actual fix: Open must clear a stale close
    const status = classifyAssignmentStatus({ openAt: row.openAt, closeAt: row.closeAt, submissionStatus: null, now: new Date() });
    expect(status).toBe("available"); // not "overdue" — this is what participants were stuck seeing
  });

  it("clicking Open again on an already-open assignment is a harmless no-op (still available)", async () => {
    mockToken = adminToken;
    await setAssignmentAvailabilityAction(assignmentId, "open");
    const first = await setAssignmentAvailabilityAction(assignmentId, "open");
    expect(first).toEqual({ ok: true });

    const [row] = await db.select({ openAt: formAssignments.openAt, closeAt: formAssignments.closeAt }).from(formAssignments).where(eq(formAssignments.id, assignmentId)).limit(1);
    expect(classifyAssignmentStatus({ openAt: row.openAt, closeAt: row.closeAt, submissionStatus: null, now: new Date() })).toBe("available");
  });
});

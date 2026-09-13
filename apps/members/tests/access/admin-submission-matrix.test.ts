import { describe, it, expect, afterAll } from "vitest";
import { and, eq } from "drizzle-orm";
import { db } from "../../server/db/client";
import { cycleEnrollments, formAssignments, formVersions, formTemplates, formSubmissions } from "../../server/db/schema";
import { getSubmissionMatrixForCycle } from "../../server/admin/queries";
import { enrollmentFor, groupByNumber } from "../helpers/fixtures";

// Regression (2026-08-06): admin asked for a way to see who filled which quiz without opening
// each participant's card one at a time — getSubmissionMatrixForCycle is the query behind the
// group page's completion matrix. This checks the batched query itself reports the right thing
// for a submitted vs. never-started participant, and doesn't get confused across assignments.
describe("getSubmissionMatrixForCycle", () => {
  let insertedSubmissionId: string | undefined;

  afterAll(async () => {
    if (insertedSubmissionId) {
      await db.delete(formSubmissions).where(eq(formSubmissions.id, insertedSubmissionId));
    }
  });

  it("reports a submitted assignment for the participant who submitted it, and nothing for one who hasn't started", async () => {
    const group = await groupByNumber(3);
    const aliceEnrollmentId = await enrollmentFor("alice@example.test", 3);
    const bobEnrollmentId = await enrollmentFor("bob@example.test", 3);

    const [enrollment] = await db
      .select({ cycleId: cycleEnrollments.cycleId })
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.id, aliceEnrollmentId))
      .limit(1);

    const [pointA] = await db
      .select({ id: formAssignments.id })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(and(eq(formAssignments.cycleId, enrollment.cycleId), eq(formTemplates.type, "point_a")))
      .limit(1);

    const [existing] = await db
      .select({ id: formSubmissions.id })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.assignmentId, pointA.id), eq(formSubmissions.enrollmentId, aliceEnrollmentId)))
      .limit(1);
    if (existing) {
      await db.delete(formSubmissions).where(eq(formSubmissions.id, existing.id));
    }

    const [created] = await db
      .insert(formSubmissions)
      .values({ assignmentId: pointA.id, enrollmentId: aliceEnrollmentId, status: "submitted", submittedAt: new Date() })
      .returning();
    insertedSubmissionId = created.id;

    const matrix = await getSubmissionMatrixForCycle(enrollment.cycleId);

    expect(matrix.get(aliceEnrollmentId)?.get(pointA.id)?.status).toBe("submitted");
    expect(matrix.get(bobEnrollmentId)?.get(pointA.id)).toBeUndefined();
    // group #3 belongs to this org — sanity check the fixture actually resolved a real group,
    // not a stale/renumbered one, so a future reseed that changes group #3 fails loudly here.
    expect(group.number).toBe(3);
  });
});

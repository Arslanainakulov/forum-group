import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db } from "../../server/db/client";
import { groups, cycles, meetings, cycleEnrollments, groupMemberships, profiles, formAssignments, formVersions, formTemplates, organizations } from "../../server/db/schema";
import { createSession, destroySession } from "../../server/auth/session";
import { SESSION_COOKIE_NAME } from "../../server/auth/cookies";
import { actorByEmail } from "../helpers/fixtures";

// Same real-session-cookie mocking approach as tests/integration/submit-and-retry.test.ts — these
// admin actions call requireAuthenticated() internally (reads next/headers), so there's no way to
// pass an actor in directly; this exercises the actual production auth path, not a stand-in.
let mockToken: string | undefined;
vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => (name === SESSION_COOKIE_NAME && mockToken ? { value: mockToken } : undefined),
    set: () => {},
    delete: () => {},
  }),
}));

const { createGroupAction, createCycleAction, addParticipantAction, enrollExistingMembersForCycle } = await import(
  "../../server/admin/actions"
);

// A high, collision-free group number range reserved for this test file only — never overlaps
// the seeded groups #3/#7 or another test's temp numbers.
const TEST_GROUP_NUMBER = 88001;

describe("admin group management (create group / create cycle / add participant)", () => {
  const createdGroupIds: string[] = [];
  const createdProfileIds: string[] = [];
  let adminToken: string;
  let aliceToken: string;
  let facilitatorAToken: string;

  beforeAll(async () => {
    const admin = await actorByEmail("admin@example.test");
    const alice = await actorByEmail("alice@example.test");
    const facilitatorA = await actorByEmail("facilitator.a@example.test");
    adminToken = await createSession(admin.profileId);
    aliceToken = await createSession(alice.profileId);
    facilitatorAToken = await createSession(facilitatorA.profileId);
  });

  afterAll(async () => {
    await destroySession(adminToken);
    await destroySession(aliceToken);
    await destroySession(facilitatorAToken);

    if (createdGroupIds.length > 0) {
      const cycleRows = await db.select({ id: cycles.id }).from(cycles).where(inArray(cycles.groupId, createdGroupIds));
      const cycleIds = cycleRows.map((c) => c.id);
      if (cycleIds.length > 0) {
        await db.delete(cycleEnrollments).where(inArray(cycleEnrollments.cycleId, cycleIds));
        // createCycleAction now also wires up assignments against the org's real (seeded) form
        // versions — those versions/templates/questions are shared fixtures and must NOT be
        // deleted, only the assignment rows this test's own temp cycles created.
        await db.delete(formAssignments).where(inArray(formAssignments.cycleId, cycleIds));
        await db.delete(meetings).where(inArray(meetings.cycleId, cycleIds));
        await db.delete(cycles).where(inArray(cycles.id, cycleIds));
      }
      await db.delete(groupMemberships).where(inArray(groupMemberships.groupId, createdGroupIds));
      await db.delete(groups).where(inArray(groups.id, createdGroupIds));
    }
    if (createdProfileIds.length > 0) {
      await db.delete(profiles).where(inArray(profiles.id, createdProfileIds));
    }
  });

  it("an org admin can create a group; a second group with the same number is refused", async () => {
    mockToken = adminToken;

    const first = await createGroupAction(TEST_GROUP_NUMBER, "Test Group (temp)");
    expect(first.ok).toBe(true);
    if (first.ok) createdGroupIds.push(first.groupId);

    const dup = await createGroupAction(TEST_GROUP_NUMBER, "Duplicate Number (temp)");
    expect(dup).toEqual({ ok: false, error: "number_taken" });
  });

  it("a non-admin (Alice, a participant) cannot create a group", async () => {
    mockToken = aliceToken;

    const before = await db.select().from(groups).where(eq(groups.number, TEST_GROUP_NUMBER + 1));
    expect(before).toHaveLength(0);

    const result = await createGroupAction(TEST_GROUP_NUMBER + 1, "Should never exist");
    expect(result).toEqual({ ok: false, error: "forbidden" });

    const after = await db.select().from(groups).where(eq(groups.number, TEST_GROUP_NUMBER + 1));
    expect(after).toHaveLength(0);
  });

  it("creates in the selected admin organization and rejects an unrelated organization", async () => {
    mockToken = adminToken;
    const [ownOrg] = await db.select({ id: organizations.id }).from(organizations).limit(1);
    const result = await createGroupAction(TEST_GROUP_NUMBER + 3, "Selected organization group", ownOrg.id);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected group creation");
    createdGroupIds.push(result.groupId);
    const [created] = await db.select().from(groups).where(eq(groups.id, result.groupId));
    expect(created.organizationId).toBe(ownOrg.id);

    const denied = await createGroupAction(TEST_GROUP_NUMBER + 4, "Wrong organization", "00000000-0000-0000-0000-000000000001");
    expect(denied).toEqual({ ok: false, error: "forbidden" });
  });

  it("creates a cycle with 12 weekly meetings; a second active cycle for the same group is refused", async () => {
    mockToken = adminToken;
    const groupId = createdGroupIds[0];
    expect(groupId).toBeTruthy();

    const result = await createCycleAction(groupId, 1, "2026-09-01");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected success");

    const meetingRows = await db.select().from(meetings).where(eq(meetings.cycleId, result.cycleId)).orderBy(meetings.number);
    expect(meetingRows).toHaveLength(12);
    expect(meetingRows[0].number).toBe(1);
    expect(meetingRows[11].number).toBe(12);
    const daysBetween = (meetingRows[1].scheduledAt.getTime() - meetingRows[0].scheduledAt.getTime()) / (1000 * 60 * 60 * 24);
    expect(daysBetween).toBe(7);

    // The org's 5 real form types (seeded) must all get wired up automatically — otherwise the
    // group page's "Анкеты цикла" list would be empty and admin would have nothing to open/close.
    const assignmentRows = await db
      .select({ id: formAssignments.id, meetingId: formAssignments.meetingId, type: formTemplates.type })
      .from(formAssignments)
      .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
      .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
      .where(eq(formAssignments.cycleId, result.cycleId));
    const countByType = new Map<string, number>();
    for (const a of assignmentRows) countByType.set(a.type, (countByType.get(a.type) ?? 0) + 1);
    expect(countByType.get("point_a")).toBe(1);
    expect(countByType.get("goals")).toBe(1);
    expect(countByType.get("weekly")).toBe(10); // meetings 3-12
    expect(countByType.get("post_meeting")).toBe(11); // meetings 2-12
    expect(countByType.get("final")).toBe(1);

    const second = await createCycleAction(groupId, 2, "2026-09-08");
    expect(second).toEqual({ ok: false, error: "active_cycle_exists" });
  });

  it("adds a participant with a phone and issues a one-time password; a taken phone is refused", async () => {
    mockToken = adminToken;
    const groupId = createdGroupIds[0];
    const phone = "+77010009999";

    const result = await addParticipantAction(groupId, "Test Participant (temp)", phone, "participant");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected success");
    expect(result.password).toMatch(/^[A-Za-z0-9]{10}$/);

    const [profile] = await db.select().from(profiles).where(eq(profiles.phone, phone)).limit(1);
    expect(profile).toBeTruthy();
    createdProfileIds.push(profile.id);
    expect(profile.mustChangePassword).toBe(true);

    // The group had an active cycle by this point (created in the previous test), so adding a
    // participant must also enroll them in it — not just create the membership.
    const [membership] = await db.select().from(groupMemberships).where(eq(groupMemberships.profileId, profile.id)).limit(1);
    const enrollment = await db.select().from(cycleEnrollments).where(eq(cycleEnrollments.groupMembershipId, membership.id));
    expect(enrollment.length).toBe(1);

    const dup = await addParticipantAction(groupId, "Someone Else", phone, "participant");
    expect(dup).toEqual({ ok: false, error: "phone_taken" });
  });

  it("regression (2026-08-06): participants added to a group BEFORE its cycle exists still get enrolled once the cycle is created", async () => {
    // This is the real-world order of operations — a group's people are added first, the cycle
    // (with its meeting schedule) is created afterwards once dates are settled — and it's exactly
    // the order the original bug never covered: createCycleAction created the cycle/meetings/
    // assignments but never enrolled anyone already in the group, only addParticipantAction did
    // that (and only for people added AFTER a cycle already existed). Every one of Группа 1's 12
    // real participants hit this in production: zero cycle_enrollments rows, "Цикл ещё не
    // назначен" for all of them — the actual root cause behind "boss doesn't see quizzes,
    // nothing opens", more fundamental than the assignment-status bug fixed alongside it.
    mockToken = adminToken;

    const group = await createGroupAction(TEST_GROUP_NUMBER + 2, "Pre-existing Members Group (temp)");
    expect(group.ok).toBe(true);
    if (!group.ok) throw new Error("expected success");
    createdGroupIds.push(group.groupId);

    const before = await addParticipantAction(group.groupId, "Early Participant (temp)", "+77010009997", "participant");
    expect(before.ok).toBe(true);
    if (!before.ok) throw new Error("expected success");
    const [earlyProfile] = await db.select().from(profiles).where(eq(profiles.phone, "+77010009997")).limit(1);
    createdProfileIds.push(earlyProfile.id);
    const [earlyMembership] = await db.select().from(groupMemberships).where(eq(groupMemberships.profileId, earlyProfile.id)).limit(1);

    // No cycle exists yet for this group — addParticipantAction correctly can't enroll into
    // something that doesn't exist yet.
    const enrollmentBeforeCycle = await db
      .select()
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.groupMembershipId, earlyMembership.id));
    expect(enrollmentBeforeCycle).toHaveLength(0);

    const cycle = await createCycleAction(group.groupId, 1, "2026-09-01");
    expect(cycle.ok).toBe(true);
    if (!cycle.ok) throw new Error("expected success");

    const enrollmentAfterCycle = await db
      .select()
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.groupMembershipId, earlyMembership.id));
    expect(enrollmentAfterCycle).toHaveLength(1);
    expect(enrollmentAfterCycle[0].cycleId).toBe(cycle.cycleId);

    // enrollExistingMembersForCycle must also be safe to call again directly (the shape a
    // backfill script for already-broken production data would use) — no duplicate row, no error.
    await enrollExistingMembersForCycle(group.groupId, cycle.cycleId);
    const afterSecondCall = await db
      .select()
      .from(cycleEnrollments)
      .where(eq(cycleEnrollments.groupMembershipId, earlyMembership.id));
    expect(afterSecondCall).toHaveLength(1);
  });

  it("a facilitator of a different group (not an org admin) cannot add a participant here", async () => {
    mockToken = facilitatorAToken;
    const groupId = createdGroupIds[0];
    const before = await db.select().from(profiles).where(eq(profiles.phone, "+77010009998"));
    expect(before).toHaveLength(0);

    // facilitator.a@example.test facilitates group #3, not this temp group, and is not an org
    // admin either way — addParticipantAction must reject regardless of which group is targeted.
    const result = await addParticipantAction(groupId, "Should Not Be Added", "+77010009998", "participant");
    expect(result).toEqual({ ok: false, error: "forbidden" });

    const after = await db.select().from(profiles).where(eq(profiles.phone, "+77010009998"));
    expect(after).toHaveLength(0);
  });
});

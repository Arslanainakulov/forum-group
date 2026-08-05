// Synthetic seed data only. Never real participants, never real answers.
// Alice/Bob (+ Carol/Dave for the second, isolation-test group) are fictional test users,
// per CLAUDE.md and 11-project-structure.md's fixture guidance.
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { pointAQuestions } from "./content/point-a";
import { goalsQuestions } from "./content/goals";
import { weeklyQuestions } from "./content/weekly";
import { postMeetingQuestions } from "./content/post-meeting";
import { finalQuestions } from "./content/final";
import type { QuestionSpec } from "./content/types";
import { hashPassword } from "../auth/password";

// Every synthetic dev/test account shares this one password so the whole roster can be
// logged in and out of quickly while testing — never used for a real participant, who
// each get a unique admin-issued password via resetParticipantPasswordAction instead.
const DEV_TEST_PASSWORD = "forum-dev-2026";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local first.");
}

const sql = postgres(process.env.DATABASE_URL);
const db = drizzle(sql, { schema });

const ALMATY_TZ = "Asia/Almaty";

/** Every Tuesday 17:00 Asia/Almaty (UTC+5) = 12:00 UTC, starting from `firstTuesday`. */
function meetingDates(firstTuesdayIso: string, count: number): Date[] {
  const dates: Date[] = [];
  const first = new Date(`${firstTuesdayIso}T12:00:00.000Z`);
  for (let i = 0; i < count; i++) {
    const d = new Date(first);
    d.setUTCDate(d.getUTCDate() + i * 7);
    dates.push(d);
  }
  return dates;
}

async function insertFormTemplate(
  organizationId: string,
  type: string,
  name: string,
  questions: QuestionSpec[]
) {
  const [template] = await db
    .insert(schema.formTemplates)
    .values({ organizationId, type, name })
    .returning();

  const [version] = await db
    .insert(schema.formVersions)
    .values({
      templateId: template.id,
      version: 1,
      status: "published",
      publishedAt: new Date(),
    })
    .returning();

  if (questions.length > 0) {
    await db.insert(schema.formQuestions).values(
      questions.map((q) => ({
        versionId: version.id,
        questionKey: q.key,
        order: q.order,
        type: q.type,
        text: q.text,
        required: q.required,
        config: q.config ?? {},
      }))
    );
  }

  return { template, version };
}

async function main() {
  console.log("Seeding synthetic Forum Group OS P0 data...");

  // ---- Organization -------------------------------------------------------
  const [org] = await db
    .insert(schema.organizations)
    .values({ name: "Forum Group (dev/synthetic)" })
    .returning();

  // ---- Profiles (all synthetic test identities) ---------------------------
  const devPasswordHash = await hashPassword(DEV_TEST_PASSWORD);
  const devAuthFields = { passwordHash: devPasswordHash, mustChangePassword: false };

  const [admin] = await db
    .insert(schema.profiles)
    .values({ fullName: "Admin User", email: "admin@example.test", phone: "+77010000001", ...devAuthFields })
    .returning();
  const [facilitatorA] = await db
    .insert(schema.profiles)
    .values({
      fullName: "Facilitator A",
      email: "facilitator.a@example.test",
      phone: "+77010000002",
      ...devAuthFields,
    })
    .returning();
  const [facilitatorB] = await db
    .insert(schema.profiles)
    .values({
      fullName: "Facilitator B",
      email: "facilitator.b@example.test",
      phone: "+77010000003",
      ...devAuthFields,
    })
    .returning();
  const [alice] = await db
    .insert(schema.profiles)
    .values({ fullName: "Alice", email: "alice@example.test", phone: "+77010000004", ...devAuthFields })
    .returning();
  const [bob] = await db
    .insert(schema.profiles)
    .values({ fullName: "Bob", email: "bob@example.test", phone: "+77010000005", ...devAuthFields })
    .returning();
  const [carol] = await db
    .insert(schema.profiles)
    .values({ fullName: "Carol", email: "carol@example.test", phone: "+77010000006", ...devAuthFields })
    .returning();
  const [dave] = await db
    .insert(schema.profiles)
    .values({ fullName: "Dave", email: "dave@example.test", phone: "+77010000007", ...devAuthFields })
    .returning();

  await db.insert(schema.organizationMemberships).values({
    organizationId: org.id,
    profileId: admin.id,
    role: "admin",
  });

  // ---- Groups ---------------------------------------------------------------
  // Group #3 is the real pilot group's number (DEC-003) — the number itself is not
  // personal data. Group #7 exists only so access-isolation tests have a second,
  // unrelated group/facilitator/participants to prove against.
  const [group3] = await db
    .insert(schema.groups)
    .values({ organizationId: org.id, number: 3, name: "Форум-группа №3" })
    .returning();
  const [group7] = await db
    .insert(schema.groups)
    .values({ organizationId: org.id, number: 7, name: "Форум-группа №7 (isolation test)" })
    .returning();

  const [facA_membership] = await db
    .insert(schema.groupMemberships)
    .values({ groupId: group3.id, profileId: facilitatorA.id, role: "facilitator" })
    .returning();
  const [alice_membership] = await db
    .insert(schema.groupMemberships)
    .values({ groupId: group3.id, profileId: alice.id, role: "participant" })
    .returning();
  const [bob_membership] = await db
    .insert(schema.groupMemberships)
    .values({ groupId: group3.id, profileId: bob.id, role: "participant" })
    .returning();

  await db.insert(schema.groupMemberships).values({
    groupId: group7.id,
    profileId: facilitatorB.id,
    role: "facilitator",
  });
  const [carol_membership] = await db
    .insert(schema.groupMemberships)
    .values({ groupId: group7.id, profileId: carol.id, role: "participant" })
    .returning();
  const [dave_membership] = await db
    .insert(schema.groupMemberships)
    .values({ groupId: group7.id, profileId: dave.id, role: "participant" })
    .returning();

  // ---- Cycles + meetings ------------------------------------------------
  // Real schedule confirmed by Соглашение_участника.pdf: 12 weekly meetings, every Tuesday 17:00-21:00 Almaty.
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD, local seed run date
  const dates3 = meetingDates(today, 12);

  const [cycle3] = await db
    .insert(schema.cycles)
    .values({
      groupId: group3.id,
      number: 1,
      startOn: today,
      timezone: ALMATY_TZ,
      status: "active",
    })
    .returning();

  const meetingTopics: Record<number, string> = {
    1: "Синхронизация и теоретический блок",
    2: "Постановка, декомпозиция и защита целей",
  };
  const meetings3 = await db
    .insert(schema.meetings)
    .values(
      dates3.map((scheduledAt, i) => ({
        cycleId: cycle3.id,
        number: i + 1,
        scheduledAt,
        topic: meetingTopics[i + 1] ?? "Живой разбор и сопровождение процесса",
        status: i === 0 ? "scheduled" : "scheduled",
      }))
    )
    .returning();

  const [alice_enrollment] = await db
    .insert(schema.cycleEnrollments)
    .values({ cycleId: cycle3.id, groupMembershipId: alice_membership.id })
    .returning();
  const [bob_enrollment] = await db
    .insert(schema.cycleEnrollments)
    .values({ cycleId: cycle3.id, groupMembershipId: bob_membership.id })
    .returning();

  // ---- Payments (operational status only, entered by admin — no payment processing) ----
  await db.insert(schema.paymentRecords).values([
    {
      enrollmentId: alice_enrollment.id,
      amount: "500000",
      currency: "KZT",
      purpose: "Форум-группа №3 · Цикл 1",
      dueOn: today,
      paidOn: today,
      status: "paid",
    },
    {
      enrollmentId: bob_enrollment.id,
      amount: "500000",
      currency: "KZT",
      purpose: "Форум-группа №3 · Цикл 1",
      dueOn: dates3[1].toISOString().slice(0, 10),
      status: "pending",
    },
  ]);

  // ---- Documents (admin-approved links, cycle-wide — real, non-personal titles from
  // files from boss/_converted/FG_Правила_и_Ценности.md; URLs are placeholders until a
  // real approved link is provided) ----
  await db.insert(schema.documents).values([
    {
      cycleId: cycle3.id,
      title: "Правила и ценности",
      url: "https://example.com/forum-group/rules-and-values-placeholder.pdf",
    },
    {
      cycleId: cycle3.id,
      title: "Соглашение участника",
      url: "https://example.com/forum-group/participant-agreement-placeholder.pdf",
    },
  ]);

  // Group #7's cycle: minimal, just enough for isolation tests (Slice B) to have a second dataset.
  const dates7 = meetingDates(today, 2);
  const [cycle7] = await db
    .insert(schema.cycles)
    .values({ groupId: group7.id, number: 1, startOn: today, timezone: ALMATY_TZ, status: "active" })
    .returning();
  await db.insert(schema.meetings).values(
    dates7.map((scheduledAt, i) => ({
      cycleId: cycle7.id,
      number: i + 1,
      scheduledAt,
      topic: meetingTopics[i + 1] ?? undefined,
    }))
  );
  await db.insert(schema.cycleEnrollments).values([
    { cycleId: cycle7.id, groupMembershipId: carol_membership.id },
    { cycleId: cycle7.id, groupMembershipId: dave_membership.id },
  ]);

  // ---- Form templates/versions/questions (real content, see FORM_CONTENT_MAPPING.md) ----
  const { version: pointAVersion } = await insertFormTemplate(
    org.id,
    "point_a",
    "Точка А участника",
    pointAQuestions
  );
  const { version: goalsVersion } = await insertFormTemplate(
    org.id,
    "goals",
    "Цель на цикл",
    goalsQuestions
  );
  const { version: weeklyVersion } = await insertFormTemplate(
    org.id,
    "weekly",
    "Еженедельный отчёт",
    weeklyQuestions
  );
  const { version: postMeetingVersion } = await insertFormTemplate(
    org.id,
    "post_meeting",
    "Итог разбора и план действий",
    postMeetingQuestions
  );
  const { version: finalVersion } = await insertFormTemplate(org.id, "final", "Итоги цикла и NPS", finalQuestions);
  // ---- Assignments for group #3's cycle ----------------------------------
  // Точка А: fills before meeting 1. The doc's own rule is "editable until the cycle starts,
  // then hold as a snapshot", which originally meant closeAt = meeting 1's date — but that date
  // is always "today at a fixed clock time" (see meetingDates() above) while openAt is the
  // actual insert time, so on any seed run after that fixed time closeAt ends up *before*
  // openAt: an inverted window that permanently overdue-blocks the assignment for everyone
  // (found live on 2026-08-05, see work/current-state — fixed there with a one-off UPDATE;
  // fixed here at the source so a fresh seed never reproduces it). closeAt is left open-ended;
  // admin closes it manually via the group page when actually ready.
  const [pointAAssignment] = await db
    .insert(schema.formAssignments)
    .values({
      versionId: pointAVersion.id,
      cycleId: cycle3.id,
      openAt: new Date(cycle3.createdAt),
      closeAt: null,
      required: true,
      latePolicy: "allowed_marked_late",
    })
    .returning();
  void pointAAssignment;

  // Goals: one assignment for the whole cycle, opens after meeting 1, closes before meeting 2.
  const [goalsAssignment] = await db
    .insert(schema.formAssignments)
    .values({
      versionId: goalsVersion.id,
      cycleId: cycle3.id,
      openAt: meetings3[0].scheduledAt,
      closeAt: meetings3[1].scheduledAt,
      required: true,
      latePolicy: "allowed_marked_late",
    })
    .returning();

  // Weekly: one assignment per meeting 3-12, due 15:00 the day before (per Анкета 3's own rule).
  const weeklyAssignments = await db
    .insert(schema.formAssignments)
    .values(
      meetings3.slice(2).map((m) => {
        const closeAt = new Date(m.scheduledAt);
        closeAt.setUTCDate(closeAt.getUTCDate() - 1);
        closeAt.setUTCHours(10, 0, 0, 0); // 15:00 Almaty (UTC+5) the day before
        const openAt = new Date(meetings3[m.number - 2].scheduledAt); // opens right after the prior meeting
        return {
          versionId: weeklyVersion.id,
          cycleId: cycle3.id,
          meetingId: m.id,
          openAt,
          closeAt,
          required: true,
          latePolicy: "allowed_marked_late",
        };
      })
    )
    .returning();

  // Post-meeting: one assignment per meeting 2-12 (meeting 1 is theory/sync, no personal debrief).
  const postMeetingAssignments = await db
    .insert(schema.formAssignments)
    .values(
      meetings3.slice(1).map((m) => ({
        versionId: postMeetingVersion.id,
        cycleId: cycle3.id,
        meetingId: m.id,
        openAt: m.scheduledAt,
        closeAt: new Date(new Date(m.scheduledAt).getTime() + 12 * 60 * 60 * 1000), // 12h edit window
        required: true,
        latePolicy: "blocked",
      }))
    )
    .returning();

  // Final/NPS: one cycle-level assignment tied to the last meeting. openAt is meeting 12's date
  // (weeks away on a freshly seeded cycle) so it correctly shows "Недоступен" until then; admin
  // can still open it early any time via the group page's Открыть button, same override every
  // other assignment already supports. closeAt is left open-ended — admin closes it manually.
  const [finalAssignment] = await db
    .insert(schema.formAssignments)
    .values({
      versionId: finalVersion.id,
      cycleId: cycle3.id,
      meetingId: meetings3[11].id,
      openAt: meetings3[11].scheduledAt,
      closeAt: null,
      required: true,
      latePolicy: "allowed_marked_late",
    })
    .returning();
  void finalAssignment;

  // ---- Sample submissions: prove the pipeline end-to-end with fake data --
  // Alice: submitted goals form -> projects into a canonical `goals` row.
  const [aliceGoalsSubmission] = await db
    .insert(schema.formSubmissions)
    .values({
      assignmentId: goalsAssignment.id,
      enrollmentId: alice_enrollment.id,
      status: "submitted",
      currentStep: goalsQuestions.length,
      submittedAt: new Date(),
    })
    .returning();

  const goalsQuestionRows = await db.query.formQuestions.findMany({
    where: (q, { eq }) => eq(q.versionId, goalsVersion.id),
  });
  const goalsByKey = new Map(goalsQuestionRows.map((q) => [q.questionKey, q]));
  const fakeGoalAnswers: Record<string, unknown> = {
    goal_result: "Увеличить оборот тестового продукта (пример, синтетические данные)",
    goal_baseline_value: "1000",
    goal_target_value: "1500",
    goal_due_date: dates3[11].toISOString().slice(0, 10),
    goal_proof: "Подписанный отчёт по выручке за месяц (пример)",
    goal_one_sentence:
      "К концу цикла перейти от 1000 к 1500 условных единиц, подтверждение — отчёт по выручке.",
    goal_importance: 8,
    goal_confidence: 7,
  };
  await db.insert(schema.formAnswers).values(
    Object.entries(fakeGoalAnswers)
      .filter(([key]) => goalsByKey.has(key))
      .map(([key, value]) => ({
        submissionId: aliceGoalsSubmission.id,
        questionId: goalsByKey.get(key)!.id,
        value,
      }))
  );
  await db.insert(schema.goals).values({
    enrollmentId: alice_enrollment.id,
    kind: "primary",
    text: fakeGoalAnswers.goal_one_sentence as string,
    successCriteria: fakeGoalAnswers.goal_proof as string,
    targetDate: fakeGoalAnswers.goal_due_date as string,
    sourceSubmissionId: aliceGoalsSubmission.id,
  });

  // Bob: draft goals form (proves resume-draft state exists at the data level).
  const [bobGoalsSubmission] = await db
    .insert(schema.formSubmissions)
    .values({
      assignmentId: goalsAssignment.id,
      enrollmentId: bob_enrollment.id,
      status: "draft",
      currentStep: 3,
    })
    .returning();
  const bobDraftAnswers: Record<string, unknown> = {
    participant: "Bob",
    company_name: "Test Co (synthetic)",
    avg_monthly_revenue: { amount: 5000, currency: "KZT" },
  };
  await db.insert(schema.formAnswers).values(
    Object.entries(bobDraftAnswers)
      .filter(([key]) => goalsByKey.has(key))
      .map(([key, value]) => ({
        submissionId: bobGoalsSubmission.id,
        questionId: goalsByKey.get(key)!.id,
        value,
      }))
  );

  // Alice: submitted post-meeting commitment for meeting 2 -> projects into `commitments`.
  const meeting2PostAssignment = postMeetingAssignments[0]; // meetings3.slice(1)[0] === meeting number 2
  const [alicePostMeetingSubmission] = await db
    .insert(schema.formSubmissions)
    .values({
      assignmentId: meeting2PostAssignment.id,
      enrollmentId: alice_enrollment.id,
      status: "submitted",
      currentStep: postMeetingQuestions.length,
      submittedAt: new Date(),
    })
    .returning();
  await db.insert(schema.commitments).values({
    enrollmentId: alice_enrollment.id,
    meetingId: meetings3[1].id,
    action: "Отправить тестовое предложение трём клиентам (пример, синтетические данные)",
    dueOn: dates3[2].toISOString().slice(0, 10),
    doneCriteria: "Три отправленных предложения с подтверждением получения",
    sourceSubmissionId: alicePostMeetingSubmission.id,
  });

  void weeklyAssignments; // seeded for the pilot cycle; no sample weekly submissions yet (meetings 3-12 are in the future)

  // ---- Historical (completed) cycle for Alice — synthetic stand-in for an imported past cycle,
  // proving the "Мой прогресс" past-cycles section and the provenance columns (source_*) work
  // end-to-end. Cycle number 0 marks it as clearly synthetic/before the current numbered cycle;
  // a real historical-progress import uses its own real cycle number instead. ----
  const [historicalCycle] = await db
    .insert(schema.cycles)
    .values({
      groupId: group3.id,
      number: 0,
      startOn: "2026-02-03",
      endOn: "2026-04-21",
      timezone: ALMATY_TZ,
      status: "completed",
    })
    .returning();
  const [aliceHistoricalEnrollment] = await db
    .insert(schema.cycleEnrollments)
    .values({ cycleId: historicalCycle.id, groupMembershipId: alice_membership.id, status: "active" })
    .returning();
  const [historicalMeeting2] = await db
    .insert(schema.meetings)
    .values({
      cycleId: historicalCycle.id,
      number: 2,
      scheduledAt: new Date("2026-02-17T12:00:00.000Z"),
      topic: "Защита целей (импортировано из архива)",
      status: "completed",
    })
    .returning();
  const [historicalGoalsAssignment] = await db
    .insert(schema.formAssignments)
    .values({
      versionId: goalsVersion.id,
      cycleId: historicalCycle.id,
      openAt: new Date("2026-02-10T12:00:00.000Z"),
      closeAt: new Date("2026-02-17T12:00:00.000Z"),
      required: true,
      latePolicy: "allowed_marked_late",
    })
    .returning();
  const [aliceHistoricalSubmission] = await db
    .insert(schema.formSubmissions)
    .values({
      assignmentId: historicalGoalsAssignment.id,
      enrollmentId: aliceHistoricalEnrollment.id,
      status: "submitted",
      currentStep: goalsQuestions.length,
      submittedAt: new Date("2026-02-17T10:00:00.000Z"),
      sourceSubmissionId: "synthetic-import-alice-cycle0-goals",
    })
    .returning();
  await db.insert(schema.formAnswers).values([
    {
      submissionId: aliceHistoricalSubmission.id,
      questionId: goalsByKey.get("goal_one_sentence")!.id,
      value: "Пример из прошлого цикла (синтетические данные, импортировано).",
    },
  ]);
  await db.insert(schema.goals).values({
    enrollmentId: aliceHistoricalEnrollment.id,
    kind: "primary",
    text: "Пример из прошлого цикла (синтетические данные, импортировано).",
    status: "achieved",
    sourceSubmissionId: aliceHistoricalSubmission.id,
    sourceGoalId: "synthetic-import-alice-cycle0-goal",
  });
  await db.insert(schema.commitments).values({
    enrollmentId: aliceHistoricalEnrollment.id,
    meetingId: historicalMeeting2.id,
    action: "Пример обещания из прошлого цикла (синтетические данные, импортировано).",
    status: "completed",
    sourceSubmissionId: aliceHistoricalSubmission.id,
    sourceCommitmentId: "synthetic-import-alice-cycle0-commitment",
  });

  console.log("Seed complete:");
  console.log(`  organization: ${org.id}`);
  console.log(`  group #3 (pilot): ${group3.id} — facilitator A, Alice, Bob`);
  console.log(`  group #7 (isolation test): ${group7.id} — facilitator B, Carol, Dave`);
  console.log(`  form templates: point_a, goals, weekly, post_meeting (published v1)`);
  console.log(`  assignments: 1 point_a + 1 goals + ${weeklyAssignments.length} weekly + ${postMeetingAssignments.length} post_meeting`);
  console.log(`  dev login: any seeded phone above + password "${DEV_TEST_PASSWORD}"`);

  await sql.end();
}

main().catch(async (err) => {
  console.error(err);
  await sql.end();
  process.exit(1);
});

import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { and, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../server/db/schema";
import {
  isSyntheticTarget,
  resolveOrganization,
  type Database,
  type DatabaseExecutor,
  type OrganizationTarget,
} from "../import-participants/run";
import { isLoopbackDatabaseUrl, normalizePhone, SafeImportError } from "../import-participants/core";
import { validateHistoricalProgressPackage, PackageValidationError, type HistoricalProgressPackage, type PackageParticipant } from "./core";

const USAGE = `Usage:
  pnpm import:progress <package.json> --organization <uuid-or-exact-name> [options]

Options:
  --apply                       Write changes (default is a read-only dry-run)
  --allow-synthetic-target      Permit writes to a demo target; local databases only
  --help                        Show this help

Every participant referenced in the package must already have a profile and an active group
membership in the target group (run scripts/import-participants first, or register them through
the admin panel). This script only adds a historical cycle enrollment and its submissions,
answers, goals, and commitments — it never creates a profile.`;

interface RunOptions {
  packagePath: string;
  organization: string;
  apply: boolean;
  allowSyntheticTarget: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): RunOptions {
  let packagePath = "";
  let organization = "";
  let apply = false;
  let allowSyntheticTarget = false;
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (arg === "--organization") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) throw new SafeImportError("--organization requires a value");
      organization = value.trim();
      i++;
    } else if (arg === "--apply") {
      apply = true;
    } else if (arg === "--allow-synthetic-target") {
      allowSyntheticTarget = true;
    } else if (arg.startsWith("-")) {
      throw new SafeImportError(`Unknown option: ${arg}`);
    } else if (!packagePath) {
      packagePath = arg;
    } else {
      throw new SafeImportError("Only one positional package path is allowed");
    }
  }

  if (!help && !packagePath) throw new SafeImportError("A positional package.json path is required");
  if (!help && !organization) throw new SafeImportError("--organization is required (UUID or exact name)");
  return { packagePath, organization, apply, allowSyntheticTarget, help };
}

export interface Summary {
  participantsResolved: number;
  cycleEnrollmentsCreated: number;
  cycleEnrollmentsReused: number;
  submissionsCreated: number;
  submissionsAlreadyPresent: number;
  answersCreated: number;
  goalsCreated: number;
  goalsAlreadyPresent: number;
  commitmentsCreated: number;
  commitmentsAlreadyPresent: number;
  assignmentsCreated: number;
  assignmentsReused: number;
}

export function emptySummary(): Summary {
  return {
    participantsResolved: 0,
    cycleEnrollmentsCreated: 0,
    cycleEnrollmentsReused: 0,
    submissionsCreated: 0,
    submissionsAlreadyPresent: 0,
    answersCreated: 0,
    goalsCreated: 0,
    goalsAlreadyPresent: 0,
    commitmentsCreated: 0,
    commitmentsAlreadyPresent: 0,
    assignmentsCreated: 0,
    assignmentsReused: 0,
  };
}

function rowError(sourceParticipantId: string, message: string): SafeImportError {
  return new SafeImportError(`Historical import failed for source_participant_id "${sourceParticipantId}": ${message}`);
}

async function resolveGroup(executor: DatabaseExecutor, organizationId: string, groupNumber: number) {
  const rows = await executor
    .select()
    .from(schema.groups)
    .where(and(eq(schema.groups.organizationId, organizationId), eq(schema.groups.number, groupNumber)))
    .limit(1);
  if (!rows[0]) throw new SafeImportError(`No group #${groupNumber} in the selected organization — create it before importing.`);
  return rows[0];
}

async function resolveCycle(executor: DatabaseExecutor, groupId: string, cycleNumber: number) {
  const rows = await executor
    .select()
    .from(schema.cycles)
    .where(and(eq(schema.cycles.groupId, groupId), eq(schema.cycles.number, cycleNumber)))
    .limit(1);
  if (!rows[0]) {
    throw new SafeImportError(
      `No cycle #${cycleNumber} in the selected group — create the (completed) historical cycle and its meetings before importing.`
    );
  }
  return rows[0];
}

async function processParticipant(
  executor: DatabaseExecutor,
  organization: OrganizationTarget,
  group: Awaited<ReturnType<typeof resolveGroup>>,
  cycle: Awaited<ReturnType<typeof resolveCycle>>,
  participant: PackageParticipant,
  summary: Summary
): Promise<void> {
  const email = participant.identity.email.trim().toLowerCase();
  const phone = normalizePhone(participant.identity.phone);
  if (!phone) throw rowError(participant.source_participant_id, "phone did not normalize (should have been caught by validation)");

  // Identity resolution: match an EXISTING profile only — this importer never creates one. Per
  // the documented order of operations, roster/admin registration happens first; this just
  // attaches history to an account that's already real.
  const matches = await executor
    .select()
    .from(schema.profiles)
    .where(and(eq(schema.profiles.email, email)))
    .limit(2);
  if (matches.length === 0) {
    throw rowError(
      participant.source_participant_id,
      `no profile found for email ${email} — register this participant (roster import or admin panel) before importing their history`
    );
  }
  if (matches.length > 1) throw rowError(participant.source_participant_id, "multiple profiles match this email");
  const profile = matches[0];
  const storedPhone = normalizePhone(profile.phone ?? "");
  if (storedPhone && storedPhone !== phone) {
    throw rowError(participant.source_participant_id, "email matches a profile with a different phone — resolve manually, do not fuzzy-match");
  }
  summary.participantsResolved++;

  const memberships = await executor
    .select()
    .from(schema.groupMemberships)
    .where(
      and(
        eq(schema.groupMemberships.groupId, group.id),
        eq(schema.groupMemberships.profileId, profile.id),
        eq(schema.groupMemberships.role, "participant")
      )
    )
    .limit(2);
  if (memberships.length === 0) {
    throw rowError(participant.source_participant_id, "profile has no participant membership in the target group — register them first");
  }
  if (memberships.length > 1) throw rowError(participant.source_participant_id, "profile has conflicting memberships in this group");
  const membership = memberships[0];

  let enrollment = (
    await executor
      .select()
      .from(schema.cycleEnrollments)
      .where(and(eq(schema.cycleEnrollments.cycleId, cycle.id), eq(schema.cycleEnrollments.groupMembershipId, membership.id)))
      .limit(1)
  )[0];
  if (!enrollment) {
    const [created] = await executor
      .insert(schema.cycleEnrollments)
      .values({ cycleId: cycle.id, groupMembershipId: membership.id })
      .returning();
    enrollment = created;
    summary.cycleEnrollmentsCreated++;
  } else {
    summary.cycleEnrollmentsReused++;
  }

  const submissionIdBySourceId = new Map<string, string>();

  for (const s of participant.submissions) {
    const existing = (
      await executor.select().from(schema.formSubmissions).where(eq(schema.formSubmissions.sourceSubmissionId, s.source_submission_id)).limit(1)
    )[0];
    if (existing) {
      if (existing.enrollmentId !== enrollment.id) {
        throw rowError(
          participant.source_participant_id,
          `source_submission_id "${s.source_submission_id}" already exists but belongs to a different enrollment`
        );
      }
      submissionIdBySourceId.set(s.source_submission_id, existing.id);
      summary.submissionsAlreadyPresent++;
      continue;
    }

    const [template] = await executor
      .select()
      .from(schema.formTemplates)
      .where(and(eq(schema.formTemplates.organizationId, organization.id), eq(schema.formTemplates.type, s.form_type)))
      .limit(1);
    if (!template) {
      throw rowError(participant.source_participant_id, `no "${s.form_type}" form template exists in this organization`);
    }
    const [version] = await executor
      .select()
      .from(schema.formVersions)
      .where(and(eq(schema.formVersions.templateId, template.id), eq(schema.formVersions.version, s.form_version)))
      .limit(1);
    if (!version) {
      throw rowError(
        participant.source_participant_id,
        `no version ${s.form_version} of "${s.form_type}" exists — author the historical form version's questions before importing`
      );
    }

    let meetingId: string | null = null;
    if (s.meeting_number !== null) {
      const [meeting] = await executor
        .select()
        .from(schema.meetings)
        .where(and(eq(schema.meetings.cycleId, cycle.id), eq(schema.meetings.number, s.meeting_number)))
        .limit(1);
      if (!meeting) {
        throw rowError(participant.source_participant_id, `no meeting #${s.meeting_number} exists in the target cycle — create it first`);
      }
      meetingId = meeting.id;
    }

    let [assignment] = await executor
      .select()
      .from(schema.formAssignments)
      .where(
        and(
          eq(schema.formAssignments.versionId, version.id),
          eq(schema.formAssignments.cycleId, cycle.id),
          meetingId ? eq(schema.formAssignments.meetingId, meetingId) : isNull(schema.formAssignments.meetingId)
        )
      )
      .limit(1);
    if (!assignment) {
      const submittedOrUpdated = s.submitted_at ?? s.updated_at;
      const [created] = await executor
        .insert(schema.formAssignments)
        .values({
          versionId: version.id,
          cycleId: cycle.id,
          meetingId,
          openAt: new Date(s.created_at),
          closeAt: new Date(submittedOrUpdated),
          required: true,
          latePolicy: "allowed_marked_late",
        })
        .returning();
      assignment = created;
      summary.assignmentsCreated++;
    } else {
      summary.assignmentsReused++;
    }

    const questionRows = await executor.select().from(schema.formQuestions).where(eq(schema.formQuestions.versionId, version.id));
    const questionByKey = new Map(questionRows.map((q) => [q.questionKey, q]));

    const [submission] = await executor
      .insert(schema.formSubmissions)
      .values({
        assignmentId: assignment.id,
        enrollmentId: enrollment.id,
        status: s.status,
        currentStep: s.current_step,
        submittedAt: s.submitted_at ? new Date(s.submitted_at) : null,
        createdAt: new Date(s.created_at),
        updatedAt: new Date(s.updated_at),
        sourceSubmissionId: s.source_submission_id,
      })
      .returning();
    submissionIdBySourceId.set(s.source_submission_id, submission.id);
    summary.submissionsCreated++;

    const answerRows: (typeof schema.formAnswers.$inferInsert)[] = [];
    for (const [key, value] of Object.entries(s.answers)) {
      const question = questionByKey.get(key);
      if (!question) {
        throw rowError(
          participant.source_participant_id,
          `answer key "${key}" (submission ${s.source_submission_id}) does not exist in form version ${s.form_version} of "${s.form_type}" — never silently dropped, fix the package or the form version`
        );
      }
      answerRows.push({ submissionId: submission.id, questionId: question.id, value, savedAt: new Date(s.updated_at) });
    }
    if (answerRows.length > 0) {
      await executor.insert(schema.formAnswers).values(answerRows);
      summary.answersCreated += answerRows.length;
    }
  }

  for (const g of participant.goals) {
    const existing = (
      await executor.select().from(schema.goals).where(eq(schema.goals.sourceGoalId, g.source_goal_id)).limit(1)
    )[0];
    if (existing) {
      summary.goalsAlreadyPresent++;
      continue;
    }
    const submissionId = submissionIdBySourceId.get(g.source_submission_id);
    if (!submissionId) throw rowError(participant.source_participant_id, `goal ${g.source_goal_id} references an unresolved submission`);
    await executor.insert(schema.goals).values({
      enrollmentId: enrollment.id,
      kind: g.kind,
      text: g.text,
      successCriteria: g.success_criteria,
      targetDate: g.target_date,
      status: g.status,
      sourceSubmissionId: submissionId,
      sourceGoalId: g.source_goal_id,
      createdAt: new Date(g.created_at),
      updatedAt: new Date(g.updated_at),
    });
    summary.goalsCreated++;
  }

  for (const c of participant.commitments) {
    const existing = (
      await executor.select().from(schema.commitments).where(eq(schema.commitments.sourceCommitmentId, c.source_commitment_id)).limit(1)
    )[0];
    if (existing) {
      summary.commitmentsAlreadyPresent++;
      continue;
    }
    const submissionId = submissionIdBySourceId.get(c.source_submission_id);
    if (!submissionId) {
      throw rowError(participant.source_participant_id, `commitment ${c.source_commitment_id} references an unresolved submission`);
    }
    const [meeting] = await executor
      .select()
      .from(schema.meetings)
      .where(and(eq(schema.meetings.cycleId, cycle.id), eq(schema.meetings.number, c.meeting_number)))
      .limit(1);
    if (!meeting) {
      throw rowError(participant.source_participant_id, `commitment ${c.source_commitment_id} references meeting #${c.meeting_number}, which doesn't exist in the target cycle`);
    }
    await executor.insert(schema.commitments).values({
      enrollmentId: enrollment.id,
      meetingId: meeting.id,
      action: c.action,
      dueOn: c.due_on,
      doneCriteria: c.done_criteria,
      status: c.status,
      sourceSubmissionId: submissionId,
      sourceCommitmentId: c.source_commitment_id,
      createdAt: new Date(c.created_at),
      updatedAt: new Date(c.updated_at),
    });
    summary.commitmentsCreated++;
  }
}

export async function run(pkg: HistoricalProgressPackage, executor: DatabaseExecutor, organization: OrganizationTarget, summary: Summary) {
  const group = await resolveGroup(executor, organization.id, pkg.target.group_number);
  const cycle = await resolveCycle(executor, group.id, pkg.target.cycle_number);
  for (const participant of pkg.participants) {
    await processParticipant(executor, organization, group, cycle, participant, summary);
  }
}

function printSummary(summary: Summary, applied: boolean, synthetic: boolean) {
  console.log(applied ? "Historical-progress import applied atomically." : "Historical-progress import dry-run complete; no changes were written.");
  console.log(`  participants resolved: ${summary.participantsResolved}`);
  console.log(`  cycle enrollments: ${summary.cycleEnrollmentsCreated} create, ${summary.cycleEnrollmentsReused} reused`);
  console.log(`  form assignments: ${summary.assignmentsCreated} create, ${summary.assignmentsReused} reused`);
  console.log(`  submissions: ${summary.submissionsCreated} create, ${summary.submissionsAlreadyPresent} already present`);
  console.log(`  answers created: ${summary.answersCreated}`);
  console.log(`  goals: ${summary.goalsCreated} create, ${summary.goalsAlreadyPresent} already present`);
  console.log(`  commitments: ${summary.commitmentsCreated} create, ${summary.commitmentsAlreadyPresent} already present`);
  if (synthetic) console.log("  target classification: synthetic/demo");
  if (!applied) console.log("Run again with --apply only after reviewing this plan and taking a backup.");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }
  if (!process.env.DATABASE_URL) throw new SafeImportError("DATABASE_URL is not set in the process or .env file");
  if (options.allowSyntheticTarget && !isLoopbackDatabaseUrl(process.env.DATABASE_URL)) {
    throw new SafeImportError("--allow-synthetic-target is restricted to a loopback/local database");
  }

  const pkg = validateHistoricalProgressPackage(JSON.parse(readFileSync(options.packagePath, "utf-8")));

  const queryClient = postgres(process.env.DATABASE_URL);
  const db: Database = drizzle(queryClient, { schema });

  try {
    if (!options.apply) {
      const organization = await resolveOrganization(db, options.organization);
      const synthetic = await isSyntheticTarget(db, organization);
      const summary = emptySummary();
      // Dry-run still touches the DB read-only, to surface the exact same resolution errors
      // (missing profile, missing form version, missing meeting, ...) apply would hit, without
      // writing anything — Postgres rolls back automatically because nothing here commits.
      await db.transaction(async (tx) => {
        await run(pkg, tx, organization, summary);
        throw new DryRunRollback();
      }).catch((err) => {
        if (!(err instanceof DryRunRollback)) throw err;
      });
      printSummary(summary, false, synthetic);
      return;
    }

    const result = await db.transaction(async (transaction) => {
      const organization = await resolveOrganization(transaction, options.organization);
      const synthetic = await isSyntheticTarget(transaction, organization);
      if (synthetic && !options.allowSyntheticTarget) {
        throw new SafeImportError(
          "Apply refused: the selected organization contains synthetic/demo data. Use a clean production bootstrap; the override is local-test-only."
        );
      }
      const summary = emptySummary();
      await run(pkg, transaction, organization, summary);
      return { summary, synthetic };
    });
    printSummary(result.summary, true, result.synthetic);
  } finally {
    await queryClient.end();
  }
}

class DryRunRollback extends Error {}

// See scripts/import-participants/run.ts's identical guard for why this matters: without it,
// a test importing this file for `run`/`emptySummary` would also fire the CLI entrypoint.
const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  main().catch((error: unknown) => {
    if (error instanceof PackageValidationError || error instanceof SafeImportError) {
      console.error(error.message);
    } else {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "unknown";
      console.error(`Import failed due to an unexpected filesystem or database error (code: ${code}). No participant values were logged.`);
    }
    process.exitCode = 1;
  });
}

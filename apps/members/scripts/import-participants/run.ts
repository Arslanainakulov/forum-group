import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { and, eq, like, or, sql as sqlExpression } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../server/db/schema";
import {
  CsvValidationError,
  SafeImportError,
  isLoopbackDatabaseUrl,
  normalizePhone,
  parseAndValidateParticipantCsv,
  parseImportCliArgs,
  type ImportCliOptions,
  type ParticipantImportRow,
} from "./core";

const USAGE = `Usage:
  pnpm import:participants <participants.csv> --organization <uuid-or-exact-name> [options]

Options:
  --cycle-number <number>       Use this cycle when a row has no cycle_number
  --apply                       Write changes (default is a read-only dry-run)
  --allow-synthetic-target      Permit writes to a demo target; local databases only
  --help                        Show this help`;

export type Database = PostgresJsDatabase<typeof schema>;
export type DatabaseExecutor = Pick<Database, "select" | "insert" | "update">;
type Profile = typeof schema.profiles.$inferSelect;
type Group = typeof schema.groups.$inferSelect;
type Cycle = typeof schema.cycles.$inferSelect;
type Membership = typeof schema.groupMemberships.$inferSelect;
type Enrollment = typeof schema.cycleEnrollments.$inferSelect;
type Payment = typeof schema.paymentRecords.$inferSelect;

export interface OrganizationTarget {
  id: string;
  name: string;
}

interface PlannedRow {
  input: ParticipantImportRow;
  group: Group;
  cycle: Cycle | null;
  profile: Profile | null;
  updateProfile: boolean;
  membership: Membership | null;
  enrollment: Enrollment | null;
  payment: Payment | null;
  updatePayment: boolean;
}

interface ImportSummary {
  rows: number;
  profilesCreated: number;
  profilesUpdated: number;
  membershipsCreated: number;
  enrollmentsCreated: number;
  paymentsCreated: number;
  paymentsUpdated: number;
}

function safeRowError(rowNumber: number, message: string): SafeImportError {
  return new SafeImportError(`Database preflight failed at CSV row ${rowNumber}: ${message}`);
}

export async function resolveOrganization(executor: DatabaseExecutor, selector: string): Promise<OrganizationTarget> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(selector);
  const matches = isUuid
    ? await executor.select().from(schema.organizations).where(eq(schema.organizations.id, selector)).limit(2)
    : await executor.select().from(schema.organizations).where(eq(schema.organizations.name, selector)).limit(2);

  if (matches.length === 0) throw new SafeImportError("The selected organization was not found");
  if (matches.length > 1) throw new SafeImportError("The organization name is ambiguous; use its UUID instead");
  return matches[0];
}

export async function isSyntheticTarget(executor: DatabaseExecutor, organization: OrganizationTarget): Promise<boolean> {
  if (/\b(dev|demo|synthetic)\b/i.test(organization.name)) return true;

  const groups = await executor
    .select({ name: schema.groups.name })
    .from(schema.groups)
    .where(eq(schema.groups.organizationId, organization.id));
  if (groups.some((group) => /\b(dev|demo|synthetic|isolation test)\b/i.test(group.name))) return true;

  const demoMembers = await executor
    .select({ id: schema.profiles.id })
    .from(schema.groupMemberships)
    .innerJoin(schema.groups, eq(schema.groups.id, schema.groupMemberships.groupId))
    .innerJoin(schema.profiles, eq(schema.profiles.id, schema.groupMemberships.profileId))
    .where(and(eq(schema.groups.organizationId, organization.id), like(schema.profiles.email, "%@example.test")))
    .limit(1);
  return demoMembers.length > 0;
}

async function resolveGroup(
  executor: DatabaseExecutor,
  organizationId: string,
  groupNumber: number
): Promise<Group | null> {
  const rows = await executor
    .select()
    .from(schema.groups)
    .where(and(eq(schema.groups.organizationId, organizationId), eq(schema.groups.number, groupNumber)))
    .limit(1);
  return rows[0] ?? null;
}

async function resolveCycle(
  executor: DatabaseExecutor,
  groupId: string,
  row: ParticipantImportRow,
  fallbackCycleNumber: number | null
): Promise<Cycle> {
  if (row.cycleNumber && fallbackCycleNumber && row.cycleNumber !== fallbackCycleNumber) {
    throw safeRowError(row.rowNumber, "cycle_number conflicts with --cycle-number");
  }

  const cycleNumber = row.cycleNumber ?? fallbackCycleNumber;
  if (cycleNumber) {
    const rows = await executor
      .select()
      .from(schema.cycles)
      .where(and(eq(schema.cycles.groupId, groupId), eq(schema.cycles.number, cycleNumber)))
      .limit(1);
    if (!rows[0]) throw safeRowError(row.rowNumber, "the selected cycle does not exist in the selected group");
    return rows[0];
  }

  const active = await executor
    .select()
    .from(schema.cycles)
    .where(and(eq(schema.cycles.groupId, groupId), eq(schema.cycles.status, "active")))
    .limit(2);
  if (active.length === 0) throw safeRowError(row.rowNumber, "the selected group has no active cycle");
  if (active.length > 1) throw safeRowError(row.rowNumber, "the selected group has multiple active cycles; specify one");
  return active[0];
}

async function findProfile(executor: DatabaseExecutor, row: ParticipantImportRow): Promise<Profile | null> {
  const identities = await executor
    .select()
    .from(schema.profiles)
    .where(
      or(
        sqlExpression`lower(${schema.profiles.email}) = ${row.email}`,
        eq(schema.profiles.phone, row.phone)
      )
    )
    .limit(3);

  const byEmail = identities.filter((profile) => profile.email.toLowerCase() === row.email);
  const byPhone = identities.filter((profile) => normalizePhone(profile.phone ?? "") === row.phone);
  if (byEmail.length > 1 || byPhone.length > 1) {
    throw safeRowError(row.rowNumber, "multiple existing profiles match one identity field");
  }
  if (byEmail[0] && byPhone[0] && byEmail[0].id !== byPhone[0].id) {
    throw safeRowError(row.rowNumber, "email and phone match different existing profiles");
  }

  const profile = byEmail[0] ?? byPhone[0] ?? null;
  if (!profile) return null;
  if (profile.email.toLowerCase() !== row.email) {
    throw safeRowError(row.rowNumber, "phone matches a profile with a different email");
  }
  const storedPhone = normalizePhone(profile.phone ?? "");
  if (storedPhone && storedPhone !== row.phone) {
    throw safeRowError(row.rowNumber, "email matches a profile with a different phone");
  }
  return profile;
}

async function buildPlan(
  executor: DatabaseExecutor,
  organization: OrganizationTarget,
  rows: ParticipantImportRow[],
  options: ImportCliOptions
): Promise<{ planned: PlannedRow[]; summary: ImportSummary }> {
  const planned: PlannedRow[] = [];
  const summary: ImportSummary = {
    rows: rows.length,
    profilesCreated: 0,
    profilesUpdated: 0,
    membershipsCreated: 0,
    enrollmentsCreated: 0,
    paymentsCreated: 0,
    paymentsUpdated: 0,
  };
  const groupCache = new Map<number, Group>();

  for (const input of rows) {
    let group = groupCache.get(input.groupNumber) ?? null;
    if (!group) {
      group = await resolveGroup(executor, organization.id, input.groupNumber);
      if (!group) throw safeRowError(input.rowNumber, "group does not exist in the selected organization");
      groupCache.set(input.groupNumber, group);
    }

    const profile = await findProfile(executor, input);
    const updateProfile = Boolean(
      profile &&
        (profile.fullName !== input.fullName ||
          profile.email !== input.email ||
          profile.phone !== input.phone ||
          profile.accessStatus !== input.accessStatus)
    );
    if (profile) {
      if (updateProfile) summary.profilesUpdated++;
    } else {
      summary.profilesCreated++;
    }

    let membership: Membership | null = null;
    if (profile) {
      const memberships = await executor
        .select()
        .from(schema.groupMemberships)
        .where(and(eq(schema.groupMemberships.groupId, group.id), eq(schema.groupMemberships.profileId, profile.id)))
        .limit(2);
      if (memberships.length > 1) throw safeRowError(input.rowNumber, "profile has conflicting memberships in this group");
      membership = memberships[0] ?? null;
      if (membership && membership.role !== input.role) {
        throw safeRowError(input.rowNumber, "existing group role conflicts with the CSV role");
      }
    }
    if (!membership) summary.membershipsCreated++;

    let cycle: Cycle | null = null;
    let enrollment: Enrollment | null = null;
    let payment: Payment | null = null;
    let updatePayment = false;

    if (input.role === "participant") {
      cycle = await resolveCycle(executor, group.id, input, options.cycleNumber);
      if (membership) {
        const enrollments = await executor
          .select()
          .from(schema.cycleEnrollments)
          .where(
            and(
              eq(schema.cycleEnrollments.cycleId, cycle.id),
              eq(schema.cycleEnrollments.groupMembershipId, membership.id)
            )
          )
          .limit(1);
        enrollment = enrollments[0] ?? null;
      }
      if (!enrollment) summary.enrollmentsCreated++;

      if (input.paymentStatus && enrollment) {
        const payments = await executor
          .select()
          .from(schema.paymentRecords)
          .where(eq(schema.paymentRecords.enrollmentId, enrollment.id))
          .limit(2);
        if (payments.length > 1) throw safeRowError(input.rowNumber, "multiple payment records require manual reconciliation");
        payment = payments[0] ?? null;
        updatePayment = Boolean(payment && payment.status !== input.paymentStatus);
      }
      if (input.paymentStatus && !payment) summary.paymentsCreated++;
      if (updatePayment) summary.paymentsUpdated++;
    }

    planned.push({ input, group, cycle, profile, updateProfile, membership, enrollment, payment, updatePayment });
  }

  return { planned, summary };
}

async function applyPlan(executor: DatabaseExecutor, planned: PlannedRow[]): Promise<void> {
  for (const item of planned) {
    let profileId = item.profile?.id;
    if (!profileId) {
      const [created] = await executor
        .insert(schema.profiles)
        .values({
          fullName: item.input.fullName,
          email: item.input.email,
          phone: item.input.phone,
          accessStatus: item.input.accessStatus,
        })
        .returning({ id: schema.profiles.id });
      profileId = created.id;
    } else if (item.updateProfile) {
      await executor
        .update(schema.profiles)
        .set({
          fullName: item.input.fullName,
          email: item.input.email,
          phone: item.input.phone,
          accessStatus: item.input.accessStatus,
        })
        .where(eq(schema.profiles.id, profileId));
    }

    let membershipId = item.membership?.id;
    if (!membershipId) {
      const [created] = await executor
        .insert(schema.groupMemberships)
        .values({ groupId: item.group.id, profileId, role: item.input.role, status: "active" })
        .returning({ id: schema.groupMemberships.id });
      membershipId = created.id;
    }

    if (item.input.role !== "participant" || !item.cycle) continue;

    let enrollmentId = item.enrollment?.id;
    if (!enrollmentId) {
      const [created] = await executor
        .insert(schema.cycleEnrollments)
        .values({ cycleId: item.cycle.id, groupMembershipId: membershipId })
        .returning({ id: schema.cycleEnrollments.id });
      enrollmentId = created.id;
    }

    if (!item.input.paymentStatus) continue;
    if (!item.payment) {
      await executor.insert(schema.paymentRecords).values({
        enrollmentId,
        amount: "0",
        currency: "KZT",
        purpose: `${item.group.name} · цикл №${item.cycle.number}`,
        status: item.input.paymentStatus,
        note: "Imported status; verify the amount with an administrator.",
      });
    } else if (item.updatePayment) {
      await executor
        .update(schema.paymentRecords)
        .set({ status: item.input.paymentStatus, updatedAt: new Date() })
        .where(eq(schema.paymentRecords.id, item.payment.id));
    }
  }
}

function printSummary(summary: ImportSummary, applied: boolean, synthetic: boolean): void {
  console.log(applied ? "Participant import applied atomically." : "Participant import dry-run complete; no changes were written.");
  console.log(`  rows validated: ${summary.rows}`);
  console.log(`  profiles: ${summary.profilesCreated} create, ${summary.profilesUpdated} update`);
  console.log(`  memberships: ${summary.membershipsCreated} create`);
  console.log(`  enrollments: ${summary.enrollmentsCreated} create`);
  console.log(`  payments: ${summary.paymentsCreated} create, ${summary.paymentsUpdated} update`);
  if (synthetic) console.log("  target classification: synthetic/demo");
  if (!applied) console.log("Run again with --apply only after reviewing this plan and taking a backup.");
}

async function main(): Promise<void> {
  const options = parseImportCliArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }
  if (!process.env.DATABASE_URL) throw new SafeImportError("DATABASE_URL is not set in the process or .env file");
  if (options.allowSyntheticTarget && !isLoopbackDatabaseUrl(process.env.DATABASE_URL)) {
    throw new SafeImportError("--allow-synthetic-target is restricted to a loopback/local database");
  }

  const rows = parseAndValidateParticipantCsv(readFileSync(options.csvPath, "utf-8"));
  const queryClient = postgres(process.env.DATABASE_URL);
  const db = drizzle(queryClient, { schema });

  try {
    if (!options.apply) {
      const organization = await resolveOrganization(db, options.organization);
      const synthetic = await isSyntheticTarget(db, organization);
      const { summary } = await buildPlan(db, organization, rows, options);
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
      const { planned, summary } = await buildPlan(transaction, organization, rows, options);
      await applyPlan(transaction, planned);
      return { summary, synthetic };
    });
    printSummary(result.summary, true, result.synthetic);
  } finally {
    await queryClient.end();
  }
}

// Only run the CLI when this file is executed directly (`tsx scripts/import-participants/run.ts`
// or `pnpm import:participants ...`) — not when another module (e.g. a test) imports it for its
// exported helpers. Without this guard, importing this file for testing would also fire off
// main() itself, printing "A positional CSV path is required" and setting a stray exit code.
const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  main().catch((error: unknown) => {
    if (error instanceof CsvValidationError || error instanceof SafeImportError) {
      console.error(error.message);
    } else {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : "unknown";
      console.error(`Import failed due to an unexpected filesystem or database error (code: ${code}). No participant values were logged.`);
    }
    process.exitCode = 1;
  });
}

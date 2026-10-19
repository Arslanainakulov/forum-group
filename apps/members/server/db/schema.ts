import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  date,
  timestamp,
  jsonb,
  unique,
  index,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Identity & tenancy
// ---------------------------------------------------------------------------

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  // Stable ID from a historical-progress import's identity map, e.g. a deterministic slug from
  // the source archive. Never derived by fuzzy name matching — set once, by a reviewed import,
  // when this profile is confirmed to be the same real person as an already-imported record.
  sourceParticipantId: text("source_participant_id").unique(),
  email: text("email").notNull().unique(),
  // Login identifier (E.164-ish, e.g. "+77010000001"). Nullable only until an admin has
  // assigned one — a profile with no phone/password yet simply cannot log in.
  phone: text("phone").unique(),
  passwordHash: text("password_hash"),
  // True after an admin issues/resets a password — forces a change before anything else
  // is usable. Never left true for a self-chosen password.
  mustChangePassword: boolean("must_change_password").notNull().default(true),
  // Self-reported, editable by the profile's own owner or an admin at any time — set during
  // onboarding (after the forced password change) so real answers/history are attributable to a
  // person and company, not just whatever name an admin typed when creating the account.
  company: text("company"),
  // Set once, the moment onboarding's "Согласиться с условиями использования" is submitted —
  // never cleared or backdated. Null means onboarding (name confirmation + company + consent)
  // is still outstanding; gated centrally in app/_components/AccountBar.tsx.
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
  // 'active' | 'deactivated'
  accessStatus: text("access_status").notNull().default("active"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const organizationMemberships = pgTable(
  "organization_memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id),
    // 'admin'
    role: text("role").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    orgProfileUnique: unique().on(t.organizationId, t.profileId),
  })
);

export const groups = pgTable(
  "groups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    // 'draft' | 'active' | 'archived'
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    orgNumberUnique: unique().on(t.organizationId, t.number),
  })
);

export const groupMemberships = pgTable(
  "group_memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id),
    // 'participant' | 'facilitator'
    role: text("role").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    groupProfileRoleUnique: unique().on(t.groupId, t.profileId, t.role),
  })
);

// ---------------------------------------------------------------------------
// Cycle
// ---------------------------------------------------------------------------

export const cycles = pgTable(
  "cycles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    number: integer("number").notNull(),
    startOn: date("start_on").notNull(),
    endOn: date("end_on"),
    timezone: text("timezone").notNull().default("Asia/Almaty"),
    // 'draft' | 'active' | 'completed' | 'cancelled'
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    groupNumberUnique: unique().on(t.groupId, t.number),
  })
);

export const cycleEnrollments = pgTable(
  "cycle_enrollments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cycleId: uuid("cycle_id")
      .notNull()
      .references(() => cycles.id),
    groupMembershipId: uuid("group_membership_id")
      .notNull()
      .references(() => groupMemberships.id),
    status: text("status").notNull().default("active"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    cycleMembershipUnique: unique().on(t.cycleId, t.groupMembershipId),
  })
);

export const meetings = pgTable(
  "meetings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cycleId: uuid("cycle_id")
      .notNull()
      .references(() => cycles.id),
    number: integer("number").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    topic: text("topic"),
    // 'scheduled' | 'completed' | 'cancelled'
    status: text("status").notNull().default("scheduled"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    cycleNumberUnique: unique().on(t.cycleId, t.number),
  })
);

// ---------------------------------------------------------------------------
// Forms: templates -> immutable versions -> questions -> assignments -> submissions -> answers
// ---------------------------------------------------------------------------

export const formTemplates = pgTable("form_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  // 'point_a' | 'goals' | 'weekly' | 'post_meeting' | 'final'
  type: text("type").notNull(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const formVersions = pgTable(
  "form_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    templateId: uuid("template_id")
      .notNull()
      .references(() => formTemplates.id),
    version: integer("version").notNull(),
    // 'draft' | 'published' | 'retired' — published versions and their questions are immutable at the DAL level
    status: text("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    templateVersionUnique: unique().on(t.templateId, t.version),
  })
);

export const formQuestions = pgTable(
  "form_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => formVersions.id),
    questionKey: text("question_key").notNull(),
    order: integer("order").notNull(),
    // short_text | long_text | number | scale | single_choice | multi_choice | date | money |
    // consent_checkbox | confirmation_checkbox | info_screen | dynamic_commitment_list | ...
    type: text("type").notNull(),
    text: text("text").notNull(),
    required: boolean("required").notNull().default(false),
    // options, validation, help_text, maps_to (e.g. "goal.primary"), logic (conditional display),
    // and optional visibility override (e.g. "facilitator_only" for a question like Точка А · A22a)
    config: jsonb("config").$type<Record<string, unknown>>().default({}),
  },
  (t) => ({
    versionKeyUnique: unique().on(t.versionId, t.questionKey),
  })
);

export const formAssignments = pgTable("form_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  versionId: uuid("version_id")
    .notNull()
    .references(() => formVersions.id),
  cycleId: uuid("cycle_id")
    .notNull()
    .references(() => cycles.id),
  meetingId: uuid("meeting_id").references(() => meetings.id),
  openAt: timestamp("open_at", { withTimezone: true }),
  closeAt: timestamp("close_at", { withTimezone: true }),
  required: boolean("required").notNull().default(true),
  // 'allowed_marked_late' | 'blocked'
  latePolicy: text("late_policy").notNull().default("allowed_marked_late"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Lets an admin force one specific participant's copy of an assignment open or closed,
// independent of the cycle-wide open_at/close_at — so participants don't have to move through
// the 12 weeks in lockstep with the rest of their group.
export const formAssignmentOverrides = pgTable(
  "form_assignment_overrides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => formAssignments.id),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => cycleEnrollments.id),
    forceAvailable: boolean("force_available").notNull(),
    reason: text("reason"),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    assignmentEnrollmentUnique: unique().on(t.assignmentId, t.enrollmentId),
  })
);

export const formSubmissions = pgTable(
  "form_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => formAssignments.id),
    enrollmentId: uuid("enrollment_id")
      .notNull()
      .references(() => cycleEnrollments.id),
    // 'draft' | 'submitted' | 'reopened'
    status: text("status").notNull().default("draft"),
    currentStep: integer("current_step").notNull().default(0),
    revision: integer("revision").notNull().default(1),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    // Stable ID from a historical-progress import's source package — lets a re-run of the same
    // import recognize "already loaded" and skip, rather than creating a duplicate submission.
    // Null for every submission a real participant creates themselves through the quiz engine.
    sourceSubmissionId: text("source_submission_id").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    assignmentEnrollmentUnique: unique().on(t.assignmentId, t.enrollmentId),
  })
);

export const formAnswers = pgTable(
  "form_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => formSubmissions.id),
    questionId: uuid("question_id")
      .notNull()
      .references(() => formQuestions.id),
    value: jsonb("value").$type<unknown>(),
    revision: integer("revision").notNull().default(1),
    savedAt: timestamp("saved_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    submissionQuestionUnique: unique().on(t.submissionId, t.questionId),
  })
);

// ---------------------------------------------------------------------------
// Domain results: goals & commitments (projections from submissions, with provenance)
// ---------------------------------------------------------------------------

export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  enrollmentId: uuid("enrollment_id")
    .notNull()
    .references(() => cycleEnrollments.id),
  // 'primary' | 'secondary'
  kind: text("kind").notNull().default("primary"),
  text: text("text").notNull(),
  successCriteria: text("success_criteria"),
  targetDate: date("target_date"),
  // 'active' | 'achieved' | 'partial' | 'dropped'
  status: text("status").notNull().default("active"),
  sourceSubmissionId: uuid("source_submission_id").references(() => formSubmissions.id),
  // Stable ID from a historical-progress import — distinct from sourceSubmissionId (which
  // points at the submission the goal was projected from): this identifies the goal record
  // itself, so a re-run can recognize "already projected" instead of creating a duplicate.
  sourceGoalId: text("source_goal_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const commitments = pgTable("commitments", {
  id: uuid("id").primaryKey().defaultRandom(),
  enrollmentId: uuid("enrollment_id")
    .notNull()
    .references(() => cycleEnrollments.id),
  meetingId: uuid("meeting_id")
    .notNull()
    .references(() => meetings.id),
  action: text("action").notNull(),
  dueOn: date("due_on"),
  doneCriteria: text("done_criteria"),
  // 'business' | 'personal' | null — null only ever means "predates this column": every
  // commitment the new (2026-08-18) post_meeting form creates always sets it, since it now
  // asks for exactly one of each instead of up to 3 undifferentiated actions. Nullable rather
  // than backfilled because there's no reliable way to classify old free-text commitments
  // automatically, and it doesn't need to be — the weekly report only ever displays
  // commitments created after the cutover.
  category: text("category"),
  // 'open' | 'completed' | 'overdue' | 'cancelled'
  status: text("status").notNull().default("open"),
  sourceSubmissionId: uuid("source_submission_id").references(() => formSubmissions.id),
  // See goals.sourceGoalId above — same rationale, one commitment can't be told apart from
  // another by (enrollment, meeting) alone since P0 already allows up to 3 per meeting.
  sourceCommitmentId: text("source_commitment_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Auth: phone + password login, server-side sessions (opaque token, hash stored)
// ---------------------------------------------------------------------------

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  tokenHash: text("token_hash").notNull().unique(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

// Short-lived, one-use Telegram Gateway challenges for self-service password recovery.
// Raw flow/reset tokens, verification codes and the phone number are never stored in this table.
export const passwordResetRequests = pgTable(
  "password_reset_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id").references(() => profiles.id),
    phoneHash: text("phone_hash").notNull(),
    bindingTokenHash: text("binding_token_hash").notNull().unique(),
    gatewayRequestId: text("gateway_request_id").unique("password_reset_gateway_request_unique"),
    resetTokenHash: text("reset_token_hash").unique(),
    telegramUserId: text("telegram_user_id"),
    chatId: text("chat_id"),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    phoneCreatedIndex: index("password_reset_phone_created_idx").on(t.phoneHash, t.createdAt),
    telegramIndex: index("password_reset_telegram_idx").on(t.chatId, t.telegramUserId),
  }),
);

// ---------------------------------------------------------------------------
// Payments & documents (P0: operational status only — no payment processing,
// no file upload; documents are admin-approved links)
// ---------------------------------------------------------------------------

export const paymentRecords = pgTable("payment_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  enrollmentId: uuid("enrollment_id")
    .notNull()
    .references(() => cycleEnrollments.id),
  amount: text("amount").notNull(),
  currency: text("currency").notNull().default("KZT"),
  purpose: text("purpose"),
  dueOn: date("due_on"),
  paidOn: date("paid_on"),
  // 'pending' | 'paid' | 'overdue'
  status: text("status").notNull().default("pending"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  cycleId: uuid("cycle_id")
    .notNull()
    .references(() => cycles.id),
  // null = visible to the whole cycle/group; set = visible only to that enrollment
  enrollmentId: uuid("enrollment_id").references(() => cycleEnrollments.id),
  title: text("title").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export const auditEvents = pgTable("audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  actorProfileId: uuid("actor_profile_id").references(() => profiles.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: uuid("entity_id"),
  reason: text("reason"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Anonymous feedback
// ---------------------------------------------------------------------------

// Deliberately no FK to profiles/organizations/groups/cycles — the whole point of this
// table is that a row can never be joined back to a person. No IP, no session id, no
// user-agent captured either (see server/feedback/actions.ts). formVersion exists only to
// tell two different question sets apart if the survey is ever revised and re-sent.
export const anonymousFeedbackResponses = pgTable("anonymous_feedback_responses", {
  id: uuid("id").primaryKey().defaultRandom(),
  formVersion: text("form_version").notNull(),
  answers: jsonb("answers").notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

// Contracts: snapshots and evidence are append-only (enforced by migration triggers).
export const contracts = pgTable("contracts", {
  id: uuid("id").primaryKey().defaultRandom(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => profiles.id),
  groupId: uuid("group_id")
    .notNull()
    .references(() => groups.id),
  templateId: uuid("template_id").references(() => contractTemplates.id),
  sequenceNumber: integer("sequence_number"),
  content: jsonb("content").$type<import("../contracts/core").Content>().notNull(),
  status: text("status").notNull().default("draft"),
  tokenHash: text("token_hash").unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const contractTemplates = pgTable(
  "contract_templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    type: text("type").notNull(),
    name: text("name").notNull(),
    pdf: text("pdf").notNull(),
    documentHash: text("document_hash").notNull(),
    version: integer("version").notNull(),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    orgTypeVersionUnique: unique().on(t.organizationId, t.type, t.version),
  }),
);
export const contractAccessTokens = pgTable("contract_access_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .unique()
    .references(() => contracts.id),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const contractTelegramBindings = pgTable(
  "contract_telegram_bindings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contractId: uuid("contract_id")
      .notNull()
      .unique()
      .references(() => contracts.id),
    tokenHash: text("token_hash").notNull().unique(),
    telegramUserId: text("telegram_user_id"),
    chatId: text("chat_id"),
    verifiedPhone: text("verified_phone"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    tokenIndex: index("contract_telegram_bindings_token_idx").on(t.tokenHash),
    chatIndex: index("contract_telegram_bindings_chat_idx").on(t.chatId, t.telegramUserId),
  }),
);
export const contractVersions = pgTable("contract_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .unique()
    .references(() => contracts.id),
  version: integer("version").notNull().default(1),
  payload: text("payload").notNull(),
  documentHash: text("document_hash").notNull(),
  snapshotHash: text("snapshot_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const contractOtps = pgTable("contract_otps", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .unique()
    .references(() => contracts.id),
  digest: text("digest").notNull(),
  attempts: integer("attempts").notNull().default(0),
  sends: integer("sends").notNull().default(1),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  deliveryChannel: text("delivery_channel").notNull().default("development"),
});
export const contractSignatures = pgTable("contract_signatures", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .unique()
    .references(() => contracts.id),
  versionId: uuid("version_id")
    .notNull()
    .references(() => contractVersions.id),
  evidence: jsonb("evidence").$type<Record<string, unknown>>().notNull(),
  signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
});
export const contractEvents = pgTable("contract_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id")
    .notNull()
    .references(() => contracts.id),
  action: text("action").notNull(),
  actorProfileId: uuid("actor_profile_id").references(() => profiles.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

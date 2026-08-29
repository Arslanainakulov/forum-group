"use server";

import { and, eq } from "drizzle-orm";
import { db } from "../db/client";
import {
  formAnswers,
  formSubmissions,
  formAssignments,
  formVersions,
  formTemplates,
  formQuestions,
  goals,
  commitments,
} from "../db/schema";
import { requireAuthenticated } from "../auth/current-actor";
import { requireParticipantEnrollment } from "../auth/authorize";
import { ForbiddenError, UnauthenticatedError } from "../auth/errors";
import { isAnswerEmpty, isEffectivelyRequired } from "./validation";
import { getLatestCommitmentsForEnrollment, getGoalMetricsForEnrollment } from "./queries";

function logServerError(context: string, err: unknown) {
  // Deliberately logs only the error message, never the answer value or request body (09-security-and-privacy-kz.md).
  console.error(`[forms] ${context}:`, err instanceof Error ? err.message : "unknown error");
}

export type SaveAnswerResult =
  | { ok: true; revision: number }
  | { ok: false; error: "not_found" | "forbidden" | "already_submitted" | "conflict" | "server_error" };

export async function saveAnswerAction(input: {
  submissionId: string;
  questionId: string;
  value: unknown;
  clientRevision: number;
  step: number;
}): Promise<SaveAnswerResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, error: "forbidden" };
  }

  try {
    // Confirmed live (2026-08-06): a real participant hit "ошибка сохранения" mid-quiz. Nothing
    // was actually lost — their answers were all there and they went on to submit successfully —
    // but this function had 5-6 fully sequential DB round trips per single-field autosave, each
    // paying the same cross-region (Vercel ↔ Tencent Singapore) latency documented elsewhere in
    // this codebase. That's a real, elevated chance of a slow request timing out on a bad network
    // moment, especially on a mobile connection. The submission lookup and "does an answer for
    // this question already exist" lookup are independent — both only need input.submissionId/
    // questionId, not each other's result — so they run in parallel instead of one after another.
    const [[submission], [existing]] = await Promise.all([
      db
        .select({ enrollmentId: formSubmissions.enrollmentId, status: formSubmissions.status })
        .from(formSubmissions)
        .where(eq(formSubmissions.id, input.submissionId))
        .limit(1),
      db
        .select({ id: formAnswers.id, revision: formAnswers.revision })
        .from(formAnswers)
        .where(and(eq(formAnswers.submissionId, input.submissionId), eq(formAnswers.questionId, input.questionId)))
        .limit(1),
    ]);
    if (!submission) return { ok: false, error: "not_found" };

    await requireParticipantEnrollment(actor, submission.enrollmentId);

    if (submission.status === "submitted") return { ok: false, error: "already_submitted" };

    // Optimistic concurrency: reject a write based on a stale read (0 = "never loaded before").
    // Checked before either write starts — no DB call needed to reject a stale write.
    if (existing && input.clientRevision !== 0 && input.clientRevision !== existing.revision) {
      return { ok: false, error: "conflict" };
    }

    // The answer write and the submission's currentStep bookmark are independent writes to
    // different rows — the latter doesn't need the former's result — so one round trip instead
    // of two sequential ones.
    const [answerRows] = await Promise.all([
      existing
        ? db
            .update(formAnswers)
            .set({ value: input.value, revision: existing.revision + 1, savedAt: new Date() })
            .where(eq(formAnswers.id, existing.id))
            .returning({ revision: formAnswers.revision })
        : db
            .insert(formAnswers)
            .values({ submissionId: input.submissionId, questionId: input.questionId, value: input.value, revision: 1 })
            .returning({ revision: formAnswers.revision }),
      db
        .update(formSubmissions)
        .set({ currentStep: input.step, updatedAt: new Date() })
        .where(eq(formSubmissions.id, input.submissionId)),
    ]);

    return { ok: true, revision: answerRows[0].revision };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, error: "forbidden" };
    logServerError("saveAnswerAction", err);
    return { ok: false, error: "server_error" };
  }
}

export type SubmitFormResult = { ok: true } | { ok: false; errors: string[] };

export async function submitFormAction(submissionId: string): Promise<SubmitFormResult> {
  let actor;
  try {
    actor = await requireAuthenticated();
  } catch {
    return { ok: false, errors: ["forbidden"] };
  }

  try {
    const [submission] = await db
      .select({
        enrollmentId: formSubmissions.enrollmentId,
        status: formSubmissions.status,
        assignmentId: formSubmissions.assignmentId,
      })
      .from(formSubmissions)
      .where(eq(formSubmissions.id, submissionId))
      .limit(1);
    if (!submission) return { ok: false, errors: ["not_found"] };

    await requireParticipantEnrollment(actor, submission.enrollmentId);

    // Idempotent: a second submit (double-click, retry) on an already-submitted form is a no-op success.
    if (submission.status === "submitted") return { ok: true };

    const [assignment] = await db
      .select({ versionId: formAssignments.versionId, meetingId: formAssignments.meetingId })
      .from(formAssignments)
      .where(eq(formAssignments.id, submission.assignmentId))
      .limit(1);
    if (!assignment) return { ok: false, errors: ["not_found"] };

    // template/questionRows/answerRows/openCommitments/goalMetrics were 4 sequential stages —
    // none of them actually depend on each other's result, only on assignment.versionId/
    // submissionId/submission.enrollmentId, all already known at this point. One round trip
    // instead of four, same reasoning as saveAnswerAction above.
    const [[template], questionRows, answerRows, openCommitments, goalMetrics] = await Promise.all([
      db
        .select({ type: formTemplates.type })
        .from(formVersions)
        .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
        .where(eq(formVersions.id, assignment.versionId))
        .limit(1),
      db.select().from(formQuestions).where(eq(formQuestions.versionId, assignment.versionId)),
      db.select().from(formAnswers).where(eq(formAnswers.submissionId, submissionId)),
      getLatestCommitmentsForEnrollment(submission.enrollmentId),
      getGoalMetricsForEnrollment(submission.enrollmentId),
    ]);
    const answersByQuestion = new Map(answerRows.map((a) => [a.questionId, a.value]));

    // Server-side re-validation — never trust the client to have enforced "required".
    const requiredContext = { hasCommitments: openCommitments.length > 0, hasMetrics: goalMetrics.length > 0 };

    const missing: string[] = [];
    for (const q of questionRows) {
      if (q.type === "system_field" || q.type === "read_only_text" || q.type === "dynamic_commitment_list") continue;
      if (!isEffectivelyRequired(q, requiredContext)) continue;
      const v = answersByQuestion.get(q.id);
      if (q.type === "consent_checkbox" || q.type === "confirmation_checkbox") {
        if (v !== true) missing.push(q.questionKey);
      } else if (isAnswerEmpty(v, q.type)) {
        missing.push(q.questionKey);
      }
    }
    if (missing.length > 0) return { ok: false, errors: missing };

    const byKey = new Map(questionRows.map((q) => [q.questionKey, q.id]));

    await db.transaction(async (tx) => {
      await tx
        .update(formSubmissions)
        .set({ status: "submitted", submittedAt: new Date(), updatedAt: new Date() })
        .where(eq(formSubmissions.id, submissionId));

      // Goal projection (06-architecture.md "Цели и обещания"): the submission is the source
      // of truth, the `goals` row is a queryable projection with provenance.
      if (template?.type === "goals") {
        const text = answersByQuestion.get(byKey.get("goal_one_sentence") ?? "") as string | undefined;
        const targetDate = answersByQuestion.get(byKey.get("goal_due_date") ?? "") as string | undefined;
        const successCriteria = answersByQuestion.get(byKey.get("goal_proof") ?? "") as string | undefined;
        if (text) {
          const [existingGoal] = await tx
            .select({ id: goals.id })
            .from(goals)
            .where(and(eq(goals.enrollmentId, submission.enrollmentId), eq(goals.kind, "primary")))
            .limit(1);
          if (existingGoal) {
            await tx
              .update(goals)
              .set({
                text,
                targetDate: targetDate ?? null,
                successCriteria: successCriteria ?? null,
                sourceSubmissionId: submissionId,
                updatedAt: new Date(),
              })
              .where(eq(goals.id, existingGoal.id));
          } else {
            await tx.insert(goals).values({
              enrollmentId: submission.enrollmentId,
              kind: "primary",
              text,
              targetDate: targetDate ?? null,
              successCriteria: successCriteria ?? null,
              sourceSubmissionId: submissionId,
            });
          }
        }
      }

      // Commitment projection: each filled action_commitment becomes its own row. Two
      // independent key sets checked side by side, not branched on version — a given
      // post_meeting version only ever has the keys its own question set defines, so
      // byKey.get() on the other set's keys just returns undefined and that loop iteration
      // is skipped. Keeps this one insertion block working for both the pre-2026-08-18 "up
      // to 3 flexible action_commitment" shape and the new "exactly one business + one
      // personal short_text pair" shape without an explicit version check.
      if (template?.type === "post_meeting" && assignment.meetingId) {
        for (const key of ["commitment_action_1", "commitment_action_2", "commitment_action_3"]) {
          const qId = byKey.get(key);
          if (!qId) continue;
          const val = answersByQuestion.get(qId) as
            | { what?: string; dueOn?: string; verifiableResult?: string }
            | undefined;
          if (val?.what) {
            await tx.insert(commitments).values({
              enrollmentId: submission.enrollmentId,
              meetingId: assignment.meetingId,
              action: val.what,
              dueOn: val.dueOn || null,
              doneCriteria: val.verifiableResult || null,
              sourceSubmissionId: submissionId,
            });
          }
        }

        for (const category of ["business", "personal"] as const) {
          const actionQId = byKey.get(`${category}_action`);
          const resultQId = byKey.get(`${category}_result`);
          if (!actionQId) continue;
          const action = answersByQuestion.get(actionQId) as string | undefined;
          const result = resultQId ? (answersByQuestion.get(resultQId) as string | undefined) : undefined;
          if (action && action.trim()) {
            await tx.insert(commitments).values({
              enrollmentId: submission.enrollmentId,
              meetingId: assignment.meetingId,
              action: action.trim(),
              doneCriteria: result?.trim() || null,
              category,
              sourceSubmissionId: submissionId,
            });
          }
        }
      }
    });

    return { ok: true };
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof UnauthenticatedError) return { ok: false, errors: ["forbidden"] };
    logServerError("submitFormAction", err);
    return { ok: false, errors: ["server_error"] };
  }
}

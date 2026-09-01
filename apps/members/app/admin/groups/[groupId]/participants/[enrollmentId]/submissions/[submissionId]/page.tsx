import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getCurrentActor } from "../../../../../../../../server/auth/current-actor";
import { getActorRoles } from "../../../../../../../../server/auth/authorize";
import { requireManagedEnrollmentForAdmin } from "../../../../../../../../server/admin/queries";
import { db } from "../../../../../../../../server/db/client";
import {
  formSubmissions,
  formAssignments,
  formVersions,
  formTemplates,
  formQuestions,
  formAnswers,
} from "../../../../../../../../server/db/schema";
import { formatAnswerForDisplay } from "../../../../../../../../server/forms/displayAnswer";
import { getGoalMetricsForEnrollment } from "../../../../../../../../server/forms/queries";
import { ForbiddenError } from "../../../../../../../../server/auth/errors";
import { AccountBar } from "../../../../../../../_components/AccountBar";
import { Button } from "../../../../../../../_components/ui/Button";
import { AdminAnswerEditor } from "./AdminAnswerEditor";

/** Admin's read-only answer viewer — mirrors the facilitator's submission viewer, org-admin
 * authorized instead of facilitator-of-group authorized. Same as that view, questions marked
 * facilitator_only are still shown here: an org admin's access is at least as broad. */
export default async function AdminSubmissionViewerPage({
  params,
}: {
  params: { groupId: string; enrollmentId: string; submissionId: string };
}) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor!);

  try {
    await requireManagedEnrollmentForAdmin(actor!, params.enrollmentId);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <main className="min-h-screen p-8 max-w-[560px] mx-auto">
          <AccountBar actor={actor!} roles={roles} />
          <p className="text-sand">Не найдено.</p>
        </main>
      );
    }
    throw err;
  }

  // Scope the submission to this URL's own enrollment — never trust submissionId alone.
  const [submission] = await db
    .select({
      id: formSubmissions.id,
      status: formSubmissions.status,
      versionId: formAssignments.versionId,
      formName: formTemplates.name,
      formType: formTemplates.type,
    })
    .from(formSubmissions)
    .innerJoin(formAssignments, eq(formSubmissions.assignmentId, formAssignments.id))
    .innerJoin(formVersions, eq(formAssignments.versionId, formVersions.id))
    .innerJoin(formTemplates, eq(formVersions.templateId, formTemplates.id))
    .where(and(eq(formSubmissions.id, params.submissionId), eq(formSubmissions.enrollmentId, params.enrollmentId)))
    .limit(1);

  if (!submission) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Не найдено.</p>
      </main>
    );
  }

  // Metric definitions only matter for editing "ведущие показатели" on a weekly report — skip the
  // extra round trip everywhere else, same "needsWeeklyContext" gate the participant's own quiz
  // page (app/cycle/forms/[assignmentId]/page.tsx) already uses for this same query.
  const needsWeeklyContext = submission.formType === "weekly";
  const [questionRows, answerRows, metricOptions] = await Promise.all([
    db.select().from(formQuestions).where(eq(formQuestions.versionId, submission.versionId)).orderBy(formQuestions.order),
    db.select({ questionId: formAnswers.questionId, value: formAnswers.value }).from(formAnswers).where(eq(formAnswers.submissionId, submission.id)),
    needsWeeklyContext ? getGoalMetricsForEnrollment(params.enrollmentId) : Promise.resolve([]),
  ]);
  const answersByQuestion = new Map(answerRows.map((a) => [a.questionId, a.value]));

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <div className="flex items-center justify-between gap-3">
          <a href={`/admin/groups/${params.groupId}/participants/${params.enrollmentId}`} className="text-xs text-mute underline hover:text-sand transition-colors">
            ← Карточка участника
          </a>
          {submission.formType === "weekly" && (
            <Button
              href={`/admin/groups/${params.groupId}/participants/${params.enrollmentId}/submissions/${params.submissionId}/report`}
              variant="utility"
              size="xs"
            >
              Скачать PDF
            </Button>
          )}
        </div>
        <h1 className="font-serif text-h3 mt-2 mb-6">{submission.formName}</h1>

        <div className="flex flex-col gap-4">
          {questionRows
            .filter((q) => q.type !== "system_field")
            .map((q) => (
              <div key={q.id} className="border-b border-line pb-3">
                <p className="text-xs text-mute mb-1">{q.text}</p>
                {needsWeeklyContext ? (
                  <AdminAnswerEditor
                    submissionId={submission.id}
                    questionId={q.id}
                    type={q.type}
                    config={q.config}
                    value={answersByQuestion.get(q.id)}
                    metricOptions={q.questionKey === "metric_values" ? metricOptions : []}
                  />
                ) : (
                  <p className="text-sand text-sm">{formatAnswerForDisplay(answersByQuestion.get(q.id), q.type, q.config)}</p>
                )}
              </div>
            ))}
        </div>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";

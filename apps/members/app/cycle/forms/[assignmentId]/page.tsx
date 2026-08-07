import { redirect } from "next/navigation";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { getActorRoles } from "../../../../server/auth/authorize";
import {
  loadFormContext,
  getOrCreateSubmission,
  getOpenCommitmentsForEnrollment,
  getGoalMetricsForEnrollment,
} from "../../../../server/forms/queries";
import { formatShortDate } from "../../../../server/format/date";
import { QuizRunner } from "./QuizRunner";
import { AccountBar } from "../../../_components/AccountBar";
import { Orbit } from "../../../_components/BrandMark";

// Question types that are auto-populated/informational, not something the participant fills in.
const NON_INTERACTIVE_TYPES = new Set(["system_field", "read_only_text", "dynamic_commitment_list"]);

const STATUS_MESSAGES: Record<string, string> = {
  unavailable: "Эта анкета ещё не открыта.",
  completed: "Эта анкета уже отправлена. Изменить её может только администратор, переоткрыв форму.",
};

export default async function FormPage({ params }: { params: { assignmentId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor!);

  const context = await loadFormContext(actor!, params.assignmentId);
  if (!context) {
    return (
      <main className="min-h-screen p-8 max-w-[640px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Анкета не найдена.</p>
      </main>
    );
  }

  if (context.status === "unavailable" || context.status === "completed") {
    return (
      <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-4">
          {context.formName}
        </p>
        <p className="text-sand">{STATUS_MESSAGES[context.status]}</p>
        <a href="/cycle" className="inline-block mt-4 text-sm text-mute underline">
          К моему циклу
        </a>
      </main>
    );
  }

  if (context.status === "overdue" && context.latePolicy === "blocked") {
    return (
      <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-4">
          {context.formName}
        </p>
        <p className="text-sand">
          Срок отправки истёк {context.closeAt ? formatShortDate(context.closeAt, context.timezone) : ""}.
          Поздняя отправка не разрешена для этой анкеты — обратитесь к ведущему.
        </p>
        <a href="/cycle" className="inline-block mt-4 text-sm text-mute underline">
          К моему циклу
        </a>
      </main>
    );
  }

  // status is 'available', 'draft', or 'overdue' (late submission allowed) — fillable.
  const submission = await getOrCreateSubmission(context.assignmentId, context.enrollmentId);
  if (!submission) {
    return (
      <main className="min-h-screen p-8 max-w-[640px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Не удалось открыть анкету. Попробуйте обновить страницу.</p>
      </main>
    );
  }

  const interactiveQuestions = context.questions.filter((q) => !NON_INTERACTIVE_TYPES.has(q.type));

  const needsWeeklyContext = context.formType === "weekly";
  const [commitmentOptions, metricOptions] = needsWeeklyContext
    ? await Promise.all([
        getOpenCommitmentsForEnrollment(context.enrollmentId),
        getGoalMetricsForEnrollment(context.enrollmentId),
      ])
    : [[], []];

  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10 sm:px-8 sm:py-16 overflow-hidden">
      <Orbit
        size={640}
        rings={2}
        opacity={0.07}
        className="pointer-events-none absolute -left-52 -bottom-40 hidden sm:block"
      />
      <div className="relative w-full max-w-[640px] step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <div className="flex items-center justify-between mb-5">
          <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand">
            {context.formName}
          </p>
          <a href="/cycle" className="font-mono text-[11px] tracking-[0.1em] uppercase text-mute hover:text-sand transition-colors">
            Выйти в цикл
          </a>
        </div>
        {context.status === "overdue" && (
          <p className="text-xs text-bordeaux mb-4">
            Просрочено — отправка отмечается как поздняя.
          </p>
        )}
        <div className="rounded-xl border border-line bg-anthracite p-6 sm:p-10 shadow-[0_1px_2px_rgba(0,0,0,0.2),0_16px_40px_-24px_rgba(0,0,0,0.6)]">
          <QuizRunner
            submissionId={submission.id}
            formName={context.formName}
            questions={interactiveQuestions}
            initialAnswers={context.answers}
            initialRevisions={context.answerRevisions}
            initialStep={Math.min(submission.currentStep, Math.max(interactiveQuestions.length - 1, 0))}
            commitmentOptions={commitmentOptions}
            metricOptions={metricOptions}
          />
        </div>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";

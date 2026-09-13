import { redirect } from "next/navigation";
import { getCurrentActor } from "../../../../server/auth/current-actor";
import { getActorRoles } from "../../../../server/auth/authorize";
import { loadFormContext } from "../../../../server/forms/queries";
import { formatAnswerForDisplay } from "../../../../server/forms/displayAnswer";
import { AccountBar } from "../../../_components/AccountBar";

export default async function MyAnswersPage({ params }: { params: { assignmentId: string } }) {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");
  const roles = await getActorRoles(actor!);

  const context = await loadFormContext(actor!, params.assignmentId);

  // Only a submitted form has a stable, final set of answers worth reviewing — a draft is
  // still changing, and this route re-derives the actor's own enrollment, so a non-owner
  // or non-submitted assignment both just render "not found".
  if (!context || context.submission?.status !== "submitted") {
    return (
      <main className="min-h-screen p-8 max-w-[640px] mx-auto">
        <AccountBar actor={actor!} roles={roles} />
        <p className="text-sand">Не найдено.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[640px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor!} roles={roles} />
        <a href="/cycle/progress" className="text-xs text-mute underline hover:text-sand transition-colors">
          ← Мой прогресс
        </a>
        <h1 className="font-serif text-h3 mt-2 mb-6">{context.formName}</h1>

        <div className="flex flex-col gap-4">
          {context.questions
            // Marked facilitator-only in the source questionnaire (e.g. Точка А · A22a conflict
            // of interest) — visible to the facilitator's own review, not reflected back here.
            .filter((q) => q.type !== "system_field" && q.config.visibility !== "facilitator_only")
            .map((q) => (
              <div key={q.id} className="border-b border-line pb-3">
                <p className="text-xs text-mute mb-1">{q.text}</p>
                <p className="text-sand text-sm">{formatAnswerForDisplay(context.answers[q.id], q.type)}</p>
              </div>
            ))}
        </div>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";

// Minimal admin view over the anonymous survey — direct aggregation, no export/filtering
// yet (flagged as an open question in the summary this ships with). Gated on "admin of any
// organization" rather than a specific org, same as the /admin nav link in AccountBar:
// anonymous_feedback_responses has no organizationId at all (see server/db/schema.ts), so
// there's no per-org data to scope this to.
import { redirect } from "next/navigation";
import { getCurrentActor } from "../../../server/auth/current-actor";
import { getActorRoles } from "../../../server/auth/authorize";
import { getAllAnonymousFeedback } from "../../../server/feedback/queries";
import { summarizeFeedback, type QuestionSummary } from "../../../server/feedback/summarize";
import { AccountBar } from "../../_components/AccountBar";
import { Card } from "../../_components/ui/Card";
import { EmptyState } from "../../_components/ui/EmptyState";

function Bar({ pct }: { pct: number }) {
  return (
    <div className="h-1.5 bg-line rounded-full overflow-hidden">
      <div className="h-full bg-brass rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

function QuestionCard({ summary, totalResponses }: { summary: QuestionSummary; totalResponses: number }) {
  return (
    <Card padding="md">
      <p className="font-serif text-base mb-1" style={{ textWrap: "balance" }}>
        {summary.question.text}
      </p>
      <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-mute mb-4">
        {summary.answeredCount} из {totalResponses} ответили
      </p>

      {summary.type === "choice" && (
        <div className="flex flex-col gap-3">
          {summary.counts
            .slice()
            .sort((a, b) => b.count - a.count)
            .map((c) => (
              <div key={c.option}>
                <div className="flex justify-between gap-3 text-xs text-sand mb-1">
                  <span>{c.option}</span>
                  <span className="flex-none tabular-nums text-mute">{c.count}</span>
                </div>
                <Bar pct={summary.answeredCount > 0 ? (c.count / summary.answeredCount) * 100 : 0} />
              </div>
            ))}
          {summary.others.length > 0 && (
            <div className="mt-2 pt-3 border-t border-line">
              <p className="font-mono text-[10px] tracking-[0.1em] uppercase text-mute mb-2">Другое</p>
              <ul className="flex flex-col gap-1.5">
                {summary.others.map((o, i) => (
                  <li key={i} className="text-xs text-sand leading-relaxed">
                    — {o}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {summary.type === "scale" && (
        <div>
          <p className="font-serif text-2xl text-brass tabular-nums mb-3">
            {summary.average !== null ? summary.average.toFixed(1) : "—"}
          </p>
          <div className="flex items-end gap-1 h-16">
            {summary.histogram.map((h) => {
              const max = Math.max(1, ...summary.histogram.map((x) => x.count));
              const heightPct = (h.count / max) * 100;
              return (
                <div key={h.value} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  <div className="w-full bg-brass/70 rounded-t-sm" style={{ height: `${heightPct}%`, minHeight: h.count > 0 ? 2 : 0 }} />
                  <span className="text-[9px] text-mute tabular-nums">{h.value}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {summary.type === "text" && (
        <div className="max-h-64 overflow-y-auto flex flex-col gap-2 pr-1">
          {summary.answers.length === 0 && <p className="text-xs text-mute italic">Ответов пока нет.</p>}
          {summary.answers.map((a, i) => (
            <p key={i} className="text-xs text-sand leading-relaxed border-l-2 border-line pl-3">
              {a}
            </p>
          ))}
        </div>
      )}
    </Card>
  );
}

export default async function AdminFeedbackPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  // getAllAnonymousFeedback doesn't depend on roles (or anything actor-specific — the table
  // has no org scoping at all) and roles doesn't depend on it either, so there's no reason to
  // pay for them as two sequential Vercel-iad1-to-Tencent-Singapore round trips. Fetching the
  // rows before confirming admin status means the rare non-admin visitor causes one wasted
  // read, but nothing built from those rows is ever rendered unless the check below passes —
  // this is a data-fetch optimization, not a change to the authorization check itself.
  const [roles, rows] = await Promise.all([getActorRoles(actor), getAllAnonymousFeedback()]);

  if (roles.adminOrganizations.length === 0) {
    return (
      <main className="min-h-screen p-8 max-w-[560px] mx-auto">
        <AccountBar actor={actor} roles={roles} />
        <p className="text-sand">Этот аккаунт не является администратором ни одной организации.</p>
      </main>
    );
  }

  const summaries = summarizeFeedback(rows);
  const totalResponses = rows.length;

  let lastSection: string | undefined;

  return (
    <main className="min-h-screen p-6 sm:p-8 max-w-[680px] mx-auto pb-16">
      <div className="step-enter">
        <AccountBar actor={actor} roles={roles} />
        <p className="font-mono text-[11px] tracking-[0.28em] uppercase text-sand mb-1">Админка</p>
        <div className="flex items-baseline justify-between gap-3 mb-6">
          <h1 className="font-serif text-h3">Анонимная обратная связь</h1>
          <span className="font-mono text-xs text-mute tabular-nums flex-none">{totalResponses} ответов</span>
        </div>

        {totalResponses === 0 ? (
          <EmptyState title="Пока никто не заполнил анкету." />
        ) : (
          <div className="flex flex-col gap-4">
            {summaries.map((s) => {
              const showSection = s.question.section && s.question.section !== lastSection;
              if (s.question.section) lastSection = s.question.section;
              return (
                <div key={s.question.key}>
                  {showSection && (
                    <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-brass mt-2 mb-3">
                      {s.question.section}
                    </p>
                  )}
                  <QuestionCard summary={s} totalResponses={totalResponses} />
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-6">
          <a href="/admin" className="text-xs text-mute underline hover:text-sand transition-colors">
            ← К группам
          </a>
        </p>
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";

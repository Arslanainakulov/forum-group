// Aggregation for the admin summary page only (server-only — never imported by the public
// quiz). Answers arrive as a loose jsonb blob, so everything here is defensive about shape:
// a malformed/partial row degrades to "not counted" rather than throwing, since one bad row
// should never take down the whole summary page.

import type { FeedbackQuestion } from "./questions";
import { FEEDBACK_QUESTIONS } from "./questions";

export const OTHER_SENTINEL = "__other__";

type SingleChoiceAnswer = { choice?: unknown; other?: unknown };
type MultiChoiceAnswer = { choices?: unknown; other?: unknown };

export type ChoiceSummary = {
  type: "choice";
  question: FeedbackQuestion;
  answeredCount: number;
  counts: { option: string; count: number }[];
  others: string[];
};

export type ScaleSummary = {
  type: "scale";
  question: FeedbackQuestion;
  answeredCount: number;
  average: number | null;
  histogram: { value: number; count: number }[];
};

export type TextSummary = {
  type: "text";
  question: FeedbackQuestion;
  answeredCount: number;
  answers: string[];
};

export type QuestionSummary = ChoiceSummary | ScaleSummary | TextSummary;

function summarizeChoice(
  question: FeedbackQuestion,
  key: string,
  rows: Record<string, unknown>[]
): ChoiceSummary {
  const counts = new Map<string, number>();
  for (const opt of question.options ?? []) counts.set(opt, 0);
  const others: string[] = [];
  let answeredCount = 0;

  for (const row of rows) {
    const raw = row[key];
    if (!raw || typeof raw !== "object") continue;

    if (question.type === "single_choice") {
      const { choice, other } = raw as SingleChoiceAnswer;
      if (typeof choice !== "string" || choice.length === 0) continue;
      answeredCount++;
      if (choice === OTHER_SENTINEL) {
        if (typeof other === "string" && other.trim().length > 0) others.push(other.trim());
      } else {
        counts.set(choice, (counts.get(choice) ?? 0) + 1);
      }
    } else {
      const { choices, other } = raw as MultiChoiceAnswer;
      if (!Array.isArray(choices) || choices.length === 0) continue;
      answeredCount++;
      for (const c of choices) {
        if (typeof c !== "string") continue;
        if (c === OTHER_SENTINEL) {
          if (typeof other === "string" && other.trim().length > 0) others.push(other.trim());
        } else {
          counts.set(c, (counts.get(c) ?? 0) + 1);
        }
      }
    }
  }

  return {
    type: "choice",
    question,
    answeredCount,
    counts: Array.from(counts, ([option, count]) => ({ option, count })),
    others,
  };
}

function summarizeScale(question: FeedbackQuestion, key: string, rows: Record<string, unknown>[]): ScaleSummary {
  const min = question.min ?? 1;
  const max = question.max ?? 10;
  const histogram = new Map<number, number>();
  for (let v = min; v <= max; v++) histogram.set(v, 0);

  let sum = 0;
  let answeredCount = 0;
  for (const row of rows) {
    const raw = row[key];
    if (typeof raw !== "number" || Number.isNaN(raw)) continue;
    answeredCount++;
    sum += raw;
    histogram.set(raw, (histogram.get(raw) ?? 0) + 1);
  }

  return {
    type: "scale",
    question,
    answeredCount,
    average: answeredCount > 0 ? sum / answeredCount : null,
    histogram: Array.from(histogram, ([value, count]) => ({ value, count })),
  };
}

function summarizeText(question: FeedbackQuestion, key: string, rows: Record<string, unknown>[]): TextSummary {
  const answers: string[] = [];
  for (const row of rows) {
    const raw = row[key];
    if (typeof raw === "string" && raw.trim().length > 0) answers.push(raw.trim());
  }
  return { type: "text", question, answeredCount: answers.length, answers };
}

function summarizeOne(question: FeedbackQuestion, key: string, rows: Record<string, unknown>[]): QuestionSummary {
  switch (question.type) {
    case "single_choice":
    case "multi_choice":
      return summarizeChoice(question, key, rows);
    case "scale":
      return summarizeScale(question, key, rows);
    case "short_text":
      return summarizeText(question, key, rows);
  }
}

/** One summary per question, plus one immediately after for each embedded follow-up. */
export function summarizeFeedback(rows: { answers: unknown }[]): QuestionSummary[] {
  const answerRows = rows
    .map((r) => r.answers)
    .filter((a): a is Record<string, unknown> => !!a && typeof a === "object" && !Array.isArray(a));

  const summaries: QuestionSummary[] = [];
  for (const q of FEEDBACK_QUESTIONS) {
    summaries.push(summarizeOne(q, q.key, answerRows));
    if (q.followUp) {
      const followUpAsQuestion: FeedbackQuestion = {
        key: q.followUp.key,
        text: q.followUp.text,
        type: q.followUp.type,
        options: q.followUp.options,
      };
      summaries.push(summarizeOne(followUpAsQuestion, q.followUp.key, answerRows));
    }
  }
  return summaries;
}

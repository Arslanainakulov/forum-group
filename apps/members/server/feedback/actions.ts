"use server";

// Intentionally the most auth-free file in the app: this is the anonymous cycle-redesign
// survey. No requireAuthenticated/requireAdmin, no actor lookup, nothing derived from the
// request (no IP, no headers, no cookie value) ever touches the row we write — see the
// comment on anonymousFeedbackResponses in server/db/schema.ts. Logging errors below only
// ever logs the failure reason, never the submitted answers, matching the existing
// logServerError convention in server/forms/actions.ts.

import { redirect } from "next/navigation";
import { db } from "../db/client";
import { anonymousFeedbackResponses } from "../db/schema";
import { getSessionToken, clearSessionCookie } from "../auth/cookies";
import { destroySession } from "../auth/session";
import { FEEDBACK_QUESTIONS, FORM_VERSION } from "./questions";

function allowedAnswerKeys(): Set<string> {
  const keys = new Set<string>();
  for (const q of FEEDBACK_QUESTIONS) {
    keys.add(q.key);
    if (q.followUp) keys.add(q.followUp.key);
  }
  return keys;
}

export type SubmitFeedbackResult = { ok: true } | { ok: false; error: "invalid" | "server_error" };

export async function submitAnonymousFeedbackAction(
  rawAnswers: Record<string, unknown>
): Promise<SubmitFeedbackResult> {
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return { ok: false, error: "invalid" };
  }

  // Drop any key that isn't one of our own question/follow-up keys — a defensive filter,
  // not a trust boundary issue (there's no auth here to bypass), but it keeps the jsonb
  // blob limited to exactly the shape the admin summary page expects.
  const allowed = allowedAnswerKeys();
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (allowed.has(key)) clean[key] = value;
  }

  if (Object.keys(clean).length === 0) {
    return { ok: false, error: "invalid" };
  }

  try {
    await db.insert(anonymousFeedbackResponses).values({
      formVersion: FORM_VERSION,
      answers: clean,
    });
    return { ok: true };
  } catch (err) {
    console.error("[feedback] submit failed:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "server_error" };
  }
}

// The public survey page shows a "you're logged in — log out first" banner when it detects
// an active session. This logs out and lands back on /feedback (the shared logoutAction in
// server/auth/actions.ts always redirects to /login, which would walk them away from the
// survey they came to fill out).
export async function logOutAndReturnToFeedbackAction(): Promise<void> {
  const token = getSessionToken();
  if (token) await destroySession(token);
  clearSessionCookie();
  redirect("/feedback");
}

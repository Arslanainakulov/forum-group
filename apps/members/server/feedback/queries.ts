import { desc } from "drizzle-orm";
import { db } from "../db/client";
import { anonymousFeedbackResponses } from "../db/schema";

export async function getAllAnonymousFeedback() {
  return db
    .select({ answers: anonymousFeedbackResponses.answers, submittedAt: anonymousFeedbackResponses.submittedAt })
    .from(anonymousFeedbackResponses)
    .orderBy(desc(anonymousFeedbackResponses.submittedAt));
}

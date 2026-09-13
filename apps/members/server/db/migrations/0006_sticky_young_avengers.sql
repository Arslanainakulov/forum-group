ALTER TABLE "commitments" ADD COLUMN "source_commitment_id" text;--> statement-breakpoint
ALTER TABLE "form_submissions" ADD COLUMN "source_submission_id" text;--> statement-breakpoint
ALTER TABLE "goals" ADD COLUMN "source_goal_id" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "source_participant_id" text;--> statement-breakpoint
ALTER TABLE "commitments" ADD CONSTRAINT "commitments_source_commitment_id_unique" UNIQUE("source_commitment_id");--> statement-breakpoint
ALTER TABLE "form_submissions" ADD CONSTRAINT "form_submissions_source_submission_id_unique" UNIQUE("source_submission_id");--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_source_goal_id_unique" UNIQUE("source_goal_id");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_source_participant_id_unique" UNIQUE("source_participant_id");
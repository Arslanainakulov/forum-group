CREATE TABLE IF NOT EXISTS "form_assignment_overrides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"assignment_id" uuid NOT NULL,
	"enrollment_id" uuid NOT NULL,
	"force_available" boolean NOT NULL,
	"reason" text,
	"actor_profile_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "form_assignment_overrides_assignment_id_enrollment_id_unique" UNIQUE("assignment_id","enrollment_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "form_assignment_overrides" ADD CONSTRAINT "form_assignment_overrides_assignment_id_form_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."form_assignments"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "form_assignment_overrides" ADD CONSTRAINT "form_assignment_overrides_enrollment_id_cycle_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."cycle_enrollments"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "form_assignment_overrides" ADD CONSTRAINT "form_assignment_overrides_actor_profile_id_profiles_id_fk" FOREIGN KEY ("actor_profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

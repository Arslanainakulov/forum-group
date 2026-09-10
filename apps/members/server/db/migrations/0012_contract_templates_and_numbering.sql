CREATE TABLE "contract_templates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL,
  "type" text NOT NULL,
  "name" text NOT NULL,
  "pdf" text NOT NULL,
  "document_hash" text NOT NULL,
  "version" integer NOT NULL,
  "uploaded_by" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "contract_templates_org_type_version_unique" UNIQUE("organization_id", "type", "version")
);
--> statement-breakpoint
ALTER TABLE "contract_templates" ADD CONSTRAINT "contract_templates_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "contract_templates" ADD CONSTRAINT "contract_templates_uploaded_by_profiles_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "contracts" ADD COLUMN "template_id" uuid;
--> statement-breakpoint
ALTER TABLE "contracts" ADD COLUMN "sequence_number" integer;
--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_template_id_contract_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."contract_templates"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "contracts_group_sequence_unique" ON "contracts" ("group_id", "sequence_number") WHERE "sequence_number" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX "contract_templates_org_type_idx" ON "contract_templates" ("organization_id", "type", "version" DESC);
--> statement-breakpoint
CREATE FUNCTION contract_templates_immutable() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
  RAISE EXCEPTION 'Contract templates are immutable; upload a new version';
END $$;
--> statement-breakpoint
CREATE TRIGGER contract_templates_immutable BEFORE UPDATE OR DELETE ON contract_templates FOR EACH ROW EXECUTE FUNCTION contract_templates_immutable();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION contracts_guard() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
  IF OLD.status <> 'draft' AND (
    NEW.content IS DISTINCT FROM OLD.content OR
    NEW.organization_id IS DISTINCT FROM OLD.organization_id OR
    NEW.group_id IS DISTINCT FROM OLD.group_id OR
    NEW.template_id IS DISTINCT FROM OLD.template_id OR
    NEW.sequence_number IS DISTINCT FROM OLD.sequence_number OR
    NEW.token_hash IS DISTINCT FROM OLD.token_hash OR
    NEW.expires_at IS DISTINCT FROM OLD.expires_at
  ) THEN
    RAISE EXCEPTION 'Sent contract is immutable';
  END IF;
  IF OLD.status = 'signed' AND NEW.status <> 'signed' THEN RAISE EXCEPTION 'Signed contract is final'; END IF;
  RETURN NEW;
END $$;

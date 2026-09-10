ALTER TABLE "contracts" ADD COLUMN "group_id" uuid;
--> statement-breakpoint
UPDATE "contracts" c
SET "group_id" = (
  SELECT g."id" FROM "groups" g
  WHERE g."organization_id" = c."organization_id"
  ORDER BY g."number"
  LIMIT 1
)
WHERE c."group_id" IS NULL;
--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM "contracts" WHERE "group_id" IS NULL) THEN
    RAISE EXCEPTION 'Every existing contract needs a group before this migration can continue';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "contracts" ALTER COLUMN "group_id" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "contract_access_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "contract_id" uuid NOT NULL,
  "profile_id" uuid NOT NULL,
  "token_hash" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "contract_access_tokens_contract_id_unique" UNIQUE("contract_id"),
  CONSTRAINT "contract_access_tokens_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "contract_access_tokens" ADD CONSTRAINT "contract_access_tokens_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "contract_access_tokens" ADD CONSTRAINT "contract_access_tokens_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "contract_access_tokens_hash_idx" ON "contract_access_tokens" ("token_hash");
--> statement-breakpoint
CREATE OR REPLACE FUNCTION contracts_guard() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
  IF OLD.status <> 'draft' AND (
    NEW.content IS DISTINCT FROM OLD.content OR
    NEW.organization_id IS DISTINCT FROM OLD.organization_id OR
    NEW.group_id IS DISTINCT FROM OLD.group_id OR
    NEW.token_hash IS DISTINCT FROM OLD.token_hash OR
    NEW.expires_at IS DISTINCT FROM OLD.expires_at
  ) THEN
    RAISE EXCEPTION 'Sent contract is immutable';
  END IF;
  IF OLD.status = 'signed' AND NEW.status <> 'signed' THEN RAISE EXCEPTION 'Signed contract is final'; END IF;
  RETURN NEW;
END $$;

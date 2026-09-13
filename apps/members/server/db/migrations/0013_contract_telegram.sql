CREATE TABLE "contract_telegram_bindings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "contract_id" uuid NOT NULL,
  "token_hash" text NOT NULL,
  "telegram_user_id" text,
  "chat_id" text,
  "verified_phone" text,
  "expires_at" timestamp with time zone NOT NULL,
  "verified_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "contract_telegram_bindings_contract_id_unique" UNIQUE("contract_id"),
  CONSTRAINT "contract_telegram_bindings_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "contract_telegram_bindings" ADD CONSTRAINT "contract_telegram_bindings_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "contract_telegram_bindings_token_idx" ON "contract_telegram_bindings" ("token_hash");
--> statement-breakpoint
CREATE INDEX "contract_telegram_bindings_chat_idx" ON "contract_telegram_bindings" ("chat_id", "telegram_user_id");
--> statement-breakpoint
ALTER TABLE "contract_otps" ADD COLUMN "delivery_channel" text DEFAULT 'development' NOT NULL;

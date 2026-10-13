CREATE TABLE IF NOT EXISTS "password_reset_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profile_id" uuid REFERENCES "profiles"("id"),
  "phone_hash" text NOT NULL,
  "binding_token_hash" text NOT NULL UNIQUE,
  "reset_token_hash" text UNIQUE,
  "telegram_user_id" text,
  "chat_id" text,
  "attempts" integer DEFAULT 0 NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "verified_at" timestamp with time zone,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "password_reset_phone_created_idx" ON "password_reset_requests" ("phone_hash", "created_at");
CREATE INDEX IF NOT EXISTS "password_reset_telegram_idx" ON "password_reset_requests" ("chat_id", "telegram_user_id");

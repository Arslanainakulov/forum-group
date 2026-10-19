ALTER TABLE "password_reset_requests"
  ADD COLUMN IF NOT EXISTS "gateway_request_id" text;

ALTER TABLE "password_reset_requests"
  ADD CONSTRAINT "password_reset_gateway_request_unique" UNIQUE ("gateway_request_id");

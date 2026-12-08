-- TASK-002: local auth — session_version + password_resets
ALTER TABLE "users" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "password_resets" (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX "password_resets_user_id_idx" ON "password_resets"("user_id");

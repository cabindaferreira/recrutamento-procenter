ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "interviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "interviewed_by" integer REFERENCES "users"("id") ON DELETE set null;

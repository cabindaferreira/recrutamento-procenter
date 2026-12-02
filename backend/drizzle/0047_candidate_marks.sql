ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "viewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "viewed_by" integer REFERENCES "users"("id") ON DELETE set null;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "pinned_at" timestamp;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "favorite" boolean DEFAULT false NOT NULL;

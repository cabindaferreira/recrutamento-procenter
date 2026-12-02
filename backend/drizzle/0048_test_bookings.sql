ALTER TABLE "company" ADD COLUMN IF NOT EXISTS "test_schedule" jsonb;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidate_test_bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"candidate_id" integer NOT NULL UNIQUE REFERENCES "candidates"("id") ON DELETE cascade,
	"job_id" integer NOT NULL REFERENCES "jobs"("id") ON DELETE cascade,
	"slot_at" timestamp with time zone NOT NULL,
	"status" varchar(16) DEFAULT 'booked' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "candidate_test_bookings_slot_idx" ON "candidate_test_bookings" ("slot_at");

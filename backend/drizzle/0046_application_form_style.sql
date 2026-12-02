ALTER TABLE "company" ADD COLUMN IF NOT EXISTS "application_form_style" varchar(32) DEFAULT 'classic' NOT NULL;

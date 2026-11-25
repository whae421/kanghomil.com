CREATE TABLE "notes" (
	"id" serial PRIMARY KEY,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "notes_recent_idx" ON "notes" ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST);
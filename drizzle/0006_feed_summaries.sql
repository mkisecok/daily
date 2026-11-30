ALTER TABLE "feed_items" ADD COLUMN "summary" jsonb;--> statement-breakpoint
ALTER TABLE "feed_items" ADD COLUMN "summary_model" text;--> statement-breakpoint
ALTER TABLE "feed_items" ADD COLUMN "summary_attempts" integer DEFAULT 0 NOT NULL;
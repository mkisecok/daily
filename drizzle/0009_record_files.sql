ALTER TYPE "public"."record_event_kind" ADD VALUE 'file_added';--> statement-breakpoint
ALTER TYPE "public"."record_event_kind" ADD VALUE 'file_removed';--> statement-breakpoint
CREATE TABLE "record_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"record_id" uuid NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"size" integer NOT NULL,
	"sha256" text NOT NULL,
	"content" "bytea" NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "record_files" ADD CONSTRAINT "record_files_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_files" ADD CONSTRAINT "record_files_record_id_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_files" ADD CONSTRAINT "record_files_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "record_files_record_idx" ON "record_files" USING btree ("record_id","created_at");--> statement-breakpoint
-- the same wall as for the entries (0008): a file is seen only where its
-- organisation is named, and only filed on an entry of that organisation
ALTER TABLE "record_files" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON "record_files"
	USING (organisation_id = ANY (app_organisations()))
	WITH CHECK (
		organisation_id = ANY (app_organisations())
		AND EXISTS (SELECT 1 FROM records r WHERE r.id = record_files.record_id AND r.organisation_id = record_files.organisation_id)
	);

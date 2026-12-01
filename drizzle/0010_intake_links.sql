CREATE TABLE "intake_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"token" text NOT NULL,
	"label" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "intake_links_token_unique" UNIQUE("token")
);
--> statement-breakpoint
ALTER TABLE "intake_links" ADD CONSTRAINT "intake_links_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_links" ADD CONSTRAINT "intake_links_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "intake_links_org_idx" ON "intake_links" USING btree ("organisation_id");--> statement-breakpoint
-- the officer's own view of the links: the same wall as for the entries (0008)
ALTER TABLE "intake_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tenant ON "intake_links"
	USING (organisation_id = ANY (app_organisations()))
	WITH CHECK (organisation_id = ANY (app_organisations()));--> statement-breakpoint

-- the one lookup the public report page needs: which organisation a live
-- token reports into, and the names it shows. Nothing else of any
-- organisation is reachable through it.
CREATE OR REPLACE FUNCTION intake_link_for(link_token text)
	RETURNS TABLE (id uuid, organisation_id uuid, organisation_name text, label text)
	LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
	AS $$
		SELECT l.id, l.organisation_id, o.name, l.label
		FROM intake_links l JOIN organisations o ON o.id = l.organisation_id
		WHERE l.token = link_token AND l.revoked_at IS NULL
	$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION intake_link_for(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION intake_link_for(text) TO daily_app;
